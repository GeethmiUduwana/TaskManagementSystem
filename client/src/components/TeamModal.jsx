import React, { useState, useEffect } from 'react';
import API from '../services/api.js';
import { toast } from 'react-toastify';
import { FiX } from 'react-icons/fi';

const TeamModal = ({ isOpen, onClose, team, onSave }) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [members, setMembers] = useState([]);
  const [allUsers, setAllUsers] = useState([]);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await API.get('/users');
        setAllUsers(res.data);
      } catch (err) {
        console.error('Failed to load users:', err.message);
      }
    };

    if (isOpen) {
      fetchUsers();
    }
  }, [isOpen]);

  useEffect(() => {
    if (team) {
      setName(team.name || '');
      setDescription(team.description || '');
      setMembers(team.members ? team.members.map((m) => m._id) : []);
    } else {
      setName('');
      setDescription('');
      setMembers([]);
    }
  }, [team, isOpen]);

  if (!isOpen) return null;

  const handleCheckboxMember = (userId) => {
    if (members.includes(userId)) {
      setMembers(members.filter((id) => id !== userId));
    } else {
      setMembers([...members, userId]);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !description.trim()) {
      toast.error('Team name and description are required.');
      return;
    }

    onSave({
      name,
      description,
      members,
    });
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="glass-effect rounded-3xl w-full max-w-lg text-slate-800 dark:text-slate-100 max-h-[90vh] overflow-y-auto shadow-2xl transition-all-300">
        
        {/* Header */}
        <div className="p-6 border-b border-slate-200/20 flex items-center justify-between sticky top-0 bg-slate-100/80 dark:bg-slate-900/80 backdrop-blur-md z-10">
          <h2 className="text-xl font-bold tracking-tight">
            {team ? 'Edit Team' : 'Create Team'}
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
          {/* Name */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">Team Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Frontend Crew"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-900/40 focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all-300"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">Description *</label>
            <textarea
              required
              placeholder="Describe what this team operates on..."
              rows="3"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-900/40 focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all-300"
            />
          </div>

          {/* Members Selection */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-3">Add Members</label>
            <div className="space-y-2.5 max-h-56 overflow-y-auto p-1">
              {allUsers.map((u) => (
                <label
                  key={u._id}
                  className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer hover:bg-slate-100/40 dark:hover:bg-slate-850 transition-all ${
                    members.includes(u._id)
                      ? 'border-blue-500 bg-blue-50/10'
                      : 'border-slate-200/30 dark:border-slate-800'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={members.includes(u._id)}
                    onChange={() => handleCheckboxMember(u._id)}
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
          </div>

          {/* Footer Buttons */}
          <div className="pt-4 border-t border-slate-200/20 flex justify-end gap-3 bg-slate-100/50 dark:bg-slate-900/50 backdrop-blur-md">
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
              Save Team
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TeamModal;
