import React, { useState } from 'react';
import { checkVideo } from '../lib/api';

interface Props {
  studyModeEnabled: boolean;
}

export const EmbeddedPlayer: React.FC<Props> = ({ studyModeEnabled }) => {
  const [url, setUrl] = useState('');
  const [approvedUrl, setApprovedUrl] = useState<string | null>(null);
  const [decision, setDecision] = useState<'allow' | 'block' | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCheck = async () => {
    if (!url.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await checkVideo(url.trim());
      setDecision(res.decision);
      if (res.decision === 'allow') {
        setApprovedUrl(url.trim());
      } else {
        setApprovedUrl(null);
      }
    } catch {
      setError('Error contacting backend.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">Embedded Study Player</h2>
        <span className="text-[11px] text-slate-500">
          YouTube allowed here when classified as study.
        </span>
      </div>
      <div className="flex gap-2">
        <input
          className="flex-1 rounded-lg bg-slate-900 px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-emerald-500"
          placeholder="Paste a YouTube URL…"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
        <button
          onClick={handleCheck}
          disabled={loading}
          className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-medium disabled:opacity-60"
        >
          {loading ? 'Checking…' : 'Check'}
        </button>
      </div>
      {decision && (
        <p className="text-[11px] text-slate-400">
          Decision:{' '}
          {decision === 'allow' ? 'Allowed (study)' : 'Blocked (entertainment)'}
        </p>
      )}
      {error && <p className="text-[11px] text-red-400">{error}</p>}
      <div className="aspect-video bg-black rounded-lg overflow-hidden mt-2">
        {approvedUrl ? (
          // Electron webview; proxy identifies these requests and allows them
          // while Study Mode is enabled.
          <webview
            src={approvedUrl}
            style={{ width: '100%', height: '100%' }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-slate-600 text-xs">
            {studyModeEnabled
              ? 'Study Mode is ON. Only approved study videos will appear here.'
              : 'Paste a YouTube link and click Check to watch here.'}
          </div>
        )}
      </div>
    </div>
  );
};

