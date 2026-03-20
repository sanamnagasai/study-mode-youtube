import React, { useEffect, useState } from 'react';
import { StudyDashboard } from './components/StudyDashboard';
import { getStatus, setStudyMode, unlock } from './lib/api';

const App: React.FC = () => {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const status = await getStatus();
        setEnabled(status.enabled);
      } catch {
        // backend not ready yet
      }
    })();
  }, []);

  const handleToggle = async (next: boolean) => {
    await setStudyMode(next);
    setEnabled(next);
  };

  const handleUnlock = async (code: string) => {
    return unlock(code).then((res) => {
      if (res.unlocked) setEnabled(false);
      return res;
    });
  };

  return (
    <div className="min-h-screen flex">
      <StudyDashboard
        studyModeEnabled={enabled}
        onToggle={handleToggle}
        onUnlock={handleUnlock}
      />
    </div>
  );
};

export default App;

