"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const SOUND_KEY = "casa:sound";

type CelebrateOptions = {
  /** marco especial → confete (ex.: casa toda em ordem) */
  milestone?: boolean;
  /** ponto de origem do confete, 0-1 relativo à janela */
  origin?: { x: number; y: number };
};

function safeGet(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function safeSet(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* modo privado: ignora */
  }
}

export function useCelebration() {
  const [soundEnabled, setSoundEnabled] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    setSoundEnabled(safeGet(SOUND_KEY) === "1");
  }, []);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      safeSet(SOUND_KEY, prev ? "0" : "1");
      return !prev;
    });
  }, []);

  // Dois toques curtos (quinta ascendente), sintetizados: sem arquivo de áudio
  const playChime = useCallback(() => {
    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      const ctx = (ctxRef.current ??= new AC());
      if (ctx.state === "suspended") void ctx.resume();

      const now = ctx.currentTime;
      [523.25, 783.99].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        const t = now + i * 0.09;
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.09, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.3);
      });
    } catch {
      /* áudio indisponível */
    }
  }, []);

  const celebrate = useCallback(
    async ({ milestone = false, origin }: CelebrateOptions = {}) => {
      // Háptico (Android/Chrome; iOS Safari ignora silenciosamente)
      navigator.vibrate?.(milestone ? [14, 50, 14, 50, 28] : [12, 40, 18]);

      if (soundEnabled) playChime();

      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (milestone && !reduced) {
        const { default: confetti } = await import("canvas-confetti");
        confetti({
          particleCount: 90,
          spread: 70,
          startVelocity: 38,
          origin: origin ?? { x: 0.5, y: 0.7 },
          colors: ["#38B58A", "#1E8F6B", "#E8A317", "#BFE6D6", "#18262B"],
          disableForReducedMotion: true,
        });
      }
    },
    [soundEnabled, playChime],
  );

  return { celebrate, soundEnabled, toggleSound };
}
