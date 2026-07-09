import React, { useContext } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext.jsx';
import {
  FiGrid,
  FiCheckSquare,
  FiUsers,
  FiUser,
  FiSettings,
  FiLogOut,
} from 'react-icons/fi';

const Sidebar = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { name: 'Dashboard', path: '/', icon: <FiGrid className="h-5 w-5" /> },
    { name: 'Tasks', path: '/tasks', icon: <FiCheckSquare className="h-5 w-5" /> },
  ];

  if (user && user.role !== 'Team Member') {
    navItems.push({ name: 'Teams', path: '/teams', icon: <FiUsers className="h-5 w-5" /> });
  }

  navItems.push({ name: 'Profile', path: '/profile', icon: <FiUser className="h-5 w-5" /> });

  if (user && user.role === 'Admin') {
    navItems.push({
      name: 'Admin Panel',
      path: '/admin',
      icon: <FiSettings className="h-5 w-5" />,
    });
  }

  return (
    <aside className="w-64 glass-effect border-r h-screen hidden md:flex flex-col justify-between p-6 fixed left-0 top-0 z-20 text-slate-800 dark:text-slate-100">
      <div className="flex flex-col gap-8">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white font-extrabold text-xl shadow-lg shadow-blue-500/25">
            T
          </div>
          <div>
            <h1 className="font-bold text-lg leading-tight tracking-wide">TaskManager</h1>
            <span className="text-xs text-slate-400 dark:text-slate-500 font-medium">MERN Suite v1.0</span>
          </div>
        </div>

        {/* User Card */}
        {user && (
          <div className="flex items-center gap-3 p-3 rounded-2xl bg-slate-100/50 dark:bg-slate-800/40 border border-slate-200/20">
            <div className="h-10 w-10 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold text-sm overflow-hidden">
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
            <div className="flex-1 overflow-hidden">
              <h2 className="font-semibold text-sm truncate">{user.username}</h2>
              <span className="text-[11px] bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/25 font-bold uppercase tracking-wider px-2 py-0.5 rounded-full">
                {user.role}
              </span>
            </div>
          </div>
        )}

        {/* Navigation links */}
        <nav className="flex flex-col gap-2">
          {navItems.map((item) => (
            <NavLink
              key={item.name}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-3.5 px-4 py-3 rounded-xl font-medium text-sm transition-all-300 ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20'
                    : 'hover:bg-slate-100 dark:hover:bg-slate-800/40 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`
              }
            >
              {item.icon}
              {item.name}
            </NavLink>
          ))}
        </nav>
      </div>

      {/* Logout button */}
      <div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-3.5 w-full px-4 py-3 rounded-xl font-medium text-sm text-red-500 dark:text-red-400 hover:bg-red-50/50 dark:hover:bg-red-950/20 transition-all-300"
        >
          <FiLogOut className="h-5 w-5" />
          Logout
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
