import React from 'react';
import { StudyToggle } from './StudyToggle';
import { UnlockCodeForm } from './UnlockCodeForm';
import { LogsView } from './LogsView';
import { SessionAnalytics } from './SessionAnalytics';
import { PomodoroTimer } from './PomodoroTimer';
import { StudyYouTube } from './StudyYouTube';

interface Props {
  studyModeEnabled: boolean;
  onToggle: (enabled: boolean) => Promise<void>;
  onUnlock: (code: string) => Promise<{ unlocked: boolean }>;
}

export const StudyDashboard: React.FC<Props> = ({
  studyModeEnabled,
  onToggle,
  onUnlock
}) => {
  return (
    <div className="flex w-full">
      <div className="w-1/3 border-r border-slate-800 p-4 space-y-4 bg-slate-950">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-semibold">Study Mode</h1>
          <span className="text-xs text-slate-400">
            {studyModeEnabled ? 'ON' : 'OFF'}
          </span>
        </div>
        <StudyToggle enabled={studyModeEnabled} onChange={onToggle} />
        <PomodoroTimer />
        <UnlockCodeForm onUnlock={onUnlock} />
        <SessionAnalytics />
      </div>
      <div className="flex-1 flex flex-col min-h-0 bg-slate-900 overflow-hidden">
        <div className="flex-1 min-h-0 overflow-hidden">
          <StudyYouTube studyModeEnabled={studyModeEnabled} />
        </div>
        <div className="flex-shrink-0 p-4 pt-0">
          <LogsView />
        </div>
      </div>
    </div>
  );
};

