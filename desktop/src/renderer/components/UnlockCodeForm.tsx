import React, { useState } from 'react';

interface Props {
  onUnlock: (code: string) => Promise<{ unlocked: boolean }>;
}

export const UnlockCodeForm: React.FC<Props> = ({ onUnlock }) => {
  const [code, setCode] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    setLoading(true);
    try {
      const res = await onUnlock(code.trim());
      setStatus(res.unlocked ? 'Unlocked, Study Mode disabled.' : 'Invalid code.');
      if (res.unlocked) setCode('');
    } catch {
      setStatus('Error contacting backend.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-2"
    >
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span>Unlock code</span>
      </div>
      <div className="flex gap-2">
        <input
          className="flex-1 rounded-lg bg-slate-800 px-3 py-1.5 text-xs outline-none focus:ring-2 focus:ring-emerald-500"
          placeholder="Enter unlock code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
        />
        <button
          type="submit"
          disabled={loading}
          className="px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-xs font-medium disabled:opacity-60"
        >
          {loading ? 'Checking…' : 'Unlock'}
        </button>
      </div>
      {status && <p className="text-[11px] text-slate-400">{status}</p>}
    </form>
  );
};

