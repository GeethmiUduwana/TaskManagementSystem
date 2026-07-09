import React, { useState, useContext } from 'react';
import { BrowserRouter as Router, Routes, Route, Outlet, Navigate, NavLink, useNavigate } from 'react-router-dom';
import { AuthProvider, AuthContext } from './context/AuthContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Sidebar from './components/Sidebar.jsx';
import Navbar from './components/Navbar.jsx';

// Pages
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Tasks from './pages/Tasks.jsx';
import TaskDetails from './pages/TaskDetails.jsx';
import Teams from './pages/Teams.jsx';
import Profile from './pages/Profile.jsx';
import AdminPanel from './pages/AdminPanel.jsx';

// Toastify
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

// Icons
import { FiGrid, FiCheckSquare, FiUsers, FiUser, FiSettings, FiLogOut, FiX } from 'react-icons/fi';

const MainLayout = () => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setIsMobileMenuOpen(false);
    navigate('/login');
  };

  const navItems = [
    { name: 'Dashboard', path: '/', icon: <FiGrid className="h-4 w-4" /> },
    { name: 'Tasks', path: '/tasks', icon: <FiCheckSquare className="h-4 w-4" /> },
  ];

  if (user && user.role !== 'Team Member') {
    navItems.push({ name: 'Teams', path: '/teams', icon: <FiUsers className="h-4 w-4" /> });
  }

  navItems.push({ name: 'Profile', path: '/profile', icon: <FiUser className="h-4 w-4" /> });

  if (user && user.role === 'Admin') {
    navItems.push({
      name: 'Admin Panel',
      path: '/admin',
      icon: <FiSettings className="h-4 w-4" />,
    });
  }

  return (
    <div className="min-h-screen gradient-bg-light dark:gradient-bg-dark transition-all duration-300">
      {/* Desktop Sidebar */}
      <Sidebar />

      {/* Mobile Drawer Overlay Menu */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-40 md:hidden transition-all duration-300"
          onClick={() => setIsMobileMenuOpen(false)}
        >
          <div
            className="w-64 bg-slate-900 h-full p-6 text-slate-100 flex flex-col justify-between"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-8">
              {/* Drawer Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-lg bg-blue-600 flex items-center justify-center text-white font-extrabold text-sm shadow">
                    T
                  </div>
                  <span className="font-bold text-sm tracking-wide">TaskManager</span>
                </div>
                <button
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="p-1 rounded-lg bg-slate-800 text-slate-400"
                >
                  <FiX className="h-5 w-5" />
                </button>
              </div>

              {/* Drawer Nav links */}
              <nav className="flex flex-col gap-2">
                {navItems.map((item) => (
                  <NavLink
                    key={item.name}
                    to={item.path}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-4 py-2.5 rounded-xl font-medium text-xs transition-all ${
                        isActive
                          ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20'
                          : 'hover:bg-slate-800 text-slate-400 hover:text-white'
                      }`
                    }
                  >
                    {item.icon}
                    {item.name}
                  </NavLink>
                ))}
              </nav>
            </div>

            {/* Drawer Logout */}
            <button
              onClick={handleLogout}
              className="flex items-center gap-3 w-full px-4 py-2.5 rounded-xl font-medium text-xs text-red-400 hover:bg-red-950/20 transition-all"
            >
              <FiLogOut className="h-4 w-4" />
              Logout
            </button>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="md:pl-64 flex flex-col min-h-screen">
        <Navbar
          onMobileMenuToggle={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          isMobileMenuOpen={isMobileMenuOpen}
        />
        <main className="flex-1 p-6 pt-24 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

const App = () => {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Router>
          <Routes>
            {/* Public Routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* Protected Routes */}
            <Route element={<ProtectedRoute />}>
              <Route element={<MainLayout />}>
                <Route path="/" element={<Dashboard />} />
                <Route path="/tasks" element={<Tasks />} />
                <Route path="/tasks/:id" element={<TaskDetails />} />
                <Route element={<ProtectedRoute allowedRoles={['Admin', 'Team Leader']} />}>
                  <Route path="/teams" element={<Teams />} />
                </Route>
                <Route path="/profile" element={<Profile />} />
                {/* Admin-only Routes */}
                <Route element={<ProtectedRoute allowedRoles={['Admin']} />}>
                  <Route path="/admin" element={<AdminPanel />} />
                </Route>
              </Route>
            </Route>

            {/* Fallback Catch-All */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Router>

        {/* Global Toast Container */}
        <ToastContainer
          position="top-right"
          autoClose={3000}
          hideProgressBar={false}
          newestOnTop
          closeOnClick
          rtl={false}
          pauseOnFocusLoss
          draggable
          pauseOnHover
          theme="colored"
        />
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;
