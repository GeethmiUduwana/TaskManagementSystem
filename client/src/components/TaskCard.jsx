import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FiClock,
  FiCalendar,
  FiPaperclip,
  FiMessageSquare,
  FiAlertCircle,
  FiCheckCircle,
} from 'react-icons/fi';

const TaskCard = ({ task, onEdit, onDelete, userRole }) => {
  const navigate = useNavigate();

  // Priority badge styling
  const priorityStyles = {
    Critical: 'bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20',
    High: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/20',
    Medium: 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border border-yellow-500/20',
    Low: 'bg-green-500/10 text-green-600 dark:text-green-400 border border-green-500/20',
  };

  // Status badge styling
  const statusStyles = {
    Todo: 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border border-slate-500/20',
    'In Progress': 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20',
    Review: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20',
    Completed: 'bg-green-500/10 text-green-600 dark:text-green-400 border border-green-500/20',
  };

  const isCompleted = task.status === 'Completed';

  return (
    <div
      onClick={() => navigate(`/tasks/${task._id}`)}
      className="glass-effect rounded-2xl p-5 flex flex-col justify-between hover:translate-y-[-4px] hover:shadow-xl transition-all-300 cursor-pointer text-slate-800 dark:text-slate-100 group relative overflow-hidden"
    >
      {/* Top badges */}
      <div className="flex items-center justify-between mb-3.5">
        <span className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${priorityStyles[task.priority]}`}>
          {task.priority}
        </span>
        <span className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${statusStyles[task.status]}`}>
          {task.status}
        </span>
      </div>

      {/* Task Content */}
      <div className="mb-4">
        <h3 className={`font-bold text-base mb-1.5 leading-snug group-hover:text-blue-500 transition-colors ${isCompleted ? 'line-through text-slate-400 dark:text-slate-500' : ''}`}>
          {task.title}
        </h3>
        <p className="text-xs text-slate-400 dark:text-slate-500 line-clamp-2 leading-relaxed">
          {task.description || 'No description provided.'}
        </p>
      </div>

      {/* Checklist Progress Bar */}
      <div className="mb-4.5">
        <div className="flex justify-between items-center mb-1 text-[11px] font-semibold">
          <span className="text-slate-400 dark:text-slate-500">Progress</span>
          <span className={task.progress === 100 ? 'text-green-500' : 'text-blue-500'}>
            {task.progress}%
          </span>
        </div>
        <div className="w-full h-1.5 bg-slate-200/50 dark:bg-slate-800/50 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ease-out ${
              task.progress === 100
                ? 'bg-gradient-to-r from-green-500 to-emerald-400'
                : 'bg-gradient-to-r from-blue-500 to-indigo-400'
            }`}
            style={{ width: `${task.progress}%` }}
          ></div>
        </div>
      </div>

      {/* Divider */}
      <div className="border-t border-slate-200/20 dark:border-slate-800/30 pt-3.5 mt-auto flex items-center justify-between text-xs text-slate-400 dark:text-slate-500">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1">
            <FiCalendar className="h-3.5 w-3.5 text-slate-400" />
            {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'N/A'}
          </span>
          {task.estimatedHours > 0 && (
            <span className="flex items-center gap-1" title="Estimated hours">
              <FiClock className="h-3.5 w-3.5 text-slate-400" />
              {task.estimatedHours}h
            </span>
          )}
        </div>

        {/* Assigned Users list */}
        <div className="flex -space-x-2.5 overflow-hidden">
          {task.assignedUsers && task.assignedUsers.length > 0 ? (
            task.assignedUsers.slice(0, 3).map((user) => (
              <div
                key={user._id}
                className="h-6 w-6 rounded-full bg-slate-300 dark:bg-slate-700 border-2 border-white dark:border-slate-900 flex items-center justify-center text-[9px] font-bold text-white overflow-hidden"
                title={user.username}
              >
                {user.profilePicture ? (
                  <img
                    src={user.profilePicture.startsWith('http') ? user.profilePicture : `http://localhost:5000${user.profilePicture}`}
                    alt={user.username}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  user.username.substring(0, 2).toUpperCase()
                )}
              </div>
            ))
          ) : (
            <span className="text-[10px] text-slate-400 italic">Unassigned</span>
          )}
          {task.assignedUsers && task.assignedUsers.length > 3 && (
            <div className="h-6 w-6 rounded-full bg-blue-600 border-2 border-white dark:border-slate-900 flex items-center justify-center text-[9px] font-extrabold text-white">
              +{task.assignedUsers.length - 3}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TaskCard;
