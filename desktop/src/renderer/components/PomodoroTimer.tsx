import React, { useEffect, useState } from 'react';

const WORK_MINUTES = 25;
const BREAK_MINUTES = 5;

type Mode = 'work' | 'break';

export const PomodoroTimer: React.FC = () => {
  const [mode, setMode] = useState<Mode>('work');
  const [secondsLeft, setSecondsLeft] = useState(WORK_MINUTES * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          const nextMode: Mode = mode === 'work' ? 'break' : 'work';
          setMode(nextMode);
          return (nextMode === 'work' ? WORK_MINUTES : BREAK_MINUTES) * 60;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, mode]);

  const minutes = Math.floor(secondsLeft / 60)
    .toString()
    .padStart(2, '0');
  const seconds = (secondsLeft % 60).toString().padStart(2, '0');

  const toggleRunning = () => setRunning((r) => !r);

  const reset = () => {
    setRunning(false);
    setMode('work');
    setSecondsLeft(WORK_MINUTES * 60);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 text-xs text-slate-300 space-y-2">
      <div className="flex items-center justify-between">
        <span className="font-semibold text-sm">Pomodoro</span>
        <span
          className={`px-2 py-0.5 rounded-full text-[10px] ${
            mode === 'work'
              ? 'bg-emerald-600/30 text-emerald-200'
              : 'bg-sky-600/30 text-sky-200'
          }`}
        >
          {mode === 'work' ? 'Focus' : 'Break'}
        </span>
      </div>
      <div className="text-2xl font-mono text-center tracking-wider">
        {minutes}:{seconds}
      </div>
      <div className="flex gap-2 justify-center">
        <button
          onClick={toggleRunning}
          className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px]"
        >
          {running ? 'Pause' : 'Start'}
        </button>
        <button
          onClick={reset}
          className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px]"
        >
          Reset
        </button>
      </div>
    </div>
  );
};

