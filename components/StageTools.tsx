"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Play, Square, Mic, MicOff, Volume2, Eye, Plus, Minus } from "lucide-react";
import {
  playClickSound,
  ClickSoundType,
  autoCorrelate,
  frequencyToNoteData,
} from "@/lib/audioEngine";

interface StageToolsProps {
  initialBpm?: number;
  initialBeats?: number;
  songTitle?: string;
}

export default function StageTools({
  initialBpm = 120,
  initialBeats = 4,
  songTitle,
}: StageToolsProps) {
  // STATO METRONOMO
  const [bpm, setBpm] = useState<number>(initialBpm);
  const [beatsPerMeasure, setBeatsPerMeasure] = useState<number>(initialBeats);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentBeat, setCurrentBeat] = useState<number>(0);
  const [soundType, setSoundType] = useState<ClickSoundType>("woodblock");
  const [visualFlash, setVisualFlash] = useState<boolean>(true);
  const [muteAudio, setMuteAudio] = useState<boolean>(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const nextNoteTimeRef = useRef<number>(0);
  const currentBeatRef = useRef<number>(0);
  const timerIDRef = useRef<number | null>(null);
  const tapTimesRef = useRef<number[]>([]);

  useEffect(() => {
    setBpm(initialBpm);
    setBeatsPerMeasure(initialBeats);
  }, [initialBpm, initialBeats]);

  const scheduler = useCallback(() => {
    const ctx = audioCtxRef.current;
    if (!ctx) return;

    while (nextNoteTimeRef.current < ctx.currentTime + 0.1) {
      const beatNumber = currentBeatRef.current;
      const isAccent = beatNumber === 0;

      if (!muteAudio) {
        playClickSound(ctx, nextNoteTimeRef.current, isAccent, soundType);
      }

      const delayMs = Math.max(0, (nextNoteTimeRef.current - ctx.currentTime) * 1000);
      setTimeout(() => {
        setCurrentBeat(beatNumber + 1);
      }, delayMs);

      const secondsPerBeat = 60.0 / bpm;
      nextNoteTimeRef.current += secondsPerBeat;
      currentBeatRef.current = (beatNumber + 1) % beatsPerMeasure;
    }

    timerIDRef.current = window.setTimeout(scheduler, 25);
  }, [bpm, beatsPerMeasure, soundType, muteAudio]);

  useEffect(() => {
    if (isPlaying) {
      if (!audioCtxRef.current) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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

  const handleTapTempo = () => {
    const now = performance.now();
    const taps = tapTimesRef.current;
    if (taps.length > 0 && now - taps[taps.length - 1] > 2000) {
      tapTimesRef.current = [now];
      return;
    }
    taps.push(now);
    if (taps.length > 4) taps.shift();

    if (taps.length >= 2) {
      let sum = 0;
      for (let i = 1; i < taps.length; i++) {
        sum += taps[i] - taps[i - 1];
      }
      const avgMs = sum / (taps.length - 1);
      const calculatedBpm = Math.round(60000 / avgMs);
      if (calculatedBpm >= 30 && calculatedBpm <= 300) {
        setBpm(calculatedBpm);
      }
    }
  };
  // STATO ACCORDATORE CROMATICO
  const [tunerActive, setTunerActive] = useState<boolean>(false);
  const [tunerError, setTunerError] = useState<string | null>(null);
  const [noteData, setNoteData] = useState<{
    noteName: string;
    octave: number;
    cents: number;
    frequency: number;
  } | null>(null);

  const micStreamRef = useRef<MediaStream | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafTunerRef = useRef<number | null>(null);

  const stopTuner = useCallback(() => {
    if (rafTunerRef.current) cancelAnimationFrame(rafTunerRef.current);
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    setTunerActive(false);
    setNoteData(null);
  }, []);

  const startTuner = async () => {
    setTunerError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          autoGainControl: false,
          noiseSuppression: false,
        },
      });
      micStreamRef.current = stream;

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") await ctx.resume();

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      source.connect(analyser);
      analyserRef.current = analyser;

      setTunerActive(true);
      const buffer = new Float32Array(analyser.fftSize);

      const updatePitch = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getFloatTimeDomainData(buffer);
        const freq = autoCorrelate(buffer, ctx.sampleRate);
        if (freq !== -1 && freq > 25 && freq < 2000) {
          setNoteData(frequencyToNoteData(freq));
        }
        rafTunerRef.current = requestAnimationFrame(updatePitch);
      };
      updatePitch();
    } catch {
      setTunerError("Permesso microfono negato o non disponibile sul browser.");
      setTunerActive(false);
    }
  };

  useEffect(() => {
    return () => {
      stopTuner();
      setIsPlaying(false);
    };
  }, [stopTuner]);

  const soundOptions: { id: ClickSoundType; label: string }[] = [
    { id: "woodblock", label: "Legnetto" },
    { id: "beep", label: "Beep" },
    { id: "cowbell", label: "Cowbell" },
    { id: "hihat", label: "Hi-Hat" },
  ];

  const isInTune = noteData && Math.abs(noteData.cents) <= 5;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* PANNELLO 1: METRONOMO / CLICK PRO */}
      <div
        className={`rounded-2xl border p-6 transition-colors duration-75 ${
          isPlaying && visualFlash && currentBeat === 1
            ? "border-amber-400 bg-amber-500/15"
            : isPlaying && visualFlash && currentBeat > 1
            ? "border-zinc-700 bg-zinc-800/70"
            : "border-zinc-800 bg-zinc-900/60"
        }`}
      >
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-white">Click & Metronomo Pro</h2>
            <p className="text-xs text-zinc-400">
              {songTitle ? `Brano attivo: ${songTitle}` : "Precisione Web Audio API"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setVisualFlash(!visualFlash)}
              title="Attiva/Disattiva Flash Visivo"
              className={`p-2 rounded-lg border text-xs font-medium ${
                visualFlash
                  ? "border-amber-500/40 bg-amber-500/10 text-amber-400"
                  : "border-zinc-700 bg-zinc-800 text-zinc-400"
              }`}
            >
              <Eye className="h-4 w-4" />
            </button>
            <button
              onClick={() => setMuteAudio(!muteAudio)}
              title="Muta Audio (Solo Visivo)"
              className={`p-2 rounded-lg border text-xs font-medium ${
                !muteAudio
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
                  : "border-red-500/40 bg-red-500/10 text-red-400"
              }`}
            >
              <Volume2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* INDICATORI BATTITO */}
        <div className="flex items-center justify-center gap-3 my-6">
          {Array.from({ length: beatsPerMeasure }).map((_, idx) => {
            const beatNum = idx + 1;
            const active = isPlaying && currentBeat === beatNum;
            const isFirst = beatNum === 1;
            return (
              <div
                key={beatNum}
                className={`flex h-12 w-12 items-center justify-center rounded-full font-bold text-lg transition-transform ${
                  active
                    ? isFirst
                      ? "bg-amber-500 text-zinc-950 scale-110 shadow-lg shadow-amber-500/40"
                      : "bg-emerald-400 text-zinc-950 scale-105"
                    : "bg-zinc-800 text-zinc-500 border border-zinc-700"
                }`}
              >
                {beatNum}
              </div>
            );
          })}
        </div>

        {/* DISPLAY BPM E SLIDER */}
        <div className="text-center mb-6">
          <div className="flex items-center justify-center gap-4">
            <button
              onClick={() => setBpm((b) => Math.max(30, b - 1))}
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white"
            >
              <Minus className="h-5 w-5" />
            </button>
            <div>
              <span className="text-5xl font-black tracking-tight text-white tabular-nums">
                {bpm}
              </span>
              <span className="block text-xs uppercase tracking-widest text-zinc-400 mt-1">
                BPM
              </span>
            </div>
            <button
              onClick={() => setBpm((b) => Math.min(300, b + 1))}
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white"
            >
              <Plus className="h-5 w-5" />
            </button>
          </div>
          <input
            type="range"
            min={40}
            max={240}
            value={bpm}
            onChange={(e) => setBpm(Number(e.target.value))}
            className="w-full mt-4 accent-amber-500 cursor-pointer"
          />
        </div>
        {/* SELETTORE SUONI BATTERISTA */}
        <div className="mb-4">
          <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
            Suono Click
          </label>
          <div className="grid grid-cols-4 gap-2">
            {soundOptions.map((opt) => (
              <button
                key={opt.id}
                onClick={() => setSoundType(opt.id)}
                className={`py-2 px-2 rounded-xl text-xs font-semibold border transition-all ${
                  soundType === opt.id
                    ? "bg-amber-500 text-zinc-950 border-amber-500"
                    : "bg-zinc-800/80 text-zinc-300 border-zinc-700 hover:bg-zinc-800"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* SELETTORE MISURA */}
        <div className="mb-6">
          <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
            Suddivisione Battuta
          </label>
          <div className="grid grid-cols-5 gap-2">
            {[3, 4, 5, 6, 7].map((b) => (
              <button
                key={b}
                onClick={() => setBeatsPerMeasure(b)}
                className={`py-2 rounded-xl text-xs font-bold border ${
                  beatsPerMeasure === b
                    ? "bg-zinc-100 text-zinc-950 border-white"
                    : "bg-zinc-800/80 text-zinc-300 border-zinc-700"
                }`}
              >
                {b}/4
              </button>
            ))}
          </div>
        </div>

        {/* PULSANTI PLAY E TAP TEMPO */}
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className={`flex items-center justify-center gap-2 py-4 rounded-xl font-bold text-base transition-all ${
              isPlaying
                ? "bg-red-500 hover:bg-red-600 text-white"
                : "bg-emerald-500 hover:bg-emerald-600 text-zinc-950"
            }`}
          >
            {isPlaying ? (
              <>
                <Square className="h-5 w-5 fill-current" /> STOP
              </>
            ) : (
              <>
                <Play className="h-5 w-5 fill-current" /> AVVIA CLICK
              </>
            )}
          </button>

          <button
            onClick={handleTapTempo}
            className="py-4 rounded-xl font-bold text-base bg-zinc-800 hover:bg-zinc-700 active:bg-amber-500 active:text-zinc-950 text-white border border-zinc-700 transition-colors"
          >
            TAP TEMPO
          </button>
        </div>
      </div>

      {/* PANNELLO 2: ACCORDATORE CROMATICO */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold text-white">Accordatore Cromatico</h2>
              <p className="text-xs text-zinc-400">Calibrazione standard A4 = 440 Hz</p>
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                tunerActive
                  ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                  : "bg-zinc-800 text-zinc-400"
              }`}
            >
              {tunerActive ? "Mic Attivo" : "In Standby"}
            </span>
          </div>

          {tunerError && (
            <div className="mb-4 rounded-xl bg-red-500/10 border border-red-500/30 p-3 text-xs text-red-400">
              {tunerError}
            </div>
          )}

          {/* DISPLAY NOTA */}
          <div className="my-8 text-center">
            <div className="inline-flex items-baseline justify-center">
              <span
                className={`text-7xl font-black tracking-tighter ${
                  !noteData
                    ? "text-zinc-700"
                    : isInTune
                    ? "text-emerald-400"
                    : "text-amber-400"
                }`}
              >
                {noteData ? noteData.noteName : "--"}
              </span>
              {noteData && (
                <span className="text-2xl font-bold text-zinc-400 ml-1">
                  {noteData.octave}
                </span>
              )}
            </div>
            <p className="text-xs text-zinc-400 mt-2 h-4">
              {noteData
                ? `${noteData.frequency} Hz (${noteData.cents > 0 ? `+${noteData.cents}` : noteData.cents} cents)`
                : "Suona una nota per accordare"}
            </p>
          </div>

          {/* BARRA INDICATORE CENTS (-50 a +50) */}
          <div className="mb-8">
            <div className="relative h-4 rounded-full bg-zinc-800 border border-zinc-700 overflow-hidden">
              <div className="absolute inset-y-0 left-1/2 w-6 -translate-x-1/2 bg-emerald-500/20 border-x border-emerald-500/40" />
              {noteData && (
                <div
                  className={`absolute top-0 bottom-0 w-2.5 rounded-full transition-all duration-75 ${
                    isInTune
                      ? "bg-emerald-400 shadow-[0_0_10px_#34d399]"
                      : "bg-amber-500"
                  }`}
                  style={{
                    left: `${Math.min(100, Math.max(0, 50 + noteData.cents))}%`,
                    transform: "translateX(-50%)",
                  }}
                />
              )}
            </div>
            <div className="flex justify-between text-[11px] text-zinc-500 mt-1.5 font-medium">
              <span>-50 (Calante)</span>
              <span>0</span>
              <span>+50 (Crescente)</span>
            </div>
          </div>
        </div>

        <button
          onClick={tunerActive ? stopTuner : startTuner}
          className={`w-full flex items-center justify-center gap-2 py-4 rounded-xl font-bold text-base transition-all ${
            tunerActive
              ? "bg-zinc-800 hover:bg-zinc-700 text-red-400 border border-red-500/30"
              : "bg-amber-500 hover:bg-amber-600 text-zinc-950"
          }`}
        >
          {tunerActive ? (
            <>
              <MicOff className="h-5 w-5" /> SPEGNI ACCORDATORE
            </>
          ) : (
            <>
              <Mic className="h-5 w-5" /> ATTIVA ACCORDATORE
            </>
          )}
        </button>
      </div>
    </div>
  );
}
