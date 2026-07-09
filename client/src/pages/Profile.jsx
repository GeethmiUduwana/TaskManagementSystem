import React, { useState, useEffect, useContext, useRef } from 'react';
import API from '../services/api.js';
import { AuthContext } from '../context/AuthContext.jsx';
import { toast } from 'react-toastify';
import TaskCard from '../components/TaskCard.jsx';
import { FiUser, FiMail, FiLock, FiUpload, FiCheckSquare, FiActivity } from 'react-icons/fi';

const Profile = () => {
  const { user, updateProfile } = useContext(AuthContext);

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [profilePicture, setProfilePicture] = useState('');
  
  // Data
  const [assignedTasks, setAssignedTasks] = useState([]);
  const [userActivities, setUserActivities] = useState([]);
  const [loadingTasks, setLoadingTasks] = useState(true);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  // Email validation function
  const validateEmail = (email) => {
    // Trim leading and trailing spaces
    const trimmedEmail = email.trim();
    
    // Check if email is empty
    if (!trimmedEmail) {
      return { isValid: false, error: 'Email is required.' };
    }
    
    // Check if email contains spaces
    if (trimmedEmail !== email) {
      return { isValid: false, error: 'Email cannot contain spaces.' };
    }
    
    // Check if email contains any whitespace
    if (/\s/.test(email)) {
      return { isValid: false, error: 'Email cannot contain spaces.' };
    }
    
    // Validate Gmail format with regex: ^[A-Za-z0-9._-]+@gmail\.com$
    const gmailRegex = /^[A-Za-z0-9._-]+@gmail\.com$/;
    if (!gmailRegex.test(email)) {
      // Check if it ends with @gmail.com
      if (!email.endsWith('@gmail.com')) {
        return { isValid: false, error: 'Please enter a valid Gmail address ending with @gmail.com.' };
      }
      // If it ends with @gmail.com but doesn't match regex, it has invalid characters
      return { isValid: false, error: 'Email can only contain English letters, numbers, dots (.), underscores (_), and hyphens (-).' };
    }
    
    return { isValid: true, error: null };
  };

  useEffect(() => {
    if (user) {
      setUsername(user.username || '');
      setEmail(user.email || '');
      setProfilePicture(user.profilePicture || '');
      fetchUserProfileData();
    }
  }, [user]);

  const fetchUserProfileData = async () => {
    if (!user) return;
    setLoadingTasks(true);
    try {
      // 1. Fetch tasks assigned to current user
      const tasksRes = await API.get(`/tasks?assignedUser=${user._id}&limit=100`);
      setAssignedTasks(tasksRes.data);

      // 2. Fetch recent activities
      const actRes = await API.get('/tasks/activities');
      // Filter activities performed by current user
      const filtered = actRes.data.filter((act) => act.user._id === user._id);
      setUserActivities(filtered);
    } catch (err) {
      console.error('Failed to load profile user data:', err.message);
    } finally {
      setLoadingTasks(false);
    }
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
      setProfilePicture(res.fileUrl);
      toast.success('Profile avatar uploaded! Save profile to apply changes.');
    } catch (err) {
      toast.error(err.message || 'Avatar upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate email
    const emailValidation = validateEmail(email);
    if (!emailValidation.isValid) {
      toast.error(emailValidation.error);
      return;
    }
    
    if (!username || !email) {
      toast.error('Username and Email are required.');
      return;
    }

    const updateData = { username, email: email.toLowerCase().trim(), profilePicture };
    if (password) {
      if (password.length < 6) {
        toast.error('Password must be at least 6 characters.');
        return;
      }
      updateData.password = password;
    }

    try {
      await updateProfile(updateData);
      setPassword(''); // Clear password field
      toast.success('Profile updated successfully!');
    } catch (err) {
      toast.error(err.message || 'Failed to update profile');
    }
  };

  return (
    <div className="space-y-8 p-1 text-slate-800 dark:text-slate-100">
      
      {/* Intro */}
      <div>
        <h2 className="text-2xl font-black tracking-tight">Your Profile</h2>
        <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
          Update your login credentials, avatar image, and check your workload details.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Profile Edit Card */}
        <div className="lg:col-span-1 glass-effect rounded-3xl p-6 border border-slate-200/20 flex flex-col justify-between">
          
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Avatar display */}
            <div className="flex flex-col items-center gap-3 pb-4">
              <div className="h-24 w-24 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold text-2xl overflow-hidden shadow-xl border-4 border-white/20 relative group">
                {profilePicture ? (
                  <img
                    src={profilePicture.startsWith('http') ? profilePicture : `http://localhost:5000${profilePicture}`}
                    alt="profile"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  user ? user.username.substring(0, 2).toUpperCase() : 'U'
                )}
                
                {/* Upload overlay */}
                <div
                  onClick={() => fileInputRef.current.click()}
                  className="absolute inset-0 bg-slate-900/60 flex items-center justify-center text-white opacity-0 group-hover:opacity-100 cursor-pointer transition-all duration-300"
                >
                  <FiUpload className="h-5 w-5" />
                </div>
              </div>
              
              <button
                type="button"
                onClick={() => fileInputRef.current.click()}
                disabled={uploading}
                className="text-[10px] uppercase font-bold text-blue-600 dark:text-blue-400 tracking-wider hover:underline"
              >
                {uploading ? 'Uploading...' : 'Change Photo'}
              </button>
              
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                className="hidden"
                accept="image/*"
              />
            </div>

            {/* Username */}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">Username</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                  <FiUser className="h-4 w-4" />
                </span>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-900/40 text-xs focus:outline-none"
                  required
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">Email Address</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                  <FiMail className="h-4 w-4" />
                </span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-900/40 text-xs focus:outline-none"
                  required
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">New Password (Optional)</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                  <FiLock className="h-4 w-4" />
                </span>
                <input
                  type="password"
                  placeholder="Leave empty to keep current"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-900/40 text-xs focus:outline-none"
                />
              </div>
            </div>

            {/* Submit */}
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-500 hover:from-blue-700 hover:to-indigo-600 text-white font-bold text-xs transition-all-300 shadow-md shadow-blue-500/10 hover:scale-[1.01]"
            >
              Save Profile Changes
            </button>
          </form>

        </div>

        {/* Assigned Tasks Workload Grid */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Assigned Tasks */}
          <div className="glass-effect rounded-3xl p-6 border border-slate-200/20">
            <h3 className="text-sm font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-5 flex items-center gap-2">
              <FiCheckSquare className="h-5 w-5" />
              Your Assigned Tasks ({assignedTasks.length})
            </h3>
            
            {loadingTasks ? (
              <div className="h-24 flex items-center justify-center text-xs text-slate-400">Loading workload...</div>
            ) : assignedTasks.length === 0 ? (
              <div className="text-xs text-slate-400 dark:text-slate-500 italic py-6 text-center">
                You have no tasks assigned currently.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {assignedTasks.slice(0, 4).map((task) => (
                  <TaskCard key={task._id} task={task} userRole={user?.role} />
                ))}
              </div>
            )}
          </div>

          {/* User Specific Activity log */}
          <div className="glass-effect rounded-3xl p-6 border border-slate-200/20">
            <h3 className="text-sm font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-5 flex items-center gap-2">
              <FiActivity className="h-5 w-5" />
              Your Recent Activities
            </h3>
            
            <div className="space-y-4 max-h-56 overflow-y-auto pr-1">
              {loadingTasks ? (
                <div className="text-xs text-slate-400">Loading activity feed...</div>
              ) : userActivities.length === 0 ? (
                <div className="text-xs text-slate-400 dark:text-slate-500 italic py-2 text-center">
                  No activities recorded yet.
                </div>
              ) : (
                userActivities.map((act) => (
                  <div key={act._id} className="text-xs flex items-start gap-2">
                    <span className="h-1.5 w-1.5 bg-blue-500 rounded-full mt-1.5 shrink-0"></span>
                    <div className="flex-1">
                      <p className="leading-tight">
                        <span className="font-semibold text-slate-700 dark:text-slate-300">{act.action}</span> - {act.details}
                      </p>
                      <span className="text-[9px] text-slate-400 mt-1 block">
                        {new Date(act.createdAt).toLocaleString()}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};

export default Profile;
