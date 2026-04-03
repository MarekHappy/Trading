"use client";
import { useState, useRef, useCallback } from "react";
import type { AppState } from "../lib/typy";

export function useTimer(
  st: AppState,
  setSt: React.Dispatch<React.SetStateAction<AppState>>,
  schedSave: (next: AppState) => void
) {
  const [timerH, setTimerH] = useState(0);
  const [timerM, setTimerM] = useState(10);
  const [timerS, setTimerS] = useState(0);
  const [timerName, setTimerName] = useState("Timer");
  const [timerSound, setTimerSound] = useState("Gong");
  const [timerRemaining, setTimerRemaining] = useState<number | null>(null);
  const [timerRunning, setTimerRunning] = useState(false);
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timerStartedRef = useRef<string | null>(null);
  const timerInfoRef = useRef<{ name: string; duration: number } | null>(null);
  const loopingAudioRef = useRef<HTMLAudioElement | null>(null);
  const [loopingAlarmActive, setLoopingAlarmActive] = useState(false);
  const ambientAudioRef = useRef<HTMLAudioElement | null>(null);
  const [ambientActive, setAmbientActive] = useState(false);

  const stopLoopingAlarm = useCallback(() => {
    if (loopingAudioRef.current) {
      loopingAudioRef.current.pause();
      loopingAudioRef.current.src = "";
      loopingAudioRef.current = null;
    }
    setLoopingAlarmActive(false);
  }, []);

  const startAmbient = useCallback(() => {
    try {
      const audio = new Audio("/Timer_Sounds/646350__danielc12__riachuelo.wav");
      audio.loop = true;
      audio.play();
      ambientAudioRef.current = audio;
      setAmbientActive(true);
    } catch {}
  }, []);

  const stopAmbient = useCallback(() => {
    if (ambientAudioRef.current) {
      ambientAudioRef.current.pause();
      ambientAudioRef.current.src = "";
      ambientAudioRef.current = null;
    }
    setAmbientActive(false);
  }, []);

  const playAlarm = useCallback((sound: string) => {
    const paths: Record<string, string> = {
      "Gong":   "/Timer_Sounds/15401__djgriffin__tibetan-bell.wav",
      "Říčka":  "/Timer_Sounds/646350__danielc12__riachuelo.wav",
    };
    const path = paths[sound];
    if (!path) return;
    if (sound === "Říčka") {
      try {
        const audio = new Audio(path);
        audio.loop = true;
        audio.play();
        loopingAudioRef.current = audio;
        setLoopingAlarmActive(true);
      } catch {}
    } else {
      try { new Audio(path).play(); } catch {}
    }
  }, []);

  const timerStop = useCallback((stopped: string) => {
    if (timerIntervalRef.current) { clearInterval(timerIntervalRef.current); timerIntervalRef.current = null; }
    setTimerRunning(false);
    setTimerRemaining(null);
    if (timerInfoRef.current && timerStartedRef.current) {
      const entry = { id: `t_${Date.now()}`, name: timerInfoRef.current.name,
        duration: timerInfoRef.current.duration, started: timerStartedRef.current, stopped };
      setSt(prev => { const next = { ...prev, timerHistory: [entry, ...(prev.timerHistory||[])].slice(0,50) }; schedSave(next); return next; });
    }
    timerInfoRef.current = null; timerStartedRef.current = null;
  }, [schedSave, setSt]);

  const timerStart = useCallback(() => {
    const total = timerH * 3600 + timerM * 60 + timerS;
    if (total <= 0) return;
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    const started = new Date().toLocaleString("cs-CZ");
    timerStartedRef.current = started;
    timerInfoRef.current = { name: timerName || "Timer", duration: total };
    setTimerRemaining(total);
    setTimerRunning(true);
    timerIntervalRef.current = setInterval(() => {
      setTimerRemaining(prev => {
        if (prev === null || prev <= 1) {
          if (timerIntervalRef.current) { clearInterval(timerIntervalRef.current); timerIntervalRef.current = null; }
          setTimerRunning(false);
          playAlarm(timerSound);
          const stopped = new Date().toLocaleString("cs-CZ");
          if (timerInfoRef.current && timerStartedRef.current) {
            const entry = { id: `t_${Date.now()}`, name: timerInfoRef.current.name,
              duration: timerInfoRef.current.duration, started: timerStartedRef.current, stopped };
            setSt(ps => { const next = { ...ps, timerHistory: [entry, ...(ps.timerHistory||[])].slice(0,50) }; schedSave(next); return next; });
          }
          timerInfoRef.current = null; timerStartedRef.current = null;
          return null;
        }
        return prev - 1;
      });
    }, 1000);
  }, [timerH, timerM, timerS, timerName, timerSound, playAlarm, schedSave, setSt]);

  const fmtDur = (sec: number) => {
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    return `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}`;
  };

  return {
    timerH, setTimerH,
    timerM, setTimerM,
    timerS, setTimerS,
    timerName, setTimerName,
    timerSound, setTimerSound,
    timerRemaining,
    timerRunning,
    timerIntervalRef,
    timerStartedRef,
    timerInfoRef,
    playAlarm,
    stopLoopingAlarm,
    loopingAlarmActive,
    ambientActive,
    startAmbient,
    stopAmbient,
    timerStop,
    timerStart,
    fmtDur,
  };
}
