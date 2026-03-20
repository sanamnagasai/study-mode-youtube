import React from 'react';

export const SessionAnalytics: React.FC = () => {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 text-xs text-slate-300">
      <div className="flex items-center justify-between mb-2">
        <span className="font-semibold text-sm">Session Analytics</span>
        <span className="text-[10px] text-slate-500">placeholder</span>
      </div>
      <ul className="space-y-1 text-slate-400">
        <li>Total focus time today: —</li>
        <li>Pomodoro sessions completed: —</li>
        <li>Blocked videos this session: —</li>
      </ul>
    </div>
  );
};

