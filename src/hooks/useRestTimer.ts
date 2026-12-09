
import {
    useState,
    useEffect,
    useCallback,
  } from 'react';
  
  import { AppState } from 'react-native';
  
  import type {
    RestTimerState,
  } from '../types/restTimer';
  
  const MAX_DURATION = 3600;
  
  const INITIAL_STATE: RestTimerState = {
    status: 'idle',
    durationSeconds: 0,
    remainingSeconds: 0,
    endTime: null,
    sourceSetId: null,
  };
  
  function getRemainingSeconds(
    endTime: number
  ): number {
    return Math.max(
      0,
      Math.ceil((endTime - Date.now()) / 1000)
    );
  }
  
  function normaliseDuration(
    seconds: number
  ): number {
    if (!Number.isFinite(seconds)) {
      return 0;
    }
  
    return Math.min(
      MAX_DURATION,
      Math.max(0, Math.round(seconds))
    );
  }
  
  function completeTimer(
    state: RestTimerState
  ): RestTimerState {
    return {
      ...state,
      status: 'completed',
      remainingSeconds: 0,
      endTime: null,
    };
  }
  
  export function useRestTimer() {
    const [timer, setTimer] =
      useState<RestTimerState>(INITIAL_STATE);
  
    const start = useCallback(
      (
        seconds: number,
        sourceSetId: string | null = null
      ) => {
        const duration = normaliseDuration(seconds);
  
        if (duration === 0) return;
  
        setTimer({
          status: 'running',
          durationSeconds: duration,
          remainingSeconds: duration,
          endTime: Date.now() + duration * 1000,
          sourceSetId,
        });
      },
      []
    );
  
    const tick = useCallback(() => {
      setTimer((previous) => {
        if (
          previous.status !== 'running' ||
          previous.endTime === null
        ) {
          return previous;
        }
  
        const remaining = getRemainingSeconds(
          previous.endTime
        );
  
        if (remaining === 0) {
          return completeTimer(previous);
        }
  
        if (
          remaining === previous.remainingSeconds
        ) {
          return previous;
        }
  
        return {
          ...previous,
          remainingSeconds: remaining,
        };
      });
    }, []);
  
    useEffect(() => {
      if (timer.status !== 'running') return;
  
      tick();
  
      const interval = setInterval(tick, 250);
  
      const subscription =
        AppState.addEventListener(
          'change',
          (nextState) => {
            if (nextState === 'active') {
              tick();
            }
          }
        );
  
      return () => {
        clearInterval(interval);
        subscription.remove();
      };
    }, [timer.status, tick]);
  
    const pause = useCallback(() => {
      setTimer((previous) => {
        if (
          previous.status !== 'running' ||
          previous.endTime === null
        ) {
          return previous;
        }
  
        const remaining = getRemainingSeconds(
          previous.endTime
        );
  
        if (remaining === 0) {
          return completeTimer(previous);
        }
  
        return {
          ...previous,
          status: 'paused',
          remainingSeconds: remaining,
          endTime: null,
        };
      });
    }, []);
  
    const resume = useCallback(() => {
      setTimer((previous) => {
        if (
          previous.status !== 'paused' ||
          previous.remainingSeconds <= 0
        ) {
          return previous;
        }
  
        return {
          ...previous,
          status: 'running',
          endTime:
            Date.now() +
            previous.remainingSeconds * 1000,
        };
      });
    }, []);
  
    const adjustTime = useCallback(
      (seconds: number) => {
        if (!Number.isFinite(seconds)) return;
  
        setTimer((previous) => {
          if (
            previous.status !== 'running' &&
            previous.status !== 'paused'
          ) {
            return previous;
          }
  
          const currentRemaining =
            previous.status === 'running' &&
            previous.endTime !== null
              ? getRemainingSeconds(
                  previous.endTime
                )
              : previous.remainingSeconds;
  
          if (currentRemaining === 0) {
            return completeTimer(previous);
          }
  
          const remaining = normaliseDuration(
            currentRemaining + seconds
          );
  
          if (remaining === 0) {
            return completeTimer(previous);
          }
  
          const appliedAdjustment =
            remaining - currentRemaining;
  
          return {
            ...previous,
            durationSeconds: Math.max(
              remaining,
              previous.durationSeconds +
                appliedAdjustment
            ),
            remainingSeconds: remaining,
            endTime:
              previous.status === 'running'
                ? Date.now() + remaining * 1000
                : null,
          };
        });
      },
      []
    );
  
    const skip = useCallback(() => {
      setTimer(INITIAL_STATE);
    }, []);
  
    const reset = useCallback(() => {
      setTimer(INITIAL_STATE);
    }, []);
  
    const cancelForSet = useCallback(
      (setId: string) => {
        setTimer((previous) => {
          if (previous.sourceSetId !== setId) {
            return previous;
          }
  
          return INITIAL_STATE;
        });
      },
      []
    );
  
    const progress =
      timer.durationSeconds > 0
        ? Math.min(
            1,
            Math.max(
              0,
              timer.remainingSeconds /
                timer.durationSeconds
            )
          )
        : 0;
  
    return {
      ...timer,
      progress,
      start,
      pause,
      resume,
      adjustTime,
      skip,
      reset,
      cancelForSet,
      isRunning: timer.status === 'running',
      isPaused: timer.status === 'paused',
      isCompleted: timer.status === 'completed',
      isVisible: timer.status !== 'idle',
    };
  }
  