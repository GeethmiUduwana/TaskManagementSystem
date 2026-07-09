import Task from '../models/Task.js';
import User from '../models/User.js';
import Activity from '../models/Activity.js';
import Notification from '../models/Notification.js';

// Helper to log activities
const logActivity = async (taskId, userId, action, details) => {
  try {
    await Activity.create({
      task: taskId,
      user: userId,
      action,
      details,
    });
  } catch (err) {
    console.error(`Failed to log activity: ${err.message}`);
  }
};

// Helper to create notifications
const notifyUsers = async (userIds, text, type) => {
  try {
    const notifications = userIds.map((userId) => ({
      user: userId,
      text,
      type,
    }));
    if (notifications.length > 0) {
      await Notification.insertMany(notifications);
    }
  } catch (err) {
    console.error(`Failed to create notifications: ${err.message}`);
  }
};

// @desc    Get all tasks with filters, search, sorting & pagination
// @route   GET /api/tasks
// @access  Private
export const getTasks = async (req, res) => {
  try {
    const { search, priority, status, category, assignedUser, dueDate, sortBy, page = 1, limit = 10 } = req.query;

    const query = {};

    // For non-admin/non-team-leader users, should they only see their assigned tasks or tasks they created?
    // Let's make it so Team Members can view tasks that are assigned to them, or that they created.
    // Admins and Team Leaders can see all tasks.
    if (req.user.role === 'Team Member') {
      query.$or = [
        { assignedUsers: req.user._id },
        { createdBy: req.user._id }
      ];
    }

    // Search filter (title, description, category, tags)
    if (search) {
      query.$or = query.$or || [];
      query.$or.push(
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { category: { $regex: search, $options: 'i' } },
        { tags: { $regex: search, $options: 'i' } }
      );
    }

    // Priority filter
    if (priority) {
      query.priority = priority;
    }

    // Status filter
    if (status) {
      query.status = status;
    }

    // Category filter
    if (category) {
      query.category = { $regex: category, $options: 'i' };
    }

    // Assigned User filter
    if (assignedUser) {
      query.assignedUsers = assignedUser;
    }

    // Due Date filter
    if (dueDate) {
      const date = new Date(dueDate);
      const start = new Date(date.setHours(0, 0, 0, 0));
      const end = new Date(date.setHours(23, 59, 59, 999));
      query.dueDate = { $gte: start, $lte: end };
    }

    // Pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Sorting
    let sort = {};
    if (sortBy === 'dueDate') {
      sort.dueDate = 1;
    } else if (sortBy === 'priority') {
      sort.priority = 1; // Simplistic sort, can refine on frontend
    } else if (sortBy === 'oldest') {
      sort.createdAt = 1;
    } else {
      sort.createdAt = -1; // Default: latest
    }

    const total = await Task.countDocuments(query);
    const tasks = await Task.find(query)
      .populate('assignedUsers', 'username email role profilePicture')
      .populate('createdBy', 'username email role profilePicture')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: tasks,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get single task details
// @route   GET /api/tasks/:id
// @access  Private
export const getTaskById = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('assignedUsers', 'username email role profilePicture')
      .populate('createdBy', 'username email role profilePicture')
      .populate('comments.user', 'username email role profilePicture')
      .populate('checklist.assignedMember', 'username email role profilePicture');

    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    // Verify access
    if (
      req.user.role === 'Team Member' &&
      task.createdBy.toString() !== req.user._id.toString() &&
      !task.assignedUsers.some((u) => u._id.toString() === req.user._id.toString())
    ) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this task' });
    }

    // Fetch activities for this task
    const activities = await Activity.find({ task: task._id })
      .populate('user', 'username email profilePicture')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: { task, activities } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create a new task
// @route   POST /api/tasks
// @access  Private (Admin or Team Leader)
export const createTask = async (req, res) => {
  const { title, description, dueDate, priority, category, tags, estimatedHours, assignedUsers, checklist, attachmentLink } = req.body;

  // Backend validation for required fields
  
  // Validate Title
  if (!title || !title.trim()) {
    return res.status(400).json({ success: false, message: 'Task title is required.' });
  }
  if (title.trim().length > 100) {
    return res.status(400).json({ success: false, message: 'Task title cannot exceed 100 characters.' });
  }

  // Validate Description
  if (!description || !description.trim()) {
    return res.status(400).json({ success: false, message: 'Description is required.' });
  }
  if (description.trim().length < 10) {
    return res.status(400).json({ success: false, message: 'Description must be at least 10 characters.' });
  }

  // Validate Due Date
  if (!dueDate) {
    return res.status(400).json({ success: false, message: 'Due date is required.' });
  }
  const selectedDate = new Date(dueDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (selectedDate < today) {
    return res.status(400).json({ success: false, message: 'Due date cannot be in the past.' });
  }

  // Validate Assigned Users
  if (!assignedUsers || assignedUsers.length === 0) {
    return res.status(400).json({ success: false, message: 'Please assign at least one team member.' });
  }

  // Validate Checklist
  if (!checklist || checklist.length === 0) {
    return res.status(400).json({ success: false, message: 'Please add at least one checklist item.' });
  }
  const hasEmptyChecklistItem = checklist.some(item => !item.text || !item.text.trim());
  if (hasEmptyChecklistItem) {
    return res.status(400).json({ success: false, message: 'Checklist item cannot be empty.' });
  }

  try {
    const task = new Task({
      title: title.trim(),
      description: description.trim(),
      dueDate,
      priority: priority || 'Medium',
      category: category || 'General',
      tags: tags || [],
      estimatedHours: estimatedHours || 0,
      assignedUsers: assignedUsers || [],
      checklist: checklist || [],
      attachmentLink: attachmentLink || '',
      createdBy: req.user._id,
    });

    const savedTask = await task.save();

    // Log Activity
    await logActivity(savedTask._id, req.user._id, 'Task Created', `Task "${title}" was created by ${req.user.username}`);

    // Notify assigned users
    if (assignedUsers && assignedUsers.length > 0) {
      await notifyUsers(
        assignedUsers,
        `You have been assigned to task: "${title}" by ${req.user.username}`,
        'TaskAssigned'
      );
    }

    res.status(201).json({ success: true, data: savedTask });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update a task
// @route   PUT /api/tasks/:id
// @access  Private
export const updateTask = async (req, res) => {
  try {
    let task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    // Role check: Only admin, team leader, or creator/assignee can edit.
    // If Team Member, they can only edit comments and checklist items, or update status.
    // For simplicity, let's allow admins and team leaders full edits, and assigned members to update checklist / status.
    const isAssignee = task.assignedUsers.some((u) => u.toString() === req.user._id.toString());
    const isCreator = task.createdBy.toString() === req.user._id.toString();
    const isManager = req.user.role === 'Admin' || req.user.role === 'Team Leader';

    if (!isManager && !isCreator && !isAssignee) {
      return res.status(403).json({ success: false, message: 'Not authorized to modify this task' });
    }

    // If Team Member, they can't change Core details like Title, Estimated Hours, assignees, etc.
    const fieldsToUpdate = {};
    if (isManager || isCreator) {
      // Full details update
      const { title, description, dueDate, priority, status, category, tags, estimatedHours, assignedUsers, attachmentLink } = req.body;
      
      const oldStatus = task.status;
      const oldAssignees = task.assignedUsers.map(id => id.toString());

      if (title) task.title = title;
      if (description !== undefined) task.description = description;
      if (dueDate) task.dueDate = dueDate;
      if (priority) task.priority = priority;
      if (status) task.status = status;
      if (category) task.category = category;
      if (tags) task.tags = tags;
      if (estimatedHours !== undefined) task.estimatedHours = estimatedHours;
      if (assignedUsers) task.assignedUsers = assignedUsers;
      if (attachmentLink !== undefined) task.attachmentLink = attachmentLink;

      // Handle checklist if sent as whole block
      if (req.body.checklist) {
        task.checklist = req.body.checklist;
      }

      await task.save();

      // Trigger Activity logs & notifications
      if (status && status !== oldStatus) {
        await logActivity(task._id, req.user._id, 'Status Changed', `Status updated from "${oldStatus}" to "${status}"`);
        const notifyList = [...new Set([...task.assignedUsers.map(id => id.toString()), task.createdBy.toString()])].filter(id => id !== req.user._id.toString());
        await notifyUsers(notifyList, `Task "${task.title}" status changed to ${status}`, 'StatusChanged');

        if (status === 'Completed') {
          await notifyUsers([task.createdBy.toString()], `Task "${task.title}" has been completed!`, 'TaskCompleted');
        }
      } else {
        await logActivity(task._id, req.user._id, 'Task Updated', `Task details updated by ${req.user.username}`);
      }

      // Check for new assignees
      if (assignedUsers) {
        const newAssignees = assignedUsers.filter(id => !oldAssignees.includes(id.toString()));
        if (newAssignees.length > 0) {
          await notifyUsers(newAssignees, `You have been assigned to task: "${task.title}"`, 'TaskAssigned');
        }
      }
    } else {
      // Team Member restricted edits: status and checklist only
      const { status, checklist } = req.body;
      const oldStatus = task.status;

      if (status) task.status = status;
      
      // Backend validation: Team Members can only update checklist items assigned to them
      if (checklist) {
        const validatedChecklist = checklist.map((item) => {
          // If item has an assignedMember, verify it's the current user
          if (item.assignedMember && item.assignedMember.toString() !== req.user._id.toString()) {
            // Revert to original state if not assigned to this user
            const originalItem = task.checklist.find(original => 
              original.text === item.text || original._id?.toString() === item._id?.toString()
            );
            return originalItem || item;
          }
          return item;
        });
        task.checklist = validatedChecklist;
      }

      await task.save();

      if (status && status !== oldStatus) {
        await logActivity(task._id, req.user._id, 'Status Changed', `Status updated to "${status}" by assignee ${req.user.username}`);
        const notifyList = [task.createdBy.toString(), ...task.assignedUsers.map(id => id.toString())].filter(id => id !== req.user._id.toString());
        await notifyUsers(notifyList, `Task "${task.title}" status changed to ${status}`, 'StatusChanged');

        if (status === 'Completed') {
          await notifyUsers([task.createdBy.toString()], `Task "${task.title}" has been completed!`, 'TaskCompleted');
        }
      } else {
        await logActivity(task._id, req.user._id, 'Task Progress Updated', `Progress updated by assignee ${req.user.username}`);
      }
    }

    const updatedTask = await Task.findById(task._id)
      .populate('assignedUsers', 'username email role profilePicture')
      .populate('createdBy', 'username email role profilePicture');

    res.json({ success: true, data: updatedTask });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete a task
// @route   DELETE /api/tasks/:id
// @access  Private (Admin or Team Leader)
export const deleteTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    // Check permissions
    if (req.user.role !== 'Admin' && task.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this task' });
    }

    // Clean up activity log
    await Activity.deleteMany({ task: task._id });

    await Task.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Task deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Add a comment to task
// @route   POST /api/tasks/:id/comments
// @access  Private
export const addComment = async (req, res) => {
  const { text } = req.body;

  if (!text) {
    return res.status(400).json({ success: false, message: 'Comment text is required' });
  }

  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    // Verify access
    const isAssignee = task.assignedUsers.some((u) => u.toString() === req.user._id.toString());
    const isCreator = task.createdBy.toString() === req.user._id.toString();
    const isManager = req.user.role === 'Admin' || req.user.role === 'Team Leader';

    if (!isManager && !isCreator && !isAssignee) {
      return res.status(403).json({ success: false, message: 'Not authorized to comment on this task' });
    }

    task.comments.push({
      user: req.user._id,
      text,
    });

    await task.save();

    await logActivity(task._id, req.user._id, 'Comment Added', `Added a comment: "${text.substring(0, 30)}${text.length > 30 ? '...' : ''}"`);

    // Populate and return updated comments
    const updatedTask = await Task.findById(task._id)
      .populate('comments.user', 'username email role profilePicture');

    res.status(201).json({ success: true, data: updatedTask.comments });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all recent activities
// @route   GET /api/tasks/activities
// @access  Private
export const getRecentActivities = async (req, res) => {
  try {
    let query = {};
    if (req.user.role === 'Team Member') {
      const userTasks = await Task.find({
        $or: [{ assignedUsers: req.user._id }, { createdBy: req.user._id }]
      }).select('_id');
      const taskIds = userTasks.map((t) => t._id);
      query = { task: { $in: taskIds } };
    }

    const activities = await Activity.find(query)
      .populate('user', 'username email profilePicture')
      .populate('task', 'title')
      .sort({ createdAt: -1 })
      .limit(10);

    res.json({ success: true, data: activities });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
