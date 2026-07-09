import React, { useState, useEffect, useContext } from 'react';
import API from '../services/api.js';
import { AuthContext } from '../context/AuthContext.jsx';
import TaskCard from '../components/TaskCard.jsx';
import TaskModal from '../components/TaskModal.jsx';
import { toast } from 'react-toastify';
import {
  FiSearch,
  FiFilter,
  FiPlus,
  FiDownload,
  FiChevronLeft,
  FiChevronRight,
  FiFileText,
} from 'react-icons/fi';

const Tasks = () => {
  const { user } = useContext(AuthContext);

  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);

  // Pagination & Filters
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [category, setCategory] = useState('');
  const [assignedUser, setAssignedUser] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [sortBy, setSortBy] = useState('latest');
  
  // Date Range (for Reports)
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  
  // All Users (for filter dropdown)
  const [users, setUsers] = useState([]);

  const isManager = user && (user.role === 'Admin' || user.role === 'Team Leader');

  const fetchUsers = async () => {
    try {
      const res = await API.get('/users');
      setUsers(res.data);
    } catch (err) {
      console.error('Failed to load filter users:', err.message);
    }
  };

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const queryParams = {
        page,
        limit: 8,
        sortBy,
      };

      if (search) queryParams.search = search;
      if (status) queryParams.status = status;
      if (priority) queryParams.priority = priority;
      if (category) queryParams.category = category;
      if (assignedUser) queryParams.assignedUser = assignedUser;
      if (dueDate) queryParams.dueDate = dueDate;

      const res = await API.get('/tasks', { params: queryParams });
      setTasks(res.data);
      setPages(res.pagination.pages);
    } catch (err) {
      toast.error('Failed to load tasks');
      console.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [page, search, status, priority, category, assignedUser, dueDate, sortBy]);

  const handleCreateOrUpdateTask = async (taskData) => {
    try {
      if (selectedTask) {
        // Update task
        await API.put(`/tasks/${selectedTask._id}`, taskData);
        toast.success('Task updated successfully!');
      } else {
        // Create task
        await API.post('/tasks', taskData);
        toast.success('Task created successfully!');
      }
      setIsModalOpen(false);
      setSelectedTask(null);
      fetchTasks();
    } catch (err) {
      toast.error(err.message || 'Action failed');
    }
  };

  const handleReportDownload = async (format) => {
    try {
      toast.info(`Preparing report download...`);
      
      const reportParams = {
        priority,
        status,
      };

      if (startDate) reportParams.startDate = startDate;
      if (endDate) reportParams.endDate = endDate;

      const response = await API.get(`/reports/${format}`, {
        params: reportParams,
        responseType: 'blob',
      });

      // Create a link element, trigger download
      const blob = new Blob([response], {
        type: format === 'pdf' ? 'application/pdf' : format === 'excel' ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' : 'text/csv',
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `tasks_report_${Date.now()}.${format === 'excel' ? 'xlsx' : format}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
      toast.success('Report downloaded successfully!');
    } catch (err) {
      toast.error('Failed to download report');
      console.error(err.message);
    }
  };

  const resetFilters = () => {
    setSearch('');
    setStatus('');
    setPriority('');
    setCategory('');
    setAssignedUser('');
    setDueDate('');
    setStartDate('');
    setEndDate('');
    setSortBy('latest');
    setPage(1);
  };

  return (
    <div className="space-y-6 p-1 text-slate-800 dark:text-slate-100">
      
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black tracking-tight">Task Directory</h2>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
            Create, filter, sort, and download task lists.
          </p>
        </div>

        {isManager && (
          <button
            onClick={() => {
              setSelectedTask(null);
              setIsModalOpen(true);
            }}
            className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-500 hover:from-blue-700 hover:to-indigo-600 text-white font-semibold text-sm shadow-lg shadow-blue-500/25 transition-all-300 hover:scale-[1.02] shrink-0"
          >
            <FiPlus className="h-5 w-5" />
            Create Task
          </button>
        )}
      </div>

      {/* Filter and Download Section */}
      <div className="glass-effect rounded-3xl p-5 border border-slate-200/20 space-y-4">
        
        {/* Search & Basic filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          
          {/* Search bar */}
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
              <FiSearch className="h-4.5 w-4.5" />
            </span>
            <input
              type="text"
              placeholder="Search title, tags..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-900/40 focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all text-xs"
            />
          </div>

          {/* Status */}
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-900/40 focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all text-xs"
          >
            <option value="">All Statuses</option>
            <option value="Todo">Todo</option>
            <option value="In Progress">In Progress</option>
            <option value="Review">Review</option>
            <option value="Completed">Completed</option>
          </select>

          {/* Priority */}
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-900/40 focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all text-xs"
          >
            <option value="">All Priorities</option>
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
            <option value="Critical">Critical</option>
          </select>

          {/* Sorting */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-900/40 focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all text-xs"
          >
            <option value="latest">Sort: Latest</option>
            <option value="oldest">Sort: Oldest</option>
            <option value="dueDate">Sort: Due Date</option>
          </select>

        </div>

        {/* Advanced Filters Drawer */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 border-t border-slate-200/10 pt-4">
          
          {/* Category */}
          <input
            type="text"
            placeholder="Category filter..."
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-900/40 focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all text-xs"
          />

          {/* Assignee */}
          <select
            value={assignedUser}
            onChange={(e) => setAssignedUser(e.target.value)}
            className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-900/40 focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all text-xs"
          >
            <option value="">All Assignees</option>
            {users.map((u) => (
              <option key={u._id} value={u._id}>{u.username}</option>
            ))}
          </select>

          {/* Specific due date */}
          <input
            type="date"
            placeholder="Specific Due Date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-900/40 focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all text-xs text-slate-400 dark:text-slate-500"
          />

          {/* Reset Filters button */}
          <button
            onClick={resetFilters}
            className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800/40 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 font-bold transition-all text-xs"
          >
            Clear Filters
          </button>

        </div>

        {/* Report Downloader panel */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200/10 pt-4 text-xs">
          
          {/* Report Date filters */}
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-slate-400 dark:text-slate-500 font-semibold uppercase tracking-wider text-[10px]">Report Range:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white/20 dark:bg-slate-900/20 text-[11px]"
            />
            <span className="text-slate-400">-</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white/20 dark:bg-slate-900/20 text-[11px]"
            />
          </div>

          {/* Export triggers */}
          <div className="flex items-center gap-2">
            <span className="text-slate-400 dark:text-slate-500 font-semibold uppercase tracking-wider text-[10px] hidden sm:inline">Export:</span>
            <button
              onClick={() => handleReportDownload('pdf')}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400 border border-red-500/20 font-bold transition-all"
            >
              <FiFileText />
              PDF
            </button>
            <button
              onClick={() => handleReportDownload('excel')}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-green-500/10 hover:bg-green-500/20 text-green-600 dark:text-green-400 border border-green-500/20 font-bold transition-all"
            >
              <FiDownload />
              Excel
            </button>
            <button
              onClick={() => handleReportDownload('csv')}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-500/10 hover:bg-slate-500/20 text-slate-600 dark:text-slate-400 border border-slate-500/20 font-bold transition-all"
            >
              <FiDownload />
              CSV
            </button>
          </div>

        </div>

      </div>

      {/* Grid of Tasks */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="glass-effect rounded-2xl h-52 animate-pulse bg-slate-200/20 dark:bg-slate-800/10 border border-slate-200/5 p-5 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="h-4 bg-slate-300 dark:bg-slate-700 rounded w-1/3"></div>
                <div className="h-6 bg-slate-300 dark:bg-slate-700 rounded w-full"></div>
                <div className="h-4 bg-slate-300 dark:bg-slate-700 rounded w-5/6"></div>
              </div>
              <div className="h-4 bg-slate-300 dark:bg-slate-700 rounded w-1/2"></div>
            </div>
          ))}
        </div>
      ) : tasks.length === 0 ? (
        <div className="glass-effect rounded-3xl p-16 text-center text-slate-400 dark:text-slate-500 border border-slate-200/10 max-w-md mx-auto">
          <p className="text-base font-bold">No Tasks Found</p>
          <p className="text-xs mt-1">Try resetting your filter parameters or create a new task.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {tasks.map((task) => (
            <TaskCard
              key={task._id}
              task={task}
              onEdit={() => {
                setSelectedTask(task);
                setIsModalOpen(true);
              }}
              userRole={user ? user.role : 'Team Member'}
            />
          ))}
        </div>
      )}

      {/* Pagination Controls */}
      {pages > 1 && (
        <div className="flex items-center justify-center gap-4 pt-4 text-xs font-semibold">
          <button
            onClick={() => setPage(Math.max(1, page - 1))}
            disabled={page === 1}
            className="p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-600 dark:text-slate-300 rounded-xl disabled:opacity-50 disabled:hover:bg-slate-100 transition-all border border-slate-200 dark:border-slate-850"
          >
            <FiChevronLeft className="h-5 w-5" />
          </button>
          
          <span className="text-slate-400">
            Page <span className="text-slate-800 dark:text-slate-100 font-extrabold">{page}</span> of {pages}
          </span>

          <button
            onClick={() => setPage(Math.min(pages, page + 1))}
            disabled={page === pages}
            className="p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-600 dark:text-slate-300 rounded-xl disabled:opacity-50 disabled:hover:bg-slate-100 transition-all border border-slate-200 dark:border-slate-850"
          >
            <FiChevronRight className="h-5 w-5" />
          </button>
        </div>
      )}

      {/* Task Creation/Editing Modal */}
      <TaskModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedTask(null);
        }}
        task={selectedTask}
        onSave={handleCreateOrUpdateTask}
      />

    </div>
  );
};

export default Tasks;
