export type StudyModeStatus = {
  enabled: boolean;
};

export type UnlockResponse = {
  unlocked: boolean;
};

export type VideoDecision = {
  decision: 'allow' | 'block';
  reason?: string;
};

