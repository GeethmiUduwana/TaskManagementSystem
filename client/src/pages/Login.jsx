import React, { useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext.jsx';
import { toast } from 'react-toastify';
import { FiMail, FiLock, FiLogIn } from 'react-icons/fi';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { login, loading } = useContext(AuthContext);
  const navigate = useNavigate();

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate email if it looks like an email (contains @)
    if (email.includes('@')) {
      const emailValidation = validateEmail(email);
      if (!emailValidation.isValid) {
        toast.error(emailValidation.error);
        return;
      }
    }
    
    if (!email || !password) {
      toast.error('Please enter email/username and password');
      return;
    }

    // Convert email to lowercase before submitting if it's an email
    const normalizedEmail = email.includes('@') ? email.toLowerCase().trim() : email;

    try {
      await login(normalizedEmail, password);
      toast.success('Welcome back!');
      navigate('/');
    } catch (err) {
      toast.error(err.message || 'Login failed');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center gradient-bg-light dark:gradient-bg-dark px-4 transition-all duration-300">
      <div className="glass-effect rounded-3xl p-8 w-full max-w-md shadow-2xl relative overflow-hidden border border-white/20 dark:border-white/5 text-slate-800 dark:text-slate-100">
        
        {/* Decorative Glowing Circle */}
        <div className="absolute -top-12 -right-12 h-36 w-36 bg-blue-500/20 rounded-full blur-2xl pulse-glow"></div>
        <div className="absolute -bottom-12 -left-12 h-36 w-36 bg-indigo-500/20 rounded-full blur-2xl pulse-glow"></div>

        {/* Title */}
        <div className="text-center mb-8 relative z-10">
          <div className="h-12 w-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white font-extrabold text-2xl shadow-xl shadow-blue-500/20 mx-auto mb-3">
            T
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">Access Your Tasks</h1>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
            Sign in to access your dashboard
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5 relative z-10">
          
          {/* Email / Username */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1.5">Email or Username</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                <FiMail className="h-4.5 w-4.5" />
              </span>
              <input
                type="text"
                placeholder="you@domain.com or username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-900/40 focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all-300 text-sm"
                required
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Password</label>
            </div>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                <FiLock className="h-4.5 w-4.5" />
              </span>
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-900/40 focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all-300 text-sm"
                required
              />
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 mt-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-505 hover:from-blue-700 hover:to-indigo-605 text-white font-bold text-sm shadow-xl shadow-blue-500/20 transition-all-300 flex items-center justify-center gap-2 hover:scale-[1.01]"
          >
            <FiLogIn className="h-4.5 w-4.5" />
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        {/* Register link */}
        <div className="text-center mt-6 text-xs text-slate-400 dark:text-slate-500 relative z-10">
          Don't have an account?{' '}
          <Link to="/register" className="font-semibold text-blue-600 dark:text-blue-400 hover:underline">
            Register here
          </Link>
        </div>

      </div>
    </div>
  );
};

export default Login;
