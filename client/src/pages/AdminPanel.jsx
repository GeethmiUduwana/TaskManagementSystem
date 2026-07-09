import React, { useState, useEffect } from 'react';
import API from '../services/api.js';
import ConfirmationModal from '../components/ConfirmationModal.jsx';
import { toast } from 'react-toastify';
import {
  FiUsers,
  FiBriefcase,
  FiActivity,
  FiShield,
  FiTrash2,
  FiKey,
  FiToggleLeft,
  FiToggleRight,
} from 'react-icons/fi';

const AdminPanel = () => {
  const [users, setUsers] = useState([]);
  const [teamsCount, setTeamsCount] = useState(0);
  const [tasksCount, setTasksCount] = useState(0);
  const [loading, setLoading] = useState(true);

  // States for Password Reset
  const [resettingUser, setResettingUser] = useState(null);
  const [newPassword, setNewPassword] = useState('');

  // States for Deletion
  const [deletingUser, setDeletingUser] = useState(null);

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      // 1. Fetch Users
      const usersRes = await API.get('/users');
      setUsers(usersRes.data);

      // 2. Fetch Teams for count
      const teamsRes = await API.get('/teams');
      setTeamsCount(teamsRes.data.length);

      // 3. Fetch Tasks for count
      const tasksRes = await API.get('/tasks?limit=1');
      setTasksCount(tasksRes.pagination.total);
    } catch (err) {
      toast.error('Failed to load administrative analytics');
      console.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleRoleChange = async (userId, newRole) => {
    try {
      await API.put(`/users/${userId}`, { role: newRole });
      toast.success('User role updated!');
      fetchAdminData();
    } catch (err) {
      toast.error(err.message || 'Failed to update user role');
    }
  };

  const handleStatusToggle = async (userId, currentStatus) => {
    try {
      await API.put(`/users/${userId}`, { isActive: !currentStatus });
      toast.success(`User account ${!currentStatus ? 'activated' : 'deactivated'} successfully!`);
      fetchAdminData();
    } catch (err) {
      toast.error(err.message || 'Failed to toggle status');
    }
  };

  const handlePasswordResetSubmit = async (e) => {
    e.preventDefault();
    if (!resettingUser || !newPassword || newPassword.length < 6) {
      toast.error('Password must be at least 6 characters.');
      return;
    }

    try {
      await API.put(`/users/${resettingUser._id}/reset-password`, { newPassword });
      toast.success(`Password for ${resettingUser.username} has been reset.`);
      setResettingUser(null);
      setNewPassword('');
    } catch (err) {
      toast.error(err.message || 'Failed to reset password');
    }
  };

  const handleDeleteUserConfirm = async () => {
    if (!deletingUser) return;
    try {
      await API.delete(`/users/${deletingUser._id}`);
      toast.success(`User ${deletingUser.username} removed.`);
      setDeletingUser(null);
      fetchAdminData();
    } catch (err) {
      toast.error(err.message || 'Deletion failed');
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-lightBg dark:bg-darkBg">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-blue-500 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8 p-1 text-slate-800 dark:text-slate-100">
      
      {/* Introduction */}
      <div>
        <h2 className="text-2xl font-black tracking-tight">Administrative Space</h2>
        <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
          Perform user role promotions, password resets, account locking, and deletion.
        </p>
      </div>

      {/* System Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass-effect rounded-3xl p-6 border border-slate-200/20 flex items-center gap-4">
          <div className="h-12 w-12 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <FiUsers className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-3xl font-extrabold tracking-tight">{users.length}</h3>
            <p className="text-xs text-slate-400 dark:text-slate-500">System Users</p>
          </div>
        </div>

        <div className="glass-effect rounded-3xl p-6 border border-slate-200/20 flex items-center gap-4">
          <div className="h-12 w-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <FiBriefcase className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-3xl font-extrabold tracking-tight">{teamsCount}</h3>
            <p className="text-xs text-slate-400 dark:text-slate-500">Collaboration Teams</p>
          </div>
        </div>

        <div className="glass-effect rounded-3xl p-6 border border-slate-200/20 flex items-center gap-4">
          <div className="h-12 w-12 rounded-2xl bg-purple-500/10 border border-purple-500/20 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
            <FiActivity className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-3xl font-extrabold tracking-tight">{tasksCount}</h3>
            <p className="text-xs text-slate-400 dark:text-slate-500">Total System Tasks</p>
          </div>
        </div>
      </div>

      {/* Users Management Table */}
      <div className="glass-effect rounded-3xl border border-slate-200/20 overflow-hidden shadow-xl">
        <div className="p-6 border-b border-slate-200/20 bg-slate-50/50 dark:bg-slate-900/50">
          <h3 className="font-extrabold text-sm text-slate-400 dark:text-slate-500 uppercase tracking-wider">User Directory Management</h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200/10 text-slate-400 text-xs font-bold uppercase tracking-wider bg-slate-100/10">
                <th className="py-4 px-6">User details</th>
                <th className="py-4 px-6">Role</th>
                <th className="py-4 px-6 text-center">Status</th>
                <th className="py-4 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/10 text-sm">
              {users.map((item) => (
                <tr key={item._id} className="hover:bg-slate-50/30 dark:hover:bg-slate-800/10 transition-colors">
                  
                  {/* Name details */}
                  <td className="py-4 px-6 flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-slate-355 flex items-center justify-center text-[10px] font-bold text-white overflow-hidden shrink-0">
                      {item.profilePicture ? (
                        <img
                          src={item.profilePicture.startsWith('http') ? item.profilePicture : `http://localhost:5000${item.profilePicture}`}
                          alt="avatar"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        item.username.substring(0, 2).toUpperCase()
                      )}
                    </div>
                    <div>
                      <p className="font-bold">{item.username}</p>
                      <span className="text-[11px] text-slate-400 block leading-none mt-0.5">{item.email}</span>
                    </div>
                  </td>

                  {/* Role picker */}
                  <td className="py-4 px-6">
                    <select
                      value={item.role}
                      onChange={(e) => handleRoleChange(item._id, e.target.value)}
                      className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-900/40 focus:outline-none text-xs font-semibold"
                    >
                      <option value="Team Member">Team Member</option>
                      <option value="Team Leader">Team Leader</option>
                      <option value="Admin">Admin</option>
                    </select>
                  </td>

                  {/* Active Toggle status */}
                  <td className="py-4 px-6 text-center">
                    <button
                      onClick={() => handleStatusToggle(item._id, item.isActive)}
                      className={`text-2xl transition-all-300 ${item.isActive ? 'text-green-500' : 'text-slate-400'}`}
                      title={item.isActive ? 'Deactivate user' : 'Activate user'}
                    >
                      {item.isActive ? <FiToggleRight className="h-7 w-7 mx-auto" /> : <FiToggleLeft className="h-7 w-7 mx-auto" />}
                    </button>
                  </td>

                  {/* Password Reset & Delete */}
                  <td className="py-4 px-6 text-right space-x-2.5">
                    <button
                      onClick={() => setResettingUser(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white transition-all text-xs font-bold border border-slate-200/50 dark:border-slate-850"
                      title="Reset Password"
                    >
                      <FiKey />
                      Reset
                    </button>
                    <button
                      onClick={() => setDeletingUser(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-500/10 text-red-500 hover:bg-red-500/20 transition-all text-xs font-bold border border-red-500/20"
                      title="Delete User"
                    >
                      <FiTrash2 />
                      Delete
                    </button>
                  </td>

                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Password Reset Modal dialog */}
      {resettingUser && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-effect rounded-3xl w-full max-w-sm text-slate-800 dark:text-slate-100 p-6 shadow-2xl transition-all-300">
            <h3 className="text-lg font-bold mb-1">Reset Password</h3>
            <p className="text-xs text-slate-400 dark:text-slate-500 mb-5">
              Reset password credentials for <span className="font-bold text-slate-700 dark:text-slate-300">{resettingUser.username}</span>
            </p>

            <form onSubmit={handlePasswordResetSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">New Password</label>
                <input
                  type="password"
                  placeholder="Min 6 characters"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-900/40 text-xs focus:outline-none"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setResettingUser(null);
                    setNewPassword('');
                  }}
                  className="flex-1 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-750 dark:text-slate-355 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
                >
                  Apply Reset
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete User confirmation modal */}
      <ConfirmationModal
        isOpen={!!deletingUser}
        onClose={() => setDeletingUser(null)}
        onConfirm={handleDeleteUserConfirm}
        title="Remove User Account"
        message={`Are you sure you want to delete user "${deletingUser?.username}"? This will erase their user credentials, team memberships, and profile detail permanently.`}
      />

    </div>
  );
};

export default AdminPanel;
