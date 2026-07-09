import React, { useState, useEffect, useRef, useContext } from 'react';
import API from '../services/api.js';
import { AuthContext } from '../context/AuthContext.jsx';
import { toast } from 'react-toastify';
import { FiX, FiPlus, FiTrash2, FiUpload, FiLink } from 'react-icons/fi';

const TaskModal = ({ isOpen, onClose, task, onSave }) => {
  const { user } = useContext(AuthContext);
  
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [status, setStatus] = useState('Todo');
  const [category, setCategory] = useState('General');
  const [estimatedHours, setEstimatedHours] = useState(0);
  const [attachmentLink, setAttachmentLink] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [tags, setTags] = useState([]);
  
  // Checklist items
  const [checklist, setChecklist] = useState([]);
  const [newChecklistItem, setNewChecklistItem] = useState('');

  // Assignees selection
  const [allUsers, setAllUsers] = useState([]);
  const [assignedUsers, setAssignedUsers] = useState([]);

  // File Upload
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  // Validation errors
  const [errors, setErrors] = useState({
    title: '',
    description: '',
    dueDate: '',
    assignedUsers: '',
    checklist: ''
  });

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        // If user is Team Leader, fetch only team members
        if (user && user.role === 'Team Leader') {
          const res = await API.get('/teams/leader/members');
          setAllUsers(res.data);
        } else {
          // Admin or other roles fetch all users
          const res = await API.get('/users');
          setAllUsers(res.data);
        }
      } catch (err) {
        console.error('Failed to load users:', err.message);
      }
    };

    if (isOpen) {
      fetchUsers();
    }
  }, [isOpen, user]);

  useEffect(() => {
    if (task) {
      setTitle(task.title || '');
      setDescription(task.description || '');
      setDueDate(task.dueDate ? new Date(task.dueDate).toISOString().substring(0, 10) : '');
      setPriority(task.priority || 'Medium');
      setStatus(task.status || 'Todo');
      setCategory(task.category || 'General');
      setEstimatedHours(task.estimatedHours || 0);
      setAttachmentLink(task.attachmentLink || '');
      setTags(task.tags || []);
      setChecklist(task.checklist || []);
      setAssignedUsers(task.assignedUsers ? task.assignedUsers.map((u) => u._id) : []);
    } else {
      // Clear for Create mode
      setTitle('');
      setDescription('');
      setDueDate('');
      setPriority('Medium');
      setStatus('Todo');
      setCategory('General');
      setEstimatedHours(0);
      setAttachmentLink('');
      setTags([]);
      setChecklist([]);
      setAssignedUsers([]);
    }
  }, [task, isOpen]);

  if (!isOpen) return null;

  const handleAddChecklistItem = () => {
    if (!newChecklistItem.trim()) return;
    setChecklist([...checklist, { text: newChecklistItem.trim(), isCompleted: false, assignedMember: '' }]);
    setNewChecklistItem('');
  };

  const handleChecklistMemberChange = (idx, memberId) => {
    const updated = checklist.map((item, i) =>
      i === idx ? { ...item, assignedMember: memberId } : item
    );
    setChecklist(updated);
  };

  const handleRemoveChecklistItem = (index) => {
    const updated = checklist.filter((_, idx) => idx !== index);
    setChecklist(updated);
  };

  const handleToggleChecklistItem = (index) => {
    const updated = checklist.map((item, idx) =>
      idx === index ? { ...item, isCompleted: !item.isCompleted } : item
    );
    setChecklist(updated);
  };

  const handleAddTag = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const tag = tagsInput.trim().replace(/,/g, '');
      if (tag && !tags.includes(tag)) {
        setTags([...tags, tag]);
      }
      setTagsInput('');
    }
  };

  const handleRemoveTag = (tagToRemove) => {
    setTags(tags.filter((tag) => tag !== tagToRemove));
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('attachment', file);

    setUploading(true);
    try {
      const res = await API.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setAttachmentLink(res.fileUrl);
      toast.success('File uploaded successfully!');
    } catch (err) {
      toast.error(err.message || 'File upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleCheckboxUser = (userId) => {
    if (assignedUsers.includes(userId)) {
      setAssignedUsers(assignedUsers.filter((id) => id !== userId));
    } else {
      setAssignedUsers([...assignedUsers, userId]);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Clear previous errors
    setErrors({
      title: '',
      description: '',
      dueDate: '',
      assignedUsers: '',
      checklist: ''
    });

    // Validate Title
    if (!title.trim()) {
      setErrors(prev => ({ ...prev, title: 'Task title is required.' }));
      return;
    }
    if (title.trim().length > 100) {
      setErrors(prev => ({ ...prev, title: 'Task title cannot exceed 100 characters.' }));
      return;
    }

    // Validate Description
    if (!description.trim()) {
      setErrors(prev => ({ ...prev, description: 'Description is required.' }));
      return;
    }
    if (description.trim().length < 10) {
      setErrors(prev => ({ ...prev, description: 'Description must be at least 10 characters.' }));
      return;
    }

    // Validate Due Date
    if (!dueDate) {
      setErrors(prev => ({ ...prev, dueDate: 'Due date is required.' }));
      return;
    }
    const selectedDate = new Date(dueDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (selectedDate < today) {
      setErrors(prev => ({ ...prev, dueDate: 'Due date cannot be in the past.' }));
      return;
    }

    // Validate Assigned Users
    if (assignedUsers.length === 0) {
      setErrors(prev => ({ ...prev, assignedUsers: 'Please assign at least one team member.' }));
      return;
    }

    // Validate Checklist
    if (checklist.length === 0) {
      setErrors(prev => ({ ...prev, checklist: 'Please add at least one checklist item.' }));
      return;
    }
    const hasEmptyChecklistItem = checklist.some(item => !item.text.trim());
    if (hasEmptyChecklistItem) {
      setErrors(prev => ({ ...prev, checklist: 'Checklist item cannot be empty.' }));
      return;
    }

    const taskData = {
      title: title.trim(),
      description: description.trim(),
      dueDate,
      priority,
      status,
      category,
      estimatedHours,
      attachmentLink,
      tags,
      checklist,
      assignedUsers,
    };

    onSave(taskData);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="glass-effect rounded-3xl w-full max-w-2xl text-slate-800 dark:text-slate-100 max-h-[90vh] overflow-y-auto shadow-2xl transition-all-300">
        
        {/* Header */}
        <div className="p-6 border-b border-slate-200/20 flex items-center justify-between sticky top-0 bg-slate-100/80 dark:bg-slate-900/80 backdrop-blur-md z-10">
          <h2 className="text-xl font-bold tracking-tight">
            {task ? 'Edit Task' : 'Create Task'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-200/50 dark:bg-slate-850 hover:bg-slate-355 text-slate-500 dark:hover:text-white transition-all"
          >
            <FiX className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          
          {/* Title */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">Title *</label>
            <input
              type="text"
              required
              placeholder="Task Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={`w-full px-4 py-3 rounded-xl border bg-white/40 dark:bg-slate-900/40 focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all-300 ${errors.title ? 'border-red-500' : 'border-slate-200 dark:border-slate-800'}`}
            />
            {errors.title && <p className="text-xs text-red-500 mt-1">{errors.title}</p>}
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">Description *</label>
            <textarea
              placeholder="Describe the task details..."
              rows="3"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={`w-full px-4 py-3 rounded-xl border bg-white/40 dark:bg-slate-900/40 focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all-300 ${errors.description ? 'border-red-500' : 'border-slate-200 dark:border-slate-800'}`}
            />
            {errors.description && <p className="text-xs text-red-500 mt-1">{errors.description}</p>}
          </div>

          {/* Core grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Due Date */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">Due Date *</label>
              <input
                type="date"
                required
                min={new Date().toISOString().split('T')[0]}
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className={`w-full px-4 py-3 rounded-xl border bg-white/40 dark:bg-slate-900/40 focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all-300 ${errors.dueDate ? 'border-red-500' : 'border-slate-200 dark:border-slate-800'}`}
              />
              {errors.dueDate && <p className="text-xs text-red-500 mt-1">{errors.dueDate}</p>}
            </div>

            {/* Estimated Hours */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">Estimated Hours</label>
              <input
                type="number"
                min="0"
                step="0.5"
                value={estimatedHours}
                onChange={(e) => setEstimatedHours(parseFloat(e.target.value) || 0)}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-900/40 focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all-300"
              />
            </div>

            {/* Priority */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-900/40 focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all-300 text-sm"
              >
                <option value="Low">Low (Green)</option>
                <option value="Medium">Medium (Yellow)</option>
                <option value="High">High (Orange)</option>
                <option value="Critical">Critical (Red)</option>
              </select>
            </div>

            {/* Status */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-900/40 focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all-300 text-sm"
              >
                <option value="Todo">Todo</option>
                <option value="In Progress">In Progress</option>
                <option value="Review">Review</option>
                <option value="Completed">Completed</option>
              </select>
            </div>

            {/* Category */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">Category</label>
              <input
                type="text"
                placeholder="General, Marketing, Code, Design..."
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-900/40 focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all-300"
              />
            </div>

            {/* Tags */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">Tags (Press Enter)</label>
              <input
                type="text"
                placeholder="Add tags..."
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                onKeyDown={handleAddTag}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-900/40 focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all-300"
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="flex items-center gap-1 text-[11px] bg-slate-200/50 dark:bg-slate-850 px-2 py-0.5 rounded-md text-slate-600 dark:text-slate-355 font-semibold"
                  >
                    {tag}
                    <button type="button" onClick={() => handleRemoveTag(tag)} className="text-red-500 font-bold hover:scale-110">×</button>
                  </span>
                ))}
              </div>
            </div>

          </div>

          {/* Assigned Users Checklist */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-3">Assign Members *</label>
            <div className={`grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-48 overflow-y-auto p-1 ${errors.assignedUsers ? 'border-2 border-red-500 rounded-xl' : ''}`}>
              {allUsers.map((u) => (
                <label
                  key={u._id}
                  className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer hover:bg-slate-100/40 dark:hover:bg-slate-850 transition-all ${
                    assignedUsers.includes(u._id)
                      ? 'border-blue-500 bg-blue-50/10'
                      : 'border-slate-200/30 dark:border-slate-800'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={assignedUsers.includes(u._id)}
                    onChange={() => handleCheckboxUser(u._id)}
                    className="rounded border-slate-355 text-blue-600 focus:ring-blue-500 h-4 w-4"
                  />
                  <div className="h-7 w-7 rounded-full bg-slate-300 flex items-center justify-center text-[10px] font-bold text-white overflow-hidden">
                    {u.profilePicture ? (
                      <img
                        src={u.profilePicture.startsWith('http') ? u.profilePicture : `http://localhost:5000${u.profilePicture}`}
                        alt={u.username}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      u.username.substring(0, 2).toUpperCase()
                    )}
                  </div>
                  <div>
                    <p className="text-xs font-semibold leading-tight">{u.username}</p>
                    <span className="text-[9px] text-slate-400 capitalize">{u.role}</span>
                  </div>
                </label>
              ))}
            </div>
            {errors.assignedUsers && <p className="text-xs text-red-500 mt-1">{errors.assignedUsers}</p>}
          </div>

          {/* Attachment upload */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">Attachment URL or Local File Upload</label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Attachment link (or upload file)"
                value={attachmentLink}
                onChange={(e) => setAttachmentLink(e.target.value)}
                className="flex-1 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-900/40 focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all-300 text-sm"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current.click()}
                disabled={uploading}
                className="px-4 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-300 rounded-xl flex items-center justify-center gap-1.5 transition-all-300 border border-slate-200 dark:border-slate-850"
              >
                <FiUpload />
                {uploading ? '...' : 'Upload'}
              </button>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                className="hidden"
                accept=".jpg,.jpeg,.png,.pdf,.doc,.docx,.xls,.xlsx,.zip"
              />
            </div>
          </div>

          {/* Checklist management */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">Checklist Items *</label>
            <div className="flex gap-2 mb-3">
              <input
                type="text"
                placeholder="New checklist item..."
                value={newChecklistItem}
                onChange={(e) => setNewChecklistItem(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddChecklistItem(); } }}
                className={`flex-1 px-4 py-3 rounded-xl border bg-white/40 dark:bg-slate-900/40 focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all-300 text-sm ${errors.checklist ? 'border-red-500' : 'border-slate-200 dark:border-slate-800'}`}
              />
              <button
                type="button"
                onClick={handleAddChecklistItem}
                className="px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl flex items-center justify-center transition-all-300"
              >
                <FiPlus className="h-5 w-5" />
              </button>
            </div>
            
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {checklist.map((item, idx) => (
                <div key={idx} className="flex flex-col gap-2 p-2.5 rounded-xl bg-slate-100/50 dark:bg-slate-850 border border-slate-200/20 text-sm">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={item.isCompleted}
                        onChange={() => handleToggleChecklistItem(idx)}
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 h-4.5 w-4.5"
                      />
                      <span className={item.isCompleted ? 'line-through text-slate-400 dark:text-slate-500' : ''}>
                        {item.text}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveChecklistItem(idx)}
                      className="text-red-500 dark:text-red-400 hover:text-red-600 hover:scale-105 p-1 rounded transition-all-300"
                    >
                      <FiTrash2 className="h-4 w-4" />
                    </button>
                  </div>
                  {assignedUsers.length > 0 && (
                    <div className="flex items-center gap-2 ml-7">
                      <label className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold uppercase tracking-wider">Assign to:</label>
                      <select
                        value={item.assignedMember || ''}
                        onChange={(e) => handleChecklistMemberChange(idx, e.target.value)}
                        className="flex-1 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-900/40 focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all-300 text-xs"
                      >
                        <option value="">Select member...</option>
                        {assignedUsers.map((userId) => {
                          const user = allUsers.find((u) => u._id === userId);
                          return user ? (
                            <option key={userId} value={userId}>
                              {user.username}
                            </option>
                          ) : null;
                        })}
                      </select>
                    </div>
                  )}
                </div>
              ))}
              {checklist.length === 0 && (
                <p className="text-xs text-slate-400 dark:text-slate-500 italic p-1">No checklist items added.</p>
              )}
            </div>
            {errors.checklist && <p className="text-xs text-red-500 mt-1">{errors.checklist}</p>}
          </div>

          {/* Footer Submit Buttons */}
          <div className="pt-6 border-t border-slate-200/20 flex justify-end gap-3 sticky bottom-0 bg-slate-100/50 dark:bg-slate-900/50 backdrop-blur-md">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-300 font-semibold text-sm transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-500 hover:from-blue-700 hover:to-indigo-600 text-white font-semibold text-sm shadow-lg shadow-blue-500/20 transition-all-300"
            >
              Save Task
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};

export default TaskModal;
