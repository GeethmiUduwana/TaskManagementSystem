import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import API from '../services/api.js';
import { AuthContext } from '../context/AuthContext.jsx';
import TaskModal from '../components/TaskModal.jsx';
import ConfirmationModal from '../components/ConfirmationModal.jsx';
import { toast } from 'react-toastify';
import {
  FiArrowLeft,
  FiEdit,
  FiTrash2,
  FiCheckSquare,
  FiMessageSquare,
  FiActivity,
  FiPaperclip,
  FiClock,
  FiCalendar,
  FiPlus,
  FiCheck,
} from 'react-icons/fi';

const TaskDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);

  const [loading, setLoading] = useState(true);
  const [task, setTask] = useState(null);
  const [activities, setActivities] = useState([]);

  // Modals
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  // New items
  const [commentText, setCommentText] = useState('');
  const [newChecklistItem, setNewChecklistItem] = useState('');

  const fetchTaskDetails = async () => {
    try {
      const res = await API.get(`/tasks/${id}`);
      setTask(res.data.task);
      setActivities(res.data.activities);
    } catch (err) {
      toast.error(err.message || 'Failed to load task details');
      navigate('/tasks');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTaskDetails();
  }, [id]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-lightBg dark:bg-darkBg">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-blue-500 border-t-transparent"></div>
      </div>
    );
  }

  if (!task) return null;

  const isManager = user && (user.role === 'Admin' || user.role === 'Team Leader');
  const isCreator = user && task.createdBy && task.createdBy._id === user._id;
  const isAssignee = user && task.assignedUsers && task.assignedUsers.some((u) => u._id === user._id);
  const canEdit = isManager || isCreator || isAssignee;
  const isTeamMember = user && user.role === 'Team Member';

  // Status updates
  const handleStatusChange = async (newStatus) => {
    try {
      const res = await API.put(`/tasks/${id}`, { status: newStatus });
      setTask(res.data);
      toast.success(`Status updated to ${newStatus}`);
      fetchTaskDetails(); // Refresh activities
    } catch (err) {
      toast.error(err.message || 'Failed to update status');
    }
  };

  // Checklist updates
  const handleToggleChecklist = async (itemIndex) => {
    // Frontend validation: Only allow Team Members to toggle items assigned to them
    if (isTeamMember) {
      const item = task.checklist[itemIndex];
      if (item.assignedMember && item.assignedMember._id !== user._id) {
        toast.error('You can only update your own checklist items');
        return;
      }
    }

    const updatedChecklist = task.checklist.map((item, idx) =>
      idx === itemIndex ? { ...item, isCompleted: !item.isCompleted } : item
    );
    try {
      const res = await API.put(`/tasks/${id}`, { checklist: updatedChecklist });
      setTask(res.data);
      toast.success('Checklist updated');
      fetchTaskDetails(); // Refresh activities
    } catch (err) {
      toast.error(err.message || 'Failed to update checklist');
    }
  };

  const handleAddChecklist = async (e) => {
    e.preventDefault();
    if (!newChecklistItem.trim()) return;

    const updatedChecklist = [
      ...task.checklist,
      { text: newChecklistItem.trim(), isCompleted: false },
    ];

    try {
      const res = await API.put(`/tasks/${id}`, { checklist: updatedChecklist });
      setTask(res.data);
      setNewChecklistItem('');
      toast.success('Checklist item added');
      fetchTaskDetails();
    } catch (err) {
      toast.error(err.message || 'Failed to add checklist item');
    }
  };

  const handleDeleteChecklist = async (itemIndex) => {
    const updatedChecklist = task.checklist.filter((_, idx) => idx !== itemIndex);
    try {
      const res = await API.put(`/tasks/${id}`, { checklist: updatedChecklist });
      setTask(res.data);
      toast.success('Checklist item deleted');
      fetchTaskDetails();
    } catch (err) {
      toast.error(err.message || 'Failed to delete checklist item');
    }
  };

  // Comments
  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;

    try {
      const res = await API.post(`/tasks/${id}/comments`, { text: commentText });
      setTask({ ...task, comments: res.data });
      setCommentText('');
      toast.success('Comment posted!');
      fetchTaskDetails();
    } catch (err) {
      toast.error(err.message || 'Failed to post comment');
    }
  };

  // Delete Task
  const handleDeleteConfirm = async () => {
    try {
      await API.delete(`/tasks/${id}`);
      toast.success('Task deleted successfully');
      navigate('/tasks');
    } catch (err) {
      toast.error(err.message || 'Failed to delete task');
    }
  };

  // Edit Task Save handler
  const handleEditSave = async (taskData) => {
    try {
      const res = await API.put(`/tasks/${id}`, taskData);
      setTask(res.data);
      setIsEditOpen(false);
      toast.success('Task details updated!');
      fetchTaskDetails();
    } catch (err) {
      toast.error(err.message || 'Failed to update task');
    }
  };

  // Priority Styles
  const priorityStyles = {
    Critical: 'bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/25',
    High: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/25',
    Medium: 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border border-yellow-500/25',
    Low: 'bg-green-500/10 text-green-600 dark:text-green-400 border border-green-500/25',
  };

  return (
    <div className="space-y-8 p-1 text-slate-800 dark:text-slate-100 max-w-5xl mx-auto">
      
      {/* Back button & Operations */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate('/tasks')}
          className="flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 transition-all"
        >
          <FiArrowLeft className="h-5 w-5" />
          Back to tasks
        </button>

        {canEdit && (
          <div className="flex gap-2">
            <button
              onClick={() => setIsEditOpen(true)}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-900/40 hover:bg-slate-200/50 dark:hover:bg-slate-800/50 font-semibold text-xs transition-all"
            >
              <FiEdit />
              Edit Details
            </button>
            {(isManager || isCreator) && (
              <button
                onClick={() => setIsDeleteOpen(true)}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400 border border-red-500/20 font-semibold text-xs transition-all"
              >
                <FiTrash2 />
                Delete Task
              </button>
            )}
          </div>
        )}
      </div>

      {/* Main Core Layout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Details & Checklist */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Main Title Card */}
          <div className="glass-effect rounded-3xl p-6 border border-slate-200/20">
            <div className="flex items-center gap-3.5 mb-4">
              <span className={`text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${priorityStyles[task.priority]}`}>
                {task.priority} Priority
              </span>
              <span className="text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/25">
                {task.category}
              </span>
            </div>
            
            <h1 className="text-2xl font-black tracking-tight leading-tight mb-4">{task.title}</h1>
            
            <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed whitespace-pre-wrap">
              {task.description || 'No description provided.'}
            </p>

            {/* Tags list */}
            {task.tags && task.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-6 border-t border-slate-200/10 pt-4">
                {task.tags.map((tag) => (
                  <span
                    key={tag}
                    className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-bold tracking-wide px-2 py-0.5 rounded"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Checklist Area */}
          <div className="glass-effect rounded-3xl p-6 border border-slate-200/20">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-sm font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider flex items-center gap-2">
                <FiCheckSquare className="h-5 w-5" />
                Checklist Items
              </h3>
              <span className="text-xs font-bold text-blue-500 bg-blue-500/10 px-2.5 py-0.5 rounded-full">
                {task.progress}% Done
              </span>
            </div>

            {/* Checklist Progress Bar */}
            <div className="w-full h-2 bg-slate-200/50 dark:bg-slate-800/50 rounded-full overflow-hidden mb-6">
              <div
                className={`h-full rounded-full transition-all duration-500 ease-out ${
                  task.progress === 100
                    ? 'bg-gradient-to-r from-green-500 to-emerald-400'
                    : 'bg-gradient-to-r from-blue-500 to-indigo-400'
                }`}
                style={{ width: `${task.progress}%` }}
              ></div>
            </div>

            {/* List */}
            <div className="space-y-3 mb-5">
              {task.checklist && task.checklist.length > 0 ? (
                task.checklist.map((item, idx) => {
                  // Check if current user can toggle this item
                  // User can only toggle if item is assigned to them OR if they are a Team Leader/Admin
                  const isAssignedToUser = item.assignedMember && (
                    item.assignedMember._id === user._id || 
                    item.assignedMember._id?.toString() === user._id?.toString() ||
                    item.assignedMember.toString() === user._id?.toString()
                  );
                  const canToggleItem = isManager || isAssignedToUser;
                  
                  return (
                    <div
                      key={item._id || idx}
                      className="flex flex-col gap-2 p-3 rounded-2xl bg-slate-55/50 dark:bg-slate-850 border border-slate-200/10 text-sm"
                    >
                      <div className="flex items-center justify-between">
                        <label className={`flex items-center gap-3 ${canToggleItem ? 'cursor-pointer' : 'cursor-default'} flex-1 py-1`}>
                          <input
                            type="checkbox"
                            checked={item.isCompleted}
                            onChange={() => handleToggleChecklist(idx)}
                            disabled={!canToggleItem}
                            className={`rounded border-slate-355 text-blue-600 focus:ring-blue-500 h-5 w-5 ${!canToggleItem ? 'opacity-50 cursor-not-allowed' : ''}`}
                          />
                          <span className={`font-medium transition-all ${item.isCompleted ? 'line-through text-slate-400 dark:text-slate-500' : ''}`}>
                            {item.text}
                          </span>
                        </label>
                        {!isTeamMember && canEdit && (
                          <button
                            onClick={() => handleDeleteChecklist(idx)}
                            className="text-red-500 dark:text-red-400 hover:text-red-600 hover:scale-105 p-1 transition-all"
                          >
                            <FiTrash2 className="h-4.5 w-4.5" />
                          </button>
                        )}
                      </div>
                      <div className="flex items-center gap-2 ml-8 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-semibold">Assigned to:</span>
                        <span className="font-medium text-blue-600 dark:text-blue-400">
                          {item.assignedMember ? item.assignedMember.username : 'Unassigned'}
                        </span>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-xs text-slate-400 dark:text-slate-500 italic py-2">
                  No checklist items defined.
                </div>
              )}
            </div>

            {/* Add Checklist form */}
            {canEdit && (
              <form onSubmit={handleAddChecklist} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Add item details..."
                  value={newChecklistItem}
                  onChange={(e) => setNewChecklistItem(e.target.value)}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/20 dark:bg-slate-900/20 focus:ring-2 focus:ring-blue-500 focus:outline-none text-xs"
                />
                <button
                  type="submit"
                  className="px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl flex items-center justify-center transition-all"
                >
                  <FiPlus className="h-4 w-4" />
                </button>
              </form>
            )}

          </div>

          {/* Comments Feed */}
          <div className="glass-effect rounded-3xl p-6 border border-slate-200/20">
            <h3 className="text-sm font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-5 flex items-center gap-2">
              <FiMessageSquare className="h-5 w-5" />
              Comments & Discussion
            </h3>

            {/* Comments List */}
            <div className="space-y-4 mb-6 max-h-[300px] overflow-y-auto pr-1">
              {task.comments && task.comments.length > 0 ? (
                task.comments.map((comm) => (
                  <div key={comm._id} className="p-3.5 rounded-2xl bg-slate-55/50 dark:bg-slate-850/50 border border-slate-200/10 text-xs">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="h-6 w-6 rounded-full bg-slate-355 flex items-center justify-center text-[9px] font-bold text-white overflow-hidden">
                        {comm.user.profilePicture ? (
                          <img
                            src={comm.user.profilePicture.startsWith('http') ? comm.user.profilePicture : `http://localhost:5000${comm.user.profilePicture}`}
                            alt="user"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          comm.user.username.substring(0, 2).toUpperCase()
                        )}
                      </div>
                      <span className="font-bold">{comm.user.username}</span>
                      <span className="text-[10px] text-slate-400 ml-auto">
                        {new Date(comm.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{comm.text}</p>
                  </div>
                ))
              ) : (
                <div className="text-xs text-slate-400 dark:text-slate-500 italic py-2">
                  No comments posted yet.
                </div>
              )}
            </div>

            {/* Post comment form */}
            <form onSubmit={handleAddComment} className="flex gap-2">
              <input
                type="text"
                placeholder="Write a comment..."
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/20 dark:bg-slate-900/20 focus:ring-2 focus:ring-blue-500 focus:outline-none text-xs"
              />
              <button
                type="submit"
                className="px-5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-md"
              >
                Send
              </button>
            </form>

          </div>

        </div>

        {/* Right Column: Sidebar Metadata & Audit trail */}
        <div className="space-y-8">
          
          {/* Metadata Cards */}
          <div className="glass-effect rounded-3xl p-6 border border-slate-200/20 space-y-5">
            <h3 className="text-sm font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">Metadata</h3>
            
            {/* Status Selector */}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">Status</label>
              <select
                value={task.status}
                onChange={(e) => handleStatusChange(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-900/40 focus:outline-none text-xs font-bold"
              >
                <option value="Todo">Todo</option>
                <option value="In Progress">In Progress</option>
                <option value="Review">Review</option>
                <option value="Completed">Completed</option>
              </select>
            </div>

            {/* Due date display */}
            <div className="flex items-center gap-3 text-xs">
              <FiCalendar className="h-5 w-5 text-slate-400 shrink-0" />
              <div>
                <span className="text-[10px] text-slate-400 block font-semibold uppercase">Due Date</span>
                <span className="font-bold">{task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'N/A'}</span>
              </div>
            </div>

            {/* Estimated Hours display */}
            <div className="flex items-center gap-3 text-xs">
              <FiClock className="h-5 w-5 text-slate-400 shrink-0" />
              <div>
                <span className="text-[10px] text-slate-400 block font-semibold uppercase">Estimated Hours</span>
                <span className="font-bold">{task.estimatedHours || 0} Hours</span>
              </div>
            </div>

            {/* Attachments link */}
            {task.attachmentLink && (
              <div className="flex items-center gap-3 text-xs border-t border-slate-200/10 pt-4">
                <FiPaperclip className="h-5 w-5 text-slate-400 shrink-0" />
                <div className="min-w-0 flex-1">
                  <span className="text-[10px] text-slate-400 block font-semibold uppercase">Attachment</span>
                  <a
                    href={task.attachmentLink.startsWith('http') || task.attachmentLink.startsWith('/') ? (task.attachmentLink.startsWith('/') ? `http://localhost:5000${task.attachmentLink}` : task.attachmentLink) : '#'}
                    target="_blank"
                    rel="noreferrer"
                    className="font-bold text-blue-600 dark:text-blue-400 hover:underline truncate block"
                  >
                    Open / Download Attachment
                  </a>
                </div>
              </div>
            )}

            {/* Assigned Members */}
            <div className="border-t border-slate-200/10 pt-4">
              <span className="text-[10px] text-slate-400 block font-semibold uppercase mb-3">Assigned Team</span>
              <div className="space-y-2">
                {task.assignedUsers && task.assignedUsers.length > 0 ? (
                  task.assignedUsers.map((user) => (
                    <div key={user._id} className="flex items-center gap-2.5">
                      <div className="h-7 w-7 rounded-full bg-slate-355 flex items-center justify-center text-[10px] font-bold text-white overflow-hidden">
                        {user.profilePicture ? (
                          <img
                            src={user.profilePicture.startsWith('http') ? user.profilePicture : `http://localhost:5000${user.profilePicture}`}
                            alt="avatar"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          user.username.substring(0, 2).toUpperCase()
                        )}
                      </div>
                      <div>
                        <p className="text-xs font-semibold">{user.username}</p>
                        <span className="text-[9px] text-slate-400 capitalize">{user.role}</span>
                      </div>
                    </div>
                  ))
                ) : (
                  <span className="text-xs text-slate-400 dark:text-slate-500 italic">No assigned users.</span>
                )}
              </div>
            </div>

            {/* Created by */}
            {task.createdBy && (
              <div className="border-t border-slate-200/10 pt-4">
                <span className="text-[10px] text-slate-400 block font-semibold uppercase mb-2">Created By</span>
                <div className="flex items-center gap-2.5">
                  <div className="h-6 w-6 rounded-full bg-slate-355 flex items-center justify-center text-[9px] font-bold text-white overflow-hidden">
                    {task.createdBy.profilePicture ? (
                      <img
                        src={task.createdBy.profilePicture.startsWith('http') ? task.createdBy.profilePicture : `http://localhost:5000${task.createdBy.profilePicture}`}
                        alt="avatar"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      task.createdBy.username.substring(0, 2).toUpperCase()
                    )}
                  </div>
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">{task.createdBy.username}</span>
                </div>
              </div>
            )}

          </div>

          {/* Task Audit Trail (Activities) */}
          <div className="glass-effect rounded-3xl p-6 border border-slate-200/20">
            <h3 className="text-sm font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-5 flex items-center gap-2">
              <FiActivity className="h-5 w-5" />
              Task Activities
            </h3>
            
            <div className="space-y-4 max-h-[300px] overflow-y-auto pr-1">
              {activities.length === 0 ? (
                <div className="text-xs text-slate-400 dark:text-slate-500 italic py-2">No activities recorded.</div>
              ) : (
                activities.map((act) => (
                  <div key={act._id} className="text-xs flex flex-col gap-0.5 border-l-2 border-blue-500/20 pl-3.5 pb-2">
                    <p className="font-semibold text-slate-800 dark:text-slate-200 leading-tight">
                      {act.action}
                    </p>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">{act.details}</span>
                    <span className="text-[9px] text-slate-400 mt-1 block">
                      {new Date(act.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

      </div>

      {/* Edit Details Modal */}
      <TaskModal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        task={task}
        onSave={handleEditSave}
      />

      {/* Confirmation delete modal */}
      <ConfirmationModal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDeleteConfirm}
        title="Delete Task"
        message={`Are you sure you want to delete task "${task.title}"? All corresponding activities and comments will be permanently erased.`}
      />

    </div>
  );
};

export default TaskDetails;
