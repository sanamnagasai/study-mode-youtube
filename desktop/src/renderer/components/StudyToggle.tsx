import React from 'react';

interface Props {
  enabled: boolean;
  onChange: (enabled: boolean) => Promise<void>;
}

export const StudyToggle: React.FC<Props> = ({ enabled, onChange }) => {
  const handleClick = () => {
    void onChange(!enabled);
  };

  return (
    <button
      onClick={handleClick}
      className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-sm transition ${
        enabled
          ? 'bg-emerald-600/20 border-emerald-500 text-emerald-100'
          : 'bg-slate-900 border-slate-700 text-slate-200'
      }`}
    >
      <span className="font-medium">Study Mode</span>
      <span
        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs ${
          enabled ? 'bg-emerald-500 text-slate-950' : 'bg-slate-700'
        }`}
      >
        {enabled ? 'ON' : 'OFF'}
      </span>
    </button>
  );
};

