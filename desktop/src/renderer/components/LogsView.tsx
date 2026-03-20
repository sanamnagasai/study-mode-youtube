import React from 'react';

// Placeholder: in a real app, fetch from backend /analytics or /videos/logs
export const LogsView: React.FC = () => {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 text-xs text-slate-300 min-h-[120px]">
      <div className="flex items-center justify-between mb-2">
        <span className="font-semibold text-sm">Recent Activity</span>
        <span className="text-[10px] text-slate-500">logs placeholder</span>
      </div>
      <p className="text-slate-500">
        Logs of allowed/blocked videos and session events will appear here.
      </p>
    </div>
  );
};

