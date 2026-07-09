import React from 'react';
import { FiAlertTriangle } from 'react-icons/fi';

const ConfirmationModal = ({ isOpen, onClose, onConfirm, title, message }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="glass-effect rounded-3xl w-full max-w-sm text-slate-800 dark:text-slate-100 p-6 shadow-2xl transition-all-300">
        
        {/* Warning Icon */}
        <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 dark:bg-red-950/30 text-red-600 dark:text-red-400 mb-4 animate-bounce">
          <FiAlertTriangle className="h-6 w-6" />
        </div>

        {/* Details */}
        <h3 className="text-lg font-bold text-center mb-2">{title || 'Confirm Action'}</h3>
        <p className="text-xs text-slate-400 dark:text-slate-500 text-center mb-6 leading-relaxed">
          {message || 'Are you sure you want to perform this action? This step is irreversible.'}
        </p>

        {/* Buttons */}
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-300 font-semibold text-xs transition-all-300 border border-slate-200 dark:border-slate-850"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold text-xs transition-all-300 shadow-md shadow-red-500/10"
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmationModal;
