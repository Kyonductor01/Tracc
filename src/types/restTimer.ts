
export type RestTimerStatus =
  | 'idle'
  | 'running'
  | 'paused'
  | 'completed';

export type RestTimerState = {
  status: RestTimerStatus;
  durationSeconds: number;
  remainingSeconds: number;
  endTime: number | null;
  sourceSetId: string | null;
};

export type RestTimerSettings = {
  autoStart: boolean;
  defaultDuration: number;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
};

export const DEFAULT_REST_TIMER_SETTINGS: RestTimerSettings = {
  autoStart: true,
  defaultDuration: 90,
  soundEnabled: true,
  vibrationEnabled: true,
};
