"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Play,
  Square,
  Mic,
  MicOff,
  Timer,
  Sliders,
  Plus,
  Minus,
} from "lucide-react";
import { playClickSound, ClickSoundType } from "@/lib/audioEngine";

const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

function autoCorrelate(buffer: Float32Array, sampleRate: number): number {
  let size = buffer.length;
  let rms = 0;
  for (let i = 0; i < size; i++) {
    const val = buffer[i];
    rms += val * val;
  }
  rms = Math.sqrt(rms / size);
  if (rms < 0.015) return -1;

  let r1 = 0;
  let r2 = size - 1;
  const thres = 0.2;
  for (let i = 0; i < size / 2; i++) {
    if (Math.abs(buffer[i]) < thres) {
      r1 = i;
      break;
    }
  }
  for (let i = 1; i < size / 2; i++) {
    if (Math.abs(buffer[size - i]) < thres) {
      r2 = size - i;
      break;
    }
  }

  const trimmed = buffer.slice(r1, r2);
  size = trimmed.length;
  const c = new Array(size).fill(0);
  for (let i = 0; i < size; i++) {
    for (let j = 0; j < size - i; j++) {
      c[i] = c[i] + trimmed[j] * trimmed[j + i];
    }
  }

  let d = 0;
  while (c[d] > c[d + 1]) d++;
  let maxval = -1;
  let maxpos = -1;
  for (let i = d; i < size; i++) {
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

export default function StageTools() {
  const [subTab, setSubTab] = useState<"metronome" | "tuner">("metronome");

  // Stati Metronomo
  const [bpm, setBpm] = useState<number>(120);
  const [beatsPerMeasure, setBeatsPerMeasure] = useState<number>(4);
  const [soundType, setSoundType] = useState<ClickSoundType>("woodblock");
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentBeat, setCurrentBeat] = useState<number>(0);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const nextNoteTimeRef = useRef<number>(0);
  const currentBeatRef = useRef<number>(0);
  const timerIDRef = useRef<number | null>(null);
  const tapTimesRef = useRef<number[]>([]);

  // Stati Accordatore
  const [isTuning, setIsTuning] = useState<boolean>(false);
  const [detectedNote, setDetectedNote] = useState<string>("--");
  const [detectedOctave, setDetectedOctave] = useState<string>("");
  const [detectedCents, setDetectedCents] = useState<number>(0);
  const [detectedFreq, setDetectedFreq] = useState<number>(0);
  const [tunerError, setTunerError] = useState<string>("");

  const tunerCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const scheduler = useCallback(() => {
    const ctx = audioCtxRef.current;
    if (!ctx) return;
    while (nextNoteTimeRef.current < ctx.currentTime + 0.1) {
      const beatNumber = currentBeatRef.current;
      playClickSound(ctx, nextNoteTimeRef.current, beatNumber === 0, soundType);
      const delayMs = Math.max(0, (nextNoteTimeRef.current - ctx.currentTime) * 1000);
      setTimeout(() => setCurrentBeat(beatNumber + 1), delayMs);
      nextNoteTimeRef.current += 60.0 / bpm;
      currentBeatRef.current = (beatNumber + 1) % beatsPerMeasure;
    }
    timerIDRef.current = window.setTimeout(scheduler, 25);
  }, [bpm, beatsPerMeasure, soundType]);

  useEffect(() => {
    if (isPlaying) {
      if (!audioCtxRef.current) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current.state === "suspended") audioCtxRef.current.resume();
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
  const handleTapTempo = () => {
    const now = performance.now();
    const taps = tapTimesRef.current;
    if (taps.length > 0 && now - taps[taps.length - 1] > 2000) {
      tapTimesRef.current = [now];
      return;
    }
    taps.push(now);
    if (taps.length > 5) taps.shift();
    if (taps.length >= 2) {
      let sum = 0;
      for (let i = 1; i < taps.length; i++) sum += taps[i] - taps[i - 1];
      const avgMs = sum / (taps.length - 1);
      const calculated = Math.round(60000 / avgMs);
      setBpm(Math.min(260, Math.max(30, calculated)));
    }
  };

  const stopTuner = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (tunerCtxRef.current) {
      tunerCtxRef.current.close();
      tunerCtxRef.current = null;
    }
    setIsTuning(false);
    setDetectedNote("--");
    setDetectedOctave("");
    setDetectedCents(0);
    setDetectedFreq(0);
  }, []);

  const startTuner = async () => {
    setTunerError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      tunerCtxRef.current = ctx;

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      source.connect(analyser);

      setIsTuning(true);
      const buffer = new Float32Array(analyser.fftSize);

      const updatePitch = () => {
        analyser.getFloatTimeDomainData(buffer);
        const freq = autoCorrelate(buffer, ctx.sampleRate);
        if (freq > 40 && freq < 1400) {
          const noteNum = 12 * (Math.log(freq / 440) / Math.log(2));
          const midi = Math.round(noteNum) + 69;
          const noteName = NOTE_NAMES[midi % 12];
          const octave = Math.floor(midi / 12) - 1;
          const cents = Math.floor((noteNum - Math.round(noteNum)) * 100);

          setDetectedNote(noteName);
          setDetectedOctave(String(octave));
          setDetectedCents(cents);
          setDetectedFreq(Math.round(freq * 10) / 10);
        }
        rafRef.current = requestAnimationFrame(updatePitch);
      };

      updatePitch();
    } catch {
      setTunerError(
        "Impossibile accedere al microfono. Controlla i permessi del browser."
      );
      stopTuner();
    }
  };

  useEffect(() => {
    return () => {
      stopTuner();
    };
  }, [stopTuner]);

  const isInTune = isTuning && detectedNote !== "--" && Math.abs(detectedCents) <= 5;

  return (
    <div className="space-y-6 pb-20">
      {/* Intestazione Utility + Selettore Schede */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
        <div>
          <h2 className="text-xl font-black tracking-tight text-white">
            Utility <span className="text-emerald-400">Palco</span>
          </h2>
          <p className="text-xs text-zinc-400">
            Strumenti essenziali di precisione pronti al volo
          </p>
        </div>

        <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-zinc-950 p-1.5 border border-zinc-800">
          <button
            onClick={() => setSubTab("metronome")}
            className={`flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-black transition ${
              subTab === "metronome"
                ? "bg-emerald-400 text-zinc-950 shadow"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            <Timer className="h-4 w-4" />
            <span>Metronomo</span>
          </button>

          <button
            onClick={() => setSubTab("tuner")}
            className={`flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-black transition ${
              subTab === "tuner"
                ? "bg-emerald-400 text-zinc-950 shadow"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            <Sliders className="h-4 w-4" />
            <span>Accordatore</span>
          </button>
        </div>
      </div>
      {subTab === "metronome" ? (
        <div className="rounded-3xl border border-zinc-800 bg-zinc-900/60 p-6 md:p-8 space-y-8 max-w-2xl mx-auto">
          {/* Indicatori Beat */}
          <div className="flex items-center justify-center gap-3">
            {Array.from({ length: beatsPerMeasure }).map((_, idx) => {
              const beatNum = idx + 1;
              const isActive = isPlaying && currentBeat === beatNum;
              const isFirst = beatNum === 1;
              return (
                <div
                  key={beatNum}
                  className={`h-5 w-5 sm:h-6 sm:w-6 rounded-full transition-all duration-75 ${
                    isActive
                      ? isFirst
                        ? "bg-emerald-400 scale-125 shadow-lg shadow-emerald-400/50"
                        : "bg-emerald-200 scale-110"
                      : "bg-zinc-800 border border-zinc-700"
                  }`}
                />
              );
            })}
          </div>

          {/* Display BPM Centrale */}
          <div className="text-center space-y-2">
            <div className="flex items-center justify-center gap-4">
              <button
                onClick={() => setBpm((b) => Math.max(30, b - 1))}
                className="flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-white"
              >
                <Minus className="h-5 w-5" />
              </button>

              <div className="min-w-[140px]">
                <span className="font-mono text-6xl sm:text-7xl font-black tracking-tight text-white">
                  {bpm}
                </span>
                <p className="text-xs font-bold uppercase tracking-widest text-emerald-400 mt-1">
                  BPM
                </p>
              </div>

              <button
                onClick={() => setBpm((b) => Math.min(260, b + 1))}
                className="flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-white"
              >
                <Plus className="h-5 w-5" />
              </button>
            </div>

            <input
              type="range"
              min={30}
              max={260}
              value={bpm}
              onChange={(e) => setBpm(Number(e.target.value))}
              className="w-full max-w-md accent-emerald-400 cursor-pointer mt-4"
            />
          </div>

          {/* Controlli Play & Tap Tempo */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className={`flex items-center justify-center gap-2 rounded-2xl py-4 text-base font-black transition shadow-lg ${
                isPlaying
                  ? "bg-red-500 hover:bg-red-400 text-white"
                  : "bg-emerald-400 hover:bg-emerald-300 text-zinc-950 shadow-emerald-400/20"
              }`}
            >
              {isPlaying ? (
                <>
                  <Square className="h-5 w-5 fill-current" /> STOP CLICK
                </>
              ) : (
                <>
                  <Play className="h-5 w-5 fill-current" /> AVVIA CLICK
                </>
              )}
            </button>

            <button
              onClick={handleTapTempo}
              className="flex items-center justify-center gap-2 rounded-2xl border border-emerald-400/30 bg-emerald-400/10 hover:bg-emerald-400/20 py-4 text-base font-black text-emerald-300 transition active:scale-95"
            >
              TAP TEMPO
            </button>
          </div>

          {/* Divisione & Suono */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-zinc-800">
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase text-zinc-400">
                Battiti per misura
              </label>
              <div className="grid grid-cols-5 gap-1.5">
                {[2, 3, 4, 5, 6].map((num) => (
                  <button
                    key={num}
                    onClick={() => setBeatsPerMeasure(num)}
                    className={`rounded-xl py-2 font-mono text-xs font-black transition ${
                      beatsPerMeasure === num
                        ? "bg-emerald-400 text-zinc-950"
                        : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
                    }`}
                  >
                    {num}/4
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase text-zinc-400">
                Suono Click
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(["woodblock", "beep", "hihat"] as ClickSoundType[]).map((st) => (
                  <button
                    key={st}
                    onClick={() => setSoundType(st)}
                    className={`rounded-xl py-2 text-xs font-bold capitalize transition ${
                      soundType === st
                        ? "bg-emerald-400 text-zinc-950"
                        : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-3xl border border-zinc-800 bg-zinc-900/60 p-6 md:p-8 space-y-6 max-w-2xl mx-auto text-center">
          {/* Display Nota Accordatore */}
          <div
            className={`mx-auto flex h-44 w-44 flex-col items-center justify-center rounded-full border-4 transition-all ${
              isInTune
                ? "border-emerald-400 bg-emerald-400/15 shadow-2xl shadow-emerald-400/20"
                : isTuning
                ? "border-zinc-700 bg-zinc-950"
                : "border-zinc-800 bg-zinc-950/60"
            }`}
          >
            <div className="flex items-baseline">
              <span
                className={`font-mono text-6xl font-black ${
                  isInTune ? "text-emerald-400" : "text-white"
                }`}
              >
                {detectedNote}
              </span>
              {detectedOctave && (
                <span className="font-mono text-2xl font-bold text-zinc-400 ml-1">
                  {detectedOctave}
                </span>
              )}
            </div>
            <span className="font-mono text-xs text-zinc-400 mt-1">
              {detectedFreq > 0 ? `${detectedFreq} Hz` : "In ascolto..."}
            </span>
          </div>

          {/* Barra Centesimi */}
          <div className="max-w-md mx-auto space-y-2">
            <div className="flex justify-between text-[11px] font-mono text-zinc-400">
              <span>-50 cent (Calante)</span>
              <span className={isInTune ? "text-emerald-400 font-bold" : ""}>
                {isTuning && detectedNote !== "--"
                  ? isInTune
                    ? "ACCORDATO"
                    : `${detectedCents > 0 ? "+" : ""}${detectedCents} cent`
                  : "440 Hz"}
              </span>
              <span>+50 cent (Crescente)</span>
            </div>
            <div className="relative h-3 rounded-full bg-zinc-950 border border-zinc-800 overflow-hidden">
              <div className="absolute inset-y-0 left-1/2 w-0.5 bg-emerald-400/60 -translate-x-1/2" />
              {isTuning && detectedNote !== "--" && (
                <div
                  style={{
                    left: `${Math.min(96, Math.max(4, 50 + detectedCents))}%`,
                  }}
                  className={`absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-75 ${
                    isInTune ? "bg-emerald-400 scale-125" : "bg-amber-300"
                  }`}
                />
              )}
            </div>
          </div>

          {tunerError && (
            <p className="rounded-xl bg-red-500/10 border border-red-500/30 p-3 text-xs text-red-300">
              {tunerError}
            </p>
          )}

          <button
            onClick={() => (isTuning ? stopTuner() : startTuner())}
            className={`inline-flex items-center justify-center gap-2 rounded-2xl px-8 py-4 text-sm font-black transition shadow-lg ${
              isTuning
                ? "bg-red-500 hover:bg-red-400 text-white"
                : "bg-emerald-400 hover:bg-emerald-300 text-zinc-950 shadow-emerald-400/20"
            }`}
          >
            {isTuning ? (
              <>
                <MicOff className="h-5 w-5" /> SPEGNI ACCORDATORE
              </>
            ) : (
              <>
                <Mic className="h-5 w-5" /> ATTIVA MICROFONO
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
