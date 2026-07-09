import React, { useState, useEffect, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import API from '../services/api.js';
import { AuthContext } from '../context/AuthContext.jsx';
import { toast } from 'react-toastify';
import {
  FiCheckSquare,
  FiActivity,
  FiAlertTriangle,
  FiTrendingUp,
  FiClock,
  FiCalendar,
} from 'react-icons/fi';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  LineChart,
  Line,
  CartesianGrid,
  Legend,
} from 'recharts';

const Dashboard = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [tasks, setTasks] = useState([]);
  const [activities, setActivities] = useState([]);

  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      try {
        // Fetch all user's tasks
        const tasksRes = await API.get('/tasks?limit=1000');
        setTasks(tasksRes.data);

        // Fetch recent activities
        const activitiesRes = await API.get('/tasks/activities');
        setActivities(activitiesRes.data);
      } catch (err) {
        toast.error('Failed to load dashboard data');
        console.error(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-lightBg dark:bg-darkBg">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-blue-500 border-t-transparent"></div>
      </div>
    );
  }

  // Calculate Metrics
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'Completed').length;
  const inProgressTasks = tasks.filter((t) => t.status === 'In Progress').length;
  const pendingTasks = tasks.filter((t) => t.status === 'Todo').length;
  const reviewTasks = tasks.filter((t) => t.status === 'Review').length;
  const highPriorityTasks = tasks.filter(
    (t) => t.priority === 'High' || t.priority === 'Critical'
  ).length;
  const overdueTasks = tasks.filter(
    (t) => t.status !== 'Completed' && new Date(t.dueDate) < new Date()
  ).length;

  // Chart 1: Status Distribution
  const statusData = [
    { name: 'Todo', value: pendingTasks, color: '#64748b' },
    { name: 'In Progress', value: inProgressTasks, color: '#3b82f6' },
    { name: 'Review', value: reviewTasks, color: '#a855f7' },
    { name: 'Completed', value: completedTasks, color: '#22c55e' },
  ].filter((item) => item.value > 0);

  // Chart 2: Priority Distribution
  const priorityCounts = { Low: 0, Medium: 0, High: 0, Critical: 0 };
  tasks.forEach((t) => {
    if (priorityCounts[t.priority] !== undefined) {
      priorityCounts[t.priority]++;
    }
  });
  const priorityData = [
    { name: 'Low', count: priorityCounts.Low, fill: '#22c55e' },
    { name: 'Medium', count: priorityCounts.Medium, fill: '#eab308' },
    { name: 'High', count: priorityCounts.High, fill: '#f97316' },
    { name: 'Critical', count: priorityCounts.Critical, fill: '#ef4444' },
  ];

  // Chart 3: Weekly Progress (Completed tasks per day in last 7 days)
  const last7Days = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - i);
    return d.toISOString().substring(0, 10);
  }).reverse();

  const weeklyProgressData = last7Days.map((dateStr) => {
    const completedCount = tasks.filter((t) => {
      if (t.status !== 'Completed' || !t.completionDate) return false;
      return t.completionDate.substring(0, 10) === dateStr;
    }).length;

    const formattedDay = new Date(dateStr).toLocaleDateString([], { weekday: 'short' });
    return { day: formattedDay, Completed: completedCount };
  });

  // Chart 4: Monthly progress
  const monthlyData = [
    { name: 'Jan', Completed: 0 },
    { name: 'Feb', Completed: 0 },
    { name: 'Mar', Completed: 0 },
    { name: 'Apr', Completed: 0 },
    { name: 'May', Completed: 0 },
    { name: 'Jun', Completed: 0 },
    { name: 'Jul', Completed: 0 },
    { name: 'Aug', Completed: 0 },
    { name: 'Sep', Completed: 0 },
    { name: 'Oct', Completed: 0 },
    { name: 'Nov', Completed: 0 },
    { name: 'Dec', Completed: 0 },
  ];
  tasks.forEach((t) => {
    if (t.status === 'Completed' && t.completionDate) {
      const month = new Date(t.completionDate).getMonth();
      monthlyData[month].Completed++;
    }
  });
  // Slice to show up to current month or all
  const currentMonthIdx = new Date().getMonth();
  const filteredMonthlyData = monthlyData.slice(Math.max(0, currentMonthIdx - 5), currentMonthIdx + 1);

  // Upcoming Deadlines (Due in next 7 days, sorted by proximity)
  const upcomingDeadlines = tasks
    .filter((t) => t.status !== 'Completed' && t.dueDate)
    .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
    .slice(0, 5);

  const statsCards = [
    {
      title: 'Total Tasks',
      value: totalTasks,
      icon: <FiCheckSquare className="h-6 w-6 text-blue-500" />,
      desc: 'All active and closed tasks',
      color: 'from-blue-500/10 to-cyan-500/10 border-blue-500/20',
    },
    {
      title: 'Completed',
      value: completedTasks,
      icon: <FiCheckSquare className="h-6 w-6 text-green-500" />,
      desc: `${totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0}% completion rate`,
      color: 'from-green-500/10 to-emerald-500/10 border-green-500/20',
    },
    {
      title: 'In Progress',
      value: inProgressTasks,
      icon: <FiActivity className="h-6 w-6 text-indigo-500" />,
      desc: 'Currently being worked on',
      color: 'from-indigo-500/10 to-purple-500/10 border-indigo-500/20',
    },
    {
      title: 'High/Critical',
      value: highPriorityTasks,
      icon: <FiAlertTriangle className="h-6 w-6 text-orange-500" />,
      desc: 'Requires immediate attention',
      color: 'from-orange-500/10 to-red-500/10 border-orange-500/20',
    },
    {
      title: 'Overdue Tasks',
      value: overdueTasks,
      icon: <FiClock className="h-6 w-6 text-red-500" />,
      desc: 'Missed target due date',
      color: 'from-red-500/10 to-pink-500/10 border-red-500/20',
    },
  ];

  return (
    <div className="space-y-8 p-1 text-slate-800 dark:text-slate-100">
      
      {/* Introduction */}
      <div>
        <h2 className="text-2xl font-black tracking-tight">System Dashboard</h2>
        <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
          Review tasks progress, priority counts, activity feed, and pending deadlines.
        </p>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
        {statsCards.map((card, idx) => (
          <div
            key={idx}
            className={`glass-effect bg-gradient-to-br ${card.color} border rounded-2xl p-5 hover:scale-[1.02] transition-all duration-300 flex flex-col justify-between`}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">{card.title}</span>
              {card.icon}
            </div>
            <div>
              <h3 className="text-3xl font-extrabold tracking-tight">{card.value}</h3>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1.5 leading-tight">{card.desc}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Chart 1: Tasks by Status */}
        <div className="glass-effect rounded-3xl p-6 border border-slate-200/20">
          <h3 className="text-sm font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-6">Tasks by Status</h3>
          <div className="h-64 flex items-center justify-center">
            {statusData.length === 0 ? (
              <div className="text-xs text-slate-400 dark:text-slate-500 italic">No tasks with status to display.</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {statusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'rgba(15, 23, 42, 0.9)',
                      border: 'none',
                      borderRadius: '8px',
                      color: '#fff',
                    }}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Chart 2: Tasks by Priority */}
        <div className="glass-effect rounded-3xl p-6 border border-slate-200/20">
          <h3 className="text-sm font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-6">Tasks by Priority</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={priorityData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                <Tooltip
                  cursor={{ fill: 'rgba(255, 255, 255, 0.05)' }}
                  contentStyle={{
                    backgroundColor: 'rgba(15, 23, 42, 0.9)',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#fff',
                  }}
                />
                <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                  {priorityData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 3: Weekly Progress */}
        <div className="glass-effect rounded-3xl p-6 border border-slate-200/20">
          <h3 className="text-sm font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-6">Weekly Progress</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weeklyProgressData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(100, 116, 139, 0.1)" />
                <XAxis dataKey="day" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(15, 23, 42, 0.9)',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#fff',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="Completed"
                  stroke="#3b82f6"
                  strokeWidth={3}
                  dot={{ r: 4, strokeWidth: 2 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 4: Monthly Completed */}
        <div className="glass-effect rounded-3xl p-6 border border-slate-200/20">
          <h3 className="text-sm font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-6">Monthly Completed</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={filteredMonthlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(15, 23, 42, 0.9)',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#fff',
                  }}
                />
                <Bar dataKey="Completed" fill="#a855f7" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* Downward sections: Activities & Upcoming Deadlines */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Upcoming Deadlines */}
        <div className="glass-effect rounded-3xl p-6 border border-slate-200/20 lg:col-span-1 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-5">Upcoming Deadlines</h3>
            <div className="space-y-4">
              {upcomingDeadlines.length === 0 ? (
                <div className="text-xs text-slate-400 dark:text-slate-500 italic py-4">No upcoming deadlines! All caught up.</div>
              ) : (
                upcomingDeadlines.map((task) => (
                  <Link
                    key={task._id}
                    to={`/tasks/${task._id}`}
                    className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-55/50 dark:bg-slate-850 hover:bg-slate-100 dark:hover:bg-slate-800/40 border border-slate-200/10 transition-all-300 cursor-pointer"
                  >
                    <div className="overflow-hidden pr-2">
                      <p className="font-semibold text-xs truncate leading-snug">{task.title}</p>
                      <span className="text-[10px] text-slate-400 dark:text-slate-500 capitalize">{task.category}</span>
                    </div>
                    <span className="flex items-center gap-1 text-[10px] text-red-500 dark:text-red-400 font-bold bg-red-500/10 px-2.5 py-1 rounded-lg border border-red-500/25 shrink-0">
                      <FiCalendar />
                      {new Date(task.dueDate).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                    </span>
                  </Link>
                ))
              )}
            </div>
          </div>
          {tasks.length > 0 && (
            <Link
              to="/tasks"
              className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline block text-center mt-5"
            >
              View all tasks
            </Link>
          )}
        </div>

        {/* Recent Activity Log */}
        <div className="glass-effect rounded-3xl p-6 border border-slate-200/20 lg:col-span-2">
          <h3 className="text-sm font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-5">Recent Activity</h3>
          <div className="space-y-4 max-h-[360px] overflow-y-auto pr-1">
            {activities.length === 0 ? (
              <div className="text-xs text-slate-400 dark:text-slate-500 italic py-4 text-center">No recent activity logged.</div>
            ) : (
              activities.map((act) => (
                <div key={act._id} className="flex items-start gap-3.5 text-xs text-slate-600 dark:text-slate-300">
                  <div className="h-8 w-8 rounded-full bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-600 dark:text-blue-400 font-extrabold text-[10px] shrink-0 mt-0.5 overflow-hidden">
                    {act.user.profilePicture ? (
                      <img
                        src={act.user.profilePicture.startsWith('http') ? act.user.profilePicture : `http://localhost:5000${act.user.profilePicture}`}
                        alt="avatar"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      act.user.username.substring(0, 2).toUpperCase()
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="leading-relaxed">
                      <span className="font-bold text-slate-800 dark:text-slate-200 pr-1">{act.user.username}</span>
                      {act.details}
                    </p>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 block">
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
  );
};

export default Dashboard;
