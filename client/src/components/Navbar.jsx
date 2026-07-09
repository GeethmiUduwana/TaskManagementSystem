import React, { useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext.jsx';
import ThemeToggle from './ThemeToggle.jsx';
import API from '../services/api.js';
import { FiBell, FiMenu, FiX, FiCheck } from 'react-icons/fi';

const Navbar = ({ onMobileMenuToggle, isMobileMenuOpen }) => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchNotifications = async () => {
    if (!user) return;
    try {
      const res = await API.get('/notifications');
      setNotifications(res.data);
      const unread = res.data.filter((n) => !n.isRead).length;
      setUnreadCount(unread);
    } catch (error) {
      console.error('Failed to fetch notifications:', error.message);
    }
  };

  useEffect(() => {
    fetchNotifications();
    // Poll notifications every 45 seconds for a dynamic feel
    const interval = setInterval(fetchNotifications, 45000);
    return () => clearInterval(interval);
  }, [user]);

  const markAllRead = async () => {
    try {
      await API.put('/notifications/read-all');
      fetchNotifications();
    } catch (error) {
      console.error(error.message);
    }
  };

  const markAsRead = async (e, id) => {
    e.stopPropagation();
    try {
      await API.put(`/notifications/${id}`);
      fetchNotifications();
    } catch (error) {
      console.error(error.message);
    }
  };

  return (
    <nav className="h-20 glass-effect border-b fixed top-0 right-0 left-0 md:left-64 z-10 px-6 flex items-center justify-between text-slate-800 dark:text-slate-100">
      {/* Title */}
      <div className="flex items-center gap-4">
        <button
          onClick={onMobileMenuToggle}
          className="md:hidden p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
          aria-label="Toggle menu"
        >
          {isMobileMenuOpen ? <FiX className="h-6 w-6" /> : <FiMenu className="h-6 w-6" />}
        </button>
        <div className="hidden sm:block">
          <h1 className="text-xl font-bold tracking-tight">
            Welcome back, {user ? user.username : 'User'}!
          </h1>
          <p className="text-xs text-slate-400 dark:text-slate-500">
            Let's stay productive today.
          </p>
        </div>
      </div>

      {/* Right side items */}
      <div className="flex items-center gap-4">
        {/* Notifications Icon & Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowDropdown(!showDropdown)}
            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-900/40 hover:bg-slate-200/50 dark:hover:bg-slate-800/50 text-slate-700 dark:text-slate-200 transition-all-300 shadow-sm relative"
            aria-label="Notifications"
          >
            <FiBell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 h-5 w-5 rounded-full bg-red-500 border-2 border-white dark:border-darkBg flex items-center justify-center text-[10px] font-extrabold text-white animate-bounce">
                {unreadCount}
              </span>
            )}
          </button>

          {showDropdown && (
            <div className="absolute right-0 mt-3 w-80 glass-effect border rounded-2xl shadow-xl overflow-hidden z-30 text-sm">
              <div className="p-4 border-b bg-slate-50/50 dark:bg-slate-900/50 flex items-center justify-between">
                <span className="font-bold text-slate-800 dark:text-slate-100">Notifications</span>
                {unreadCount > 0 && (
                  <button
                    onClick={markAllRead}
                    className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    Mark all read
                  </button>
                )}
              </div>

              <div className="max-h-72 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-slate-400 dark:text-slate-500">
                    No notifications yet.
                  </div>
                ) : (
                  notifications.map((notif) => (
                    <div
                      key={notif._id}
                      onClick={() => navigate('/tasks')}
                      className={`p-3.5 border-b border-slate-100 dark:border-slate-800/50 flex items-start gap-2.5 hover:bg-slate-50/50 dark:hover:bg-slate-800/20 cursor-pointer transition-all-300 ${
                        !notif.isRead ? 'bg-blue-50/20 dark:bg-blue-950/10' : ''
                      }`}
                    >
                      <div className="flex-1">
                        <p className={`text-xs ${!notif.isRead ? 'font-semibold text-slate-800 dark:text-slate-200' : 'text-slate-500 dark:text-slate-400'}`}>
                          {notif.text}
                        </p>
                        <span className="text-[10px] text-slate-400 mt-1 block">
                          {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      {!notif.isRead && (
                        <button
                          onClick={(e) => markAsRead(e, notif._id)}
                          className="h-5 w-5 rounded-md bg-blue-500/10 text-blue-600 hover:bg-blue-500/20 flex items-center justify-center transition-all-300"
                          title="Mark read"
                        >
                          <FiCheck className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Theme Toggle */}
        <ThemeToggle />

        {/* Mobile Profile Pic */}
        <div
          onClick={() => navigate('/profile')}
          className="h-10 w-10 rounded-xl bg-blue-500 flex items-center justify-center text-white font-bold text-sm cursor-pointer shadow-sm overflow-hidden md:shadow-none"
        >
          {user && user.profilePicture ? (
            <img
              src={user.profilePicture.startsWith('http') ? user.profilePicture : `http://localhost:5000${user.profilePicture}`}
              alt="avatar"
              className="h-full w-full object-cover"
            />
          ) : (
            user ? user.username.substring(0, 2).toUpperCase() : 'U'
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
