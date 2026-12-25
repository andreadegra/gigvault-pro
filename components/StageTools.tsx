"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Play,
  Square,
  Mic,
  MicOff,
  Activity,
  Volume2,
  Clock,
  Gauge,
  RotateCcw,
} from "lucide-react";
import { playClickSound, ClickSoundType } from "@/lib/audioEngine";

const NOTE_NAMES = [
  "C",
  "C#",
  "D",
  "D#",
  "E",
  "F",
  "F#",
  "G",
  "G#",
  "A",
  "A#",
  "B",
];

const TEXTS = {
  it: {
    metronomeTitle: "Metronomo Palco",
    tapBtn: "TAP TEMPO",
    startBtn: "AVVIA CLICK",
    stopBtn: "FERMA",
    soundWood: "Woodblock",
    soundBeep: "Beep",
    soundHihat: "Hi-Hat",
    tunerTitle: "Accordatore Cromatico",
    tunerStart: "Attiva Microfono",
    tunerStop: "Spegni Microfono",
    tunerInTune: "INTONATO",
    tunerFlat: "CALANTE ↓",
    tunerSharp: "CRESCENTE ↑",
    tunerWaiting: "Suona una nota vicino al microfono...",
    tunerError: "Impossibile accedere al microfono. Controlla i permessi.",
    showClockTitle: "Orologio Palco & Coprifuoco",
    curfewLabel: "Fine concerto prevista:",
    remainingLabel: "Tempo rimanente:",
    curfewOver: "ORARIO SUPERATO",
    dbTitle: "Fonometro Sala / Palco",
    dbStart: "Avvia Fonometro",
    dbStop: "Ferma Fonometro",
    dbPeak: "Picco",
    dbResetPeak: "Azzera Picco",
    dbNote: "Misurazione indicativa tramite microfono dispositivo.",
  },
  en: {
    metronomeTitle: "Stage Metronome",
    tapBtn: "TAP TEMPO",
    startBtn: "START CLICK",
    stopBtn: "STOP",
    soundWood: "Woodblock",
    soundBeep: "Beep",
    soundHihat: "Hi-Hat",
    tunerTitle: "Chromatic Tuner",
    tunerStart: "Enable Mic",
    tunerStop: "Disable Mic",
    tunerInTune: "IN TUNE",
    tunerFlat: "FLAT ↓",
    tunerSharp: "SHARP ↑",
    tunerWaiting: "Play a note near the microphone...",
    tunerError: "Cannot access microphone. Check browser permissions.",
    showClockTitle: "Stage Clock & Curfew Timer",
    curfewLabel: "Scheduled show end:",
    remainingLabel: "Time remaining:",
    curfewOver: "CURFEW REACHED",
    dbTitle: "Stage / Room dB Meter",
    dbStart: "Start dB Meter",
    dbStop: "Stop dB Meter",
    dbPeak: "Peak",
    dbResetPeak: "Reset Peak",
    dbNote: "Indicative level via device microphone.",
  },
};

function autoCorrelate(buffer: Float32Array, sampleRate: number): number {
  const SIZE = buffer.length;
  let rms = 0;
  for (let i = 0; i < SIZE; i++) {
    const val = buffer[i];
    rms += val * val;
  }
  rms = Math.sqrt(rms / SIZE);
  if (rms < 0.015) return -1;

  let r1 = 0;
  let r2 = SIZE - 1;
  const thres = 0.2;
  for (let i = 0; i < SIZE / 2; i++) {
    if (Math.abs(buffer[i]) < thres) {
      r1 = i;
      break;
    }
  }
  for (let i = 1; i < SIZE / 2; i++) {
    if (Math.abs(buffer[SIZE - i]) < thres) {
      r2 = SIZE - i;
      break;
    }
  }

  const trimmed = buffer.slice(r1, r2);
  const newSize = trimmed.length;
  const c = new Array(newSize).fill(0);
  for (let i = 0; i < newSize; i++) {
    for (let j = 0; j < newSize - i; j++) {
      c[i] = c[i] + trimmed[j] * trimmed[j + i];
    }
  }

  let d = 0;
  while (c[d] > c[d + 1]) d++;
  let maxval = -1;
  let maxpos = -1;
  for (let i = d; i < newSize; i++) {
    if (c[i] > maxval) {
      maxval = c[i];
      maxpos = i;
    }
  }
  let T0 = maxpos;
  const x1 = c[T0 - 1];
  const x2 = c[T0];
  const x3 = c[T0 + 1];
  const a = (x1 + x3 - 2 * x2) / 2;
  const b = (x3 - x1) / 2;
  if (a) T0 = T0 - b / (2 * a);

  return sampleRate / T0;
}
interface Props {
  lang?: "it" | "en";
}

export default function StageTools({ lang = "it" }: Props) {
  const t = TEXTS[lang];

  // Stati Metronomo
  const [bpm, setBpm] = useState(120);
  const [beatsPerMeasure, setBeatsPerMeasure] = useState(4);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentBeat, setCurrentBeat] = useState(0);
  const [soundType, setSoundType] = useState<ClickSoundType>("woodblock");

  const audioCtxRef = useRef<AudioContext | null>(null);
  const nextNoteTimeRef = useRef<number>(0);
  const currentBeatRef = useRef<number>(0);
  const timerIDRef = useRef<number | null>(null);
  const tapTimesRef = useRef<number[]>([]);

  // Stati Accordatore
  const [tunerActive, setTunerActive] = useState(false);
  const [detectedNote, setDetectedNote] = useState<string>("--");
  const [detectedOctave, setDetectedOctave] = useState<string>("");
  const [centsOff, setCentsOff] = useState<number>(0);
  const [detectedHz, setDetectedHz] = useState<number>(0);
  const [micError, setMicError] = useState<string>("");

  const micStreamRef = useRef<MediaStream | null>(null);
  const tunerCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);

  // Stati Orologio Palco & Coprifuoco
  const [nowTime, setNowTime] = useState<Date>(() => new Date());
  const [curfewTime, setCurfewTime] = useState<string>("00:30");

  // Stati Fonometro dB
  const [dbActive, setDbActive] = useState(false);
  const [currentDb, setCurrentDb] = useState(0);
  const [peakDb, setPeakDb] = useState(0);
  const dbStreamRef = useRef<MediaStream | null>(null);
  const dbCtxRef = useRef<AudioContext | null>(null);
  const dbRafRef = useRef<number | null>(null);

  useEffect(() => {
    const clockInterval = window.setInterval(() => {
      setNowTime(new Date());
    }, 1000);
    return () => clearInterval(clockInterval);
  }, []);

  const scheduler = useCallback(() => {
    const ctx = audioCtxRef.current;
    if (!ctx) return;

    while (nextNoteTimeRef.current < ctx.currentTime + 0.1) {
      const beatNumber = currentBeatRef.current;
      playClickSound(ctx, nextNoteTimeRef.current, beatNumber === 0, soundType);

      const delayMs = Math.max(
        0,
        (nextNoteTimeRef.current - ctx.currentTime) * 1000
      );
      setTimeout(() => {
        setCurrentBeat(beatNumber + 1);
      }, delayMs);

      const secondsPerBeat = 60.0 / bpm;
      nextNoteTimeRef.current += secondsPerBeat;
      currentBeatRef.current = (beatNumber + 1) % beatsPerMeasure;
    }
    timerIDRef.current = window.setTimeout(scheduler, 25);
  }, [bpm, beatsPerMeasure, soundType]);

  useEffect(() => {
    if (isPlaying) {
      if (!audioCtxRef.current) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current.state === "suspended") {
        audioCtxRef.current.resume();
      }
      currentBeatRef.current = 0;
      nextNoteTimeRef.current = audioCtxRef.current.currentTime + 0.05;
      scheduler();
    } else {
      if (timerIDRef.current) clearTimeout(timerIDRef.current);
      setCurrentBeat(0);
    }

    return () => {
      if (timerIDRef.current) clearTimeout(timerIDRef.current);
    };
  }, [isPlaying, scheduler]);

  const handleTap = () => {
    const now = performance.now();
    const recent = tapTimesRef.current.filter((tItem) => now - tItem < 2500);
    recent.push(now);
    tapTimesRef.current = recent;

    if (recent.length >= 2) {
      const intervals = [];
      for (let i = 1; i < recent.length; i++) {
        intervals.push(recent[i] - recent[i - 1]);
      }
      const avgMs = intervals.reduce((a, b) => a + b, 0) / intervals.length;
      const newBpm = Math.round(60000 / avgMs);
      setBpm(Math.min(280, Math.max(30, newBpm)));
    }
  };

  const stopTuner = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((track) => track.stop());
      micStreamRef.current = null;
    }
    if (tunerCtxRef.current) {
      tunerCtxRef.current.close().catch(() => {});
      tunerCtxRef.current = null;
    }
    setTunerActive(false);
    setDetectedNote("--");
    setDetectedOctave("");
    setDetectedHz(0);
    setCentsOff(0);
  }, []);

  const startTuner = async () => {
    setMicError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const ctx = new AudioCtx();
      tunerCtxRef.current = ctx;

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      source.connect(analyser);

      const buffer = new Float32Array(analyser.fftSize);
      setTunerActive(true);

      const updatePitch = () => {
        analyser.getFloatTimeDomainData(buffer);
        const pitch = autoCorrelate(buffer, ctx.sampleRate);

        if (pitch > 40 && pitch < 2000) {
          const noteNum = 12 * (Math.log(pitch / 440) / Math.log(2)) + 69;
          const roundedNote = Math.round(noteNum);
          const cents = Math.floor((noteNum - roundedNote) * 100);
          const noteName = NOTE_NAMES[((roundedNote % 12) + 12) % 12];
          const octave = Math.floor(roundedNote / 12) - 1;

          setDetectedNote(noteName);
          setDetectedOctave(String(octave));
          setCentsOff(cents);
          setDetectedHz(Math.round(pitch * 10) / 10);
        }
        rafRef.current = requestAnimationFrame(updatePitch);
      };

      updatePitch();
    } catch {
      setMicError(t.tunerError);
      stopTuner();
    }
  };

  const stopDbMeter = useCallback(() => {
    if (dbRafRef.current) cancelAnimationFrame(dbRafRef.current);
    if (dbStreamRef.current) {
      dbStreamRef.current.getTracks().forEach((track) => track.stop());
      dbStreamRef.current = null;
    }
    if (dbCtxRef.current) {
      dbCtxRef.current.close().catch(() => {});
      dbCtxRef.current = null;
    }
    setDbActive(false);
    setCurrentDb(0);
  }, []);

  const startDbMeter = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      dbStreamRef.current = stream;

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const ctx = new AudioCtx();
      dbCtxRef.current = ctx;

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser);

      const data = new Float32Array(analyser.fftSize);
      setDbActive(true);

      const updateDb = () => {
        analyser.getFloatTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) {
          sum += data[i] * data[i];
        }
        const rms = Math.sqrt(sum / data.length);
        const approxDb = Math.max(
          30,
          Math.min(125, Math.round(20 * Math.log10(Math.max(rms, 0.0001)) + 100))
        );
        setCurrentDb(approxDb);
        setPeakDb((prev) => Math.max(prev, approxDb));
        dbRafRef.current = requestAnimationFrame(updateDb);
      };

      updateDb();
    } catch {
      stopDbMeter();
    }
  };

  useEffect(() => {
    return () => {
      stopTuner();
      stopDbMeter();
    };
  }, [stopTuner, stopDbMeter]);
  // Calcolo minuti rimanenti al coprifuoco
  const getCurfewCountdown = () => {
    const [targetH, targetM] = curfewTime.split(":").map(Number);
    if (isNaN(targetH) || isNaN(targetM)) return { diffMin: 0, label: "--:--" };

    const target = new Date(nowTime);
    target.setHours(targetH, targetM, 0, 0);
    // Se l'orario target è dopo mezzanotte (es. 00:30) e ora sono le 22:30, aggiunge 1 giorno
    if (target.getTime() - nowTime.getTime() < -6 * 3600 * 1000) {
      target.setDate(target.getDate() + 1);
    }

    const diffMs = target.getTime() - nowTime.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    const diffSec = Math.floor((Math.abs(diffMs) % 60000) / 1000);

    if (diffMs <= 0) {
      return { diffMin: -1, label: t.curfewOver };
    }
    const hrs = Math.floor(diffMin / 60);
    const mins = diffMin % 60;
    const label =
      hrs > 0
        ? `${hrs}h ${String(mins).padStart(2, "0")}m ${String(diffSec).padStart(2, "0")}s`
        : `${mins}m ${String(diffSec).padStart(2, "0")}s`;
    return { diffMin, label };
  };

  const countdown = getCurfewCountdown();

  return (
    <div className="space-y-4 pb-24">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Sezione Metronomo */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-black uppercase tracking-wider text-emerald-400">
              <Volume2 className="h-4 w-4" />
              <span>{t.metronomeTitle}</span>
            </h3>

            <select
              value={soundType}
              onChange={(e) => setSoundType(e.target.value as ClickSoundType)}
              className="rounded-xl bg-zinc-950 border border-zinc-700 px-2.5 py-1.5 text-xs font-bold text-zinc-200"
            >
              <option value="woodblock">{t.soundWood}</option>
              <option value="beep">{t.soundBeep}</option>
              <option value="hihat">{t.soundHihat}</option>
            </select>
          </div>

          <div className="flex flex-col items-center justify-center rounded-2xl bg-zinc-950 border border-zinc-800 py-5 space-y-3">
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-5xl sm:text-6xl font-black text-white">
                {bpm}
              </span>
              <span className="text-xs font-black uppercase text-emerald-400">
                BPM
              </span>
            </div>

            <div className="flex items-center gap-2">
              {Array.from({ length: beatsPerMeasure }).map((_, i) => {
                const active = isPlaying && currentBeat === i + 1;
                return (
                  <span
                    key={i}
                    className={`h-4 w-4 rounded-full transition-transform ${
                      active
                        ? i === 0
                          ? "bg-emerald-400 scale-125"
                          : "bg-sky-400 scale-110"
                        : "bg-zinc-800"
                    }`}
                  />
                );
              })}
            </div>

            <input
              type="range"
              min={30}
              max={280}
              value={bpm}
              onChange={(e) => setBpm(Number(e.target.value))}
              className="w-4/5 accent-emerald-400"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <select
              value={beatsPerMeasure}
              onChange={(e) => setBeatsPerMeasure(Number(e.target.value))}
              className="rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2.5 font-mono text-xs font-bold text-white text-center"
            >
              <option value={2}>2/4</option>
              <option value={3}>3/4</option>
              <option value={4}>4/4</option>
              <option value={5}>5/4</option>
              <option value={6}>6/8</option>
              <option value={7}>7/8</option>
            </select>

            <button
              type="button"
              onClick={handleTap}
              className="rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 py-2.5 text-xs font-black text-amber-300 active:scale-95 transition"
            >
              {t.tapBtn}
            </button>

            <button
              type="button"
              onClick={() => setIsPlaying(!isPlaying)}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-black shadow transition ${
                isPlaying
                  ? "bg-red-500 text-white"
                  : "bg-emerald-400 text-zinc-950"
              }`}
            >
              {isPlaying ? (
                <>
                  <Square className="h-3.5 w-3.5 fill-current" />
                  <span>{t.stopBtn}</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>{t.startBtn}</span>
                </>
              )}
            </button>
          </div>
        </div>
        {/* Sezione Accordatore Cromatico */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-black uppercase tracking-wider text-emerald-400">
              <Activity className="h-4 w-4" />
              <span>{t.tunerTitle}</span>
            </h3>

            <button
              type="button"
              onClick={tunerActive ? stopTuner : startTuner}
              className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-black transition ${
                tunerActive
                  ? "bg-red-500 text-white"
                  : "bg-emerald-400 text-zinc-950"
              }`}
            >
              {tunerActive ? (
                <>
                  <MicOff className="h-3.5 w-3.5" />
                  <span>{t.tunerStop}</span>
                </>
              ) : (
                <>
                  <Mic className="h-3.5 w-3.5" />
                  <span>{t.tunerStart}</span>
                </>
              )}
            </button>
          </div>

          <div className="flex flex-col items-center justify-center rounded-2xl bg-zinc-950 border border-zinc-800 py-5 space-y-3">
            <div className="flex items-baseline gap-1">
              <span
                className={`font-mono text-5xl sm:text-6xl font-black ${
                  detectedNote === "--"
                    ? "text-zinc-600"
                    : Math.abs(centsOff) <= 5
                    ? "text-emerald-400"
                    : "text-amber-300"
                }`}
              >
                {detectedNote}
              </span>
              <span className="font-mono text-xl font-bold text-zinc-400">
                {detectedOctave}
              </span>
            </div>

            <div className="w-4/5 space-y-1.5">
              <div className="relative h-2.5 w-full rounded-full bg-zinc-800 overflow-hidden">
                <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-emerald-400 -translate-x-1/2" />
                {detectedNote !== "--" && (
                  <div
                    style={{
                      left: `${Math.min(95, Math.max(5, 50 + centsOff))}%`,
                    }}
                    className={`absolute top-0 bottom-0 w-3 -translate-x-1/2 rounded-full transition-all ${
                      Math.abs(centsOff) <= 5 ? "bg-emerald-400" : "bg-amber-300"
                    }`}
                  />
                )}
              </div>

              <div className="flex justify-between text-[11px] font-mono text-zinc-400">
                <span>-50c</span>
                <span className="font-bold text-zinc-200">
                  {detectedNote === "--"
                    ? t.tunerWaiting
                    : Math.abs(centsOff) <= 5
                    ? `${t.tunerInTune} (${detectedHz} Hz)`
                    : centsOff < 0
                    ? `${t.tunerFlat} (${centsOff}c • ${detectedHz} Hz)`
                    : `${t.tunerSharp} (+${centsOff}c • ${detectedHz} Hz)`}
                </span>
                <span>+50c</span>
              </div>
            </div>

            {micError && (
              <p className="text-xs text-red-400 font-semibold px-4 text-center">
                {micError}
              </p>
            )}
          </div>
        </div>
      </div>
      {/* Seconda riga Utility: Orologio Palco / Coprifuoco + Fonometro dB */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Orologio Palco & Timer Coprifuoco */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-black uppercase tracking-wider text-emerald-400">
              <Clock className="h-4 w-4" />
              <span>{t.showClockTitle}</span>
            </h3>

            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-bold text-zinc-400">
                {t.curfewLabel}
              </span>
              <input
                type="time"
                value={curfewTime}
                onChange={(e) => setCurfewTime(e.target.value)}
                className="rounded-xl bg-zinc-950 border border-zinc-700 px-2.5 py-1 font-mono text-xs font-bold text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-2xl bg-zinc-950 border border-zinc-800 p-4 items-center">
            <div>
              <p className="text-[10px] font-bold uppercase text-zinc-500">
                LIVE TIME
              </p>
              <p className="font-mono text-2xl sm:text-3xl font-black text-white">
                {nowTime.toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                  second: "2-digit",
                })}
              </p>
            </div>

            <div className="text-right">
              <p className="text-[10px] font-bold uppercase text-zinc-500">
                {t.remainingLabel}
              </p>
              <p
                className={`font-mono text-xl sm:text-2xl font-black ${
                  countdown.diffMin < 0
                    ? "text-red-400"
                    : countdown.diffMin <= 10
                    ? "text-amber-300"
                    : "text-emerald-400"
                }`}
              >
                {countdown.label}
              </p>
            </div>
          </div>
        </div>

        {/* Fonometro dB Sala / Palco */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-black uppercase tracking-wider text-emerald-400">
              <Gauge className="h-4 w-4" />
              <span>{t.dbTitle}</span>
            </h3>

            <div className="flex items-center gap-1.5">
              {peakDb > 0 && (
                <button
                  type="button"
                  onClick={() => setPeakDb(0)}
                  className="flex items-center gap-1 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 px-2.5 py-1.5 text-[11px] font-bold text-zinc-300"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>{t.dbResetPeak}</span>
                </button>
              )}

              <button
                type="button"
                onClick={dbActive ? stopDbMeter : startDbMeter}
                className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-black transition ${
                  dbActive
                    ? "bg-red-500 text-white"
                    : "bg-emerald-400 text-zinc-950"
                }`}
              >
                {dbActive ? (
                  <>
                    <MicOff className="h-3.5 w-3.5" />
                    <span>{t.dbStop}</span>
                  </>
                ) : (
                  <>
                    <Mic className="h-3.5 w-3.5" />
                    <span>{t.dbStart}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-zinc-950 border border-zinc-800 p-4 space-y-2.5">
            <div className="flex items-baseline justify-between">
              <div className="flex items-baseline gap-1.5">
                <span
                  className={`font-mono text-3xl sm:text-4xl font-black ${
                    currentDb >= 98
                      ? "text-red-400"
                      : currentDb >= 85
                      ? "text-amber-300"
                      : "text-emerald-400"
                  }`}
                >
                  {dbActive ? currentDb : "--"}
                </span>
                <span className="text-xs font-black text-zinc-400">dB</span>
              </div>

              <span className="font-mono text-xs font-bold text-zinc-400">
                {t.dbPeak}:{" "}
                <strong className="text-amber-300">
                  {peakDb > 0 ? `${peakDb} dB` : "--"}
                </strong>
              </span>
            </div>

            <div className="h-2.5 w-full rounded-full bg-zinc-800 overflow-hidden">
              <div
                style={{
                  width: `${dbActive ? Math.min(100, Math.max(5, ((currentDb - 30) / 95) * 100)) : 0}%`,
                }}
                className={`h-full transition-all duration-100 ${
                  currentDb >= 98
                    ? "bg-red-500"
                    : currentDb >= 85
                    ? "bg-amber-300"
                    : "bg-emerald-400"
                }`}
              />
            </div>

            <p className="text-[11px] text-zinc-500">{t.dbNote}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
