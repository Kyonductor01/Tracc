import { useEffect, useRef } from 'react';
import type { RestTimerState, RestTimerSettings } from '../types/restTimer';
export function useRestNotifications(timer: RestTimerState, settings: RestTimerSettings) {
  const context = useRef<AudioContext | null>(null);
  const previous = useRef(timer.status);
  useEffect(() => {
    function unlock() {
      try {
        if (!context.current) context.current = new AudioContext();
        void context.current.resume().catch(console.warn);
      } catch (error) { console.warn('Rest audio:', error); }
    }
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      if (context.current) void context.current.close().catch(console.warn);
      context.current = null;
    };
  }, []);
  useEffect(() => {
    if (timer.status === 'completed' && previous.current !== 'completed' && settings.soundEnabled) {
      const ctx = context.current;
      if (ctx && ctx.state === 'running') {
        const oscillator = ctx.createOscillator();
        const gain = ctx.createGain();
        oscillator.frequency.setValueAtTime(660, ctx.currentTime);
        oscillator.frequency.setValueAtTime(880, ctx.currentTime + 0.2);
        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
        oscillator.connect(gain); gain.connect(ctx.destination);
        oscillator.start(); oscillator.stop(ctx.currentTime + 0.5);
      }
    }
    previous.current = timer.status;
  }, [timer.status, settings.soundEnabled]);
}
