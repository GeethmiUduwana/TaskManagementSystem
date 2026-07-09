import Team from '../models/Team.js';
import User from '../models/User.js';
import Task from '../models/Task.js';

// @desc    Get all teams
// @route   GET /api/teams
// @access  Private
export const getTeams = async (req, res) => {
  try {
    const teams = await Team.find({})
      .populate('leader', 'username email role profilePicture')
      .populate('members', 'username email role profilePicture');
    res.json({ success: true, data: teams });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get team members for logged-in leader with task counts
// @route   GET /api/teams/leader/members
// @access  Private (Team Leader or Admin)
export const getLeaderTeamMembers = async (req, res) => {
  try {
    console.log('Fetching team members for user:', req.user._id, 'Role:', req.user.role);
    
    // Find tasks created by this leader to get assigned members
    const tasks = await Task.find({ createdBy: req.user._id })
      .select('assignedUsers');
    
    console.log('Found tasks created by this leader:', tasks.length);

    // Get all unique member IDs from tasks assigned by this leader
    const memberIds = new Set();
    tasks.forEach(task => {
      if (task.assignedUsers && Array.isArray(task.assignedUsers)) {
        task.assignedUsers.forEach(userId => {
          memberIds.add(userId.toString());
        });
      }
    });

    // Convert to array
    const memberIdsArray = Array.from(memberIds);
    console.log('Unique member IDs from task assignments:', memberIdsArray);

    // Fetch all members with their details
    const members = await User.find({ _id: { $in: memberIdsArray } })
      .select('username email role profilePicture');
    
    console.log('Fetched members:', members.length);

    // For each member, fetch their task counts
    const membersWithStats = await Promise.all(
      members.map(async (member) => {
        const pendingTasks = await Task.countDocuments({
          assignedUsers: member._id,
          status: 'Todo'
        });
        const inProgressTasks = await Task.countDocuments({
          assignedUsers: member._id,
          status: 'In Progress'
        });
        const completedTasks = await Task.countDocuments({
          assignedUsers: member._id,
          status: 'Completed'
        });

        return {
          _id: member._id,
          username: member.username,
          email: member.email,
          role: member.role,
          profilePicture: member.profilePicture,
          taskStats: {
            pending: pendingTasks,
            inProgress: inProgressTasks,
            completed: completedTasks,
            total: pendingTasks + inProgressTasks + completedTasks
          }
        };
      })
    );

    res.json({ success: true, data: membersWithStats });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get single team details
// @route   GET /api/teams/:id
// @access  Private
export const getTeamById = async (req, res) => {
  try {
    const team = await Team.findById(req.params.id)
      .populate('leader', 'username email role profilePicture')
      .populate('members', 'username email role profilePicture');

    if (!team) {
      return res.status(404).json({ success: false, message: 'Team not found' });
    }

    res.json({ success: true, data: team });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create a new team
// @route   POST /api/teams
// @access  Private (Admin or Team Leader)
export const createTeam = async (req, res) => {
  const { name, description, leaderId, members } = req.body;

  if (!name || !description) {
    return res.status(400).json({ success: false, message: 'Please add a name and description' });
  }

  try {
    const teamExists = await Team.findOne({ name });
    if (teamExists) {
      return res.status(400).json({ success: false, message: 'Team name already exists' });
    }

    // Set leader. If leaderId is not provided, defaults to the creator
    const leader = leaderId || req.user._id;

    // Validate leader existence
    const leaderUser = await User.findById(leader);
    if (!leaderUser) {
      return res.status(400).json({ success: false, message: 'Invalid team leader ID' });
    }

    const team = await Team.create({
      name,
      description,
      leader,
      members: members || [],
    });

    const populatedTeam = await Team.findById(team._id)
      .populate('leader', 'username email role profilePicture')
      .populate('members', 'username email role profilePicture');

    res.status(201).json({ success: true, data: populatedTeam });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update a team
// @route   PUT /api/teams/:id
// @access  Private (Admin or Team Leader)
export const updateTeam = async (req, res) => {
  const { name, description, leaderId, members } = req.body;

  try {
    const team = await Team.findById(req.params.id);

    if (!team) {
      return res.status(404).json({ success: false, message: 'Team not found' });
    }

    // Check permissions: only admin or the team's leader can update
    if (req.user.role !== 'Admin' && team.leader.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to modify this team. Only the Team Leader or Admin can perform this action.',
      });
    }

    if (name) team.name = name;
    if (description) team.description = description;
    if (leaderId) {
      const leaderUser = await User.findById(leaderId);
      if (!leaderUser) {
        return res.status(400).json({ success: false, message: 'Invalid team leader ID' });
      }
      team.leader = leaderId;
    }
    if (members) team.members = members;

    await team.save();

    const populatedTeam = await Team.findById(team._id)
      .populate('leader', 'username email role profilePicture')
      .populate('members', 'username email role profilePicture');

    res.json({ success: true, data: populatedTeam });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete a team
// @route   DELETE /api/teams/:id
// @access  Private (Admin or Team Leader)
export const deleteTeam = async (req, res) => {
  try {
    const team = await Team.findById(req.params.id);

    if (!team) {
      return res.status(404).json({ success: false, message: 'Team not found' });
    }

    // Check permissions
    if (req.user.role !== 'Admin' && team.leader.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this team. Only the Team Leader or Admin can perform this action.',
      });
    }

    await Team.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Team deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
