"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Play,
  Square,
  Minus,
  Plus,
  Mic,
  MicOff,
  Timer,
  Sliders,
} from "lucide-react";
import { playClickSound, ClickSoundType } from "@/lib/audioEngine";

const NOTE_STRINGS = [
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
    intro: "Metronomo ad alta precisione con Tap Tempo e accordatore cromatico per il palco.",
    tabMetronome: "Metronomo",
    tabTuner: "Accordatore",
    stopClick: "FERMA",
    startClick: "AVVIA CLICK",
    tapTempo: "TAP TEMPO",
    beatsLabel: "Battiti per Misura",
    soundLabel: "Suono Click",
    sndWood: "Legno",
    sndBeep: "Beep",
    sndHihat: "Hi-Hat",
    micError:
      "Permesso microfono negato. Abilita il microfono nel browser per accordare.",
    flat: "-50 (Calante)",
    sharp: "+50 (Crescente)",
    inTune: "ACCORDATO",
    listening: "IN ASCOLTO",
    stopTuner: "Ferma Accordatore",
    startTuner: "Attiva Microfono",
  },
  en: {
    intro: "High-precision metronome with Tap Tempo and chromatic stage tuner.",
    tabMetronome: "Metronome",
    tabTuner: "Tuner",
    stopClick: "STOP",
    startClick: "START CLICK",
    tapTempo: "TAP TEMPO",
    beatsLabel: "Beats per Measure",
    soundLabel: "Click Sound",
    sndWood: "Wood",
    sndBeep: "Beep",
    sndHihat: "Hi-Hat",
    micError:
      "Microphone permission denied. Enable microphone access in your browser to tune.",
    flat: "-50 (Flat)",
    sharp: "+50 (Sharp)",
    inTune: "IN TUNE",
    listening: "LISTENING",
    stopTuner: "Stop Tuner",
    startTuner: "Enable Microphone",
  },
};

function autoCorrelate(buf: Float32Array, sampleRate: number): number {
  let size = buf.length;
  let rms = 0;
  for (let i = 0; i < size; i++) {
    const val = buf[i];
    rms += val * val;
  }
  rms = Math.sqrt(rms / size);
  if (rms < 0.012) return -1;

  let r1 = 0;
  let r2 = size - 1;
  const thres = 0.2;
  for (let i = 0; i < size / 2; i++) {
    if (Math.abs(buf[i]) < thres) {
      r1 = i;
      break;
    }
  }
  for (let i = 1; i < size / 2; i++) {
    if (Math.abs(buf[size - i]) < thres) {
      r2 = size - i;
      break;
    }
  }

  const trimmed = buf.slice(r1, r2);
  size = trimmed.length;

  const c = new Array<number>(size).fill(0);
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

export default function StageTools({ lang = "it" }: { lang?: "it" | "en" }) {
  const t = TEXTS[lang];
  const [activeTool, setActiveTool] = useState<"metronome" | "tuner">(
    "metronome"
  );

  // Stato Metronomo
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

  const handleTapTempo = () => {
    const now = performance.now();
    const taps = tapTimesRef.current;
    if (taps.length > 0 && now - taps[taps.length - 1] > 2000) {
      tapTimesRef.current = [];
    }
    tapTimesRef.current.push(now);
    if (tapTimesRef.current.length > 5) {
      tapTimesRef.current.shift();
    }
    if (tapTimesRef.current.length >= 2) {
      const intervals: number[] = [];
      for (let i = 1; i < tapTimesRef.current.length; i++) {
        intervals.push(tapTimesRef.current[i] - tapTimesRef.current[i - 1]);
      }
      const avgMs = intervals.reduce((a, b) => a + b, 0) / intervals.length;
      const calculatedBpm = Math.min(280, Math.max(30, Math.round(60000 / avgMs)));
      setBpm(calculatedBpm);
    }
  };
  // Stato Accordatore
  const [isTunerActive, setIsTunerActive] = useState(false);
  const [detectedNote, setDetectedNote] = useState<string>("--");
  const [detectedOctave, setDetectedOctave] = useState<number | null>(null);
  const [detectedFreq, setDetectedFreq] = useState<number>(0);
  const [centsOff, setCentsOff] = useState<number>(0);
  const [tunerError, setTunerError] = useState<string>("");

  const tunerCtxRef = useRef<AudioContext | null>(null);
  const tunerStreamRef = useRef<MediaStream | null>(null);
  const tunerRafRef = useRef<number | null>(null);

  const stopTuner = useCallback(() => {
    if (tunerRafRef.current) cancelAnimationFrame(tunerRafRef.current);
    if (tunerStreamRef.current) {
      tunerStreamRef.current.getTracks().forEach((track) => track.stop());
      tunerStreamRef.current = null;
    }
    if (tunerCtxRef.current) {
      tunerCtxRef.current.close();
      tunerCtxRef.current = null;
    }
    setIsTunerActive(false);
    setDetectedNote("--");
    setDetectedOctave(null);
    setDetectedFreq(0);
    setCentsOff(0);
  }, []);

  const startTuner = async () => {
    setTunerError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          autoGainControl: false,
          noiseSuppression: false,
        },
      });
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const ctx = new AudioCtx();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      source.connect(analyser);

      tunerCtxRef.current = ctx;
      tunerStreamRef.current = stream;
      setIsTunerActive(true);

      const buffer = new Float32Array(analyser.fftSize);
      const updatePitch = () => {
        analyser.getFloatTimeDomainData(buffer);
        const freq = autoCorrelate(buffer, ctx.sampleRate);
        if (freq !== -1 && freq > 40 && freq < 1500) {
          const noteNum = 12 * (Math.log(freq / 440) / Math.log(2)) + 69;
          const roundedNote = Math.round(noteNum);
          const cents = Math.floor((noteNum - roundedNote) * 100);
          const noteName = NOTE_STRINGS[roundedNote % 12];
          const octave = Math.floor(roundedNote / 12) - 1;

          setDetectedFreq(Math.round(freq * 10) / 10);
          setDetectedNote(noteName);
          setDetectedOctave(octave);
          setCentsOff(cents);
        }
        tunerRafRef.current = requestAnimationFrame(updatePitch);
      };
      updatePitch();
    } catch {
      setTunerError(t.micError);
    }
  };

  useEffect(() => {
    return () => stopTuner();
  }, [stopTuner]);

  return (
    <div className="space-y-2.5 pb-20">
      {/* Breve Descrizione Sezione */}
      <p className="text-xs text-zinc-400 px-1">{t.intro}</p>

      {/* Selettore Compatto Metronomo / Accordatore */}
      <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900/80 p-1">
        <button
          onClick={() => {
            stopTuner();
            setActiveTool("metronome");
          }}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-black transition ${
            activeTool === "metronome"
              ? "bg-emerald-400 text-zinc-950 shadow"
              : "text-zinc-400 hover:text-white"
          }`}
        >
          <Timer className="h-3.5 w-3.5" />
          <span>{t.tabMetronome}</span>
        </button>

        <button
          onClick={() => {
            setIsPlaying(false);
            setActiveTool("tuner");
          }}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-black transition ${
            activeTool === "tuner"
              ? "bg-emerald-400 text-zinc-950 shadow"
              : "text-zinc-400 hover:text-white"
          }`}
        >
          <Sliders className="h-3.5 w-3.5" />
          <span>{t.tabTuner}</span>
        </button>
      </div>
      {activeTool === "metronome" ? (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3.5 md:p-5 space-y-3.5">
          {/* LED Battiti */}
          <div className="flex items-center justify-center gap-2.5 pt-0.5">
            {Array.from({ length: beatsPerMeasure }).map((_, idx) => {
              const beatIdx = idx + 1;
              const isActive = isPlaying && currentBeat === beatIdx;
              const isFirst = beatIdx === 1;
              return (
                <div
                  key={idx}
                  className={`h-3.5 w-3.5 rounded-full transition-all duration-75 ${
                    isActive
                      ? isFirst
                        ? "bg-emerald-400 scale-125 shadow-lg shadow-emerald-400/50"
                        : "bg-sky-400 scale-110 shadow-md shadow-sky-400/50"
                      : "bg-zinc-800 border border-zinc-700"
                  }`}
                />
              );
            })}
          </div>

          {/* Display BPM + Slider */}
          <div className="flex items-center justify-center gap-5">
            <button
              onClick={() => setBpm((b) => Math.max(30, b - 1))}
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-white active:scale-95"
            >
              <Minus className="h-5 w-5" />
            </button>

            <div className="text-center min-w-[100px]">
              <div className="font-mono text-5xl font-black tracking-tight text-white leading-none">
                {bpm}
              </div>
              <div className="text-[11px] font-bold uppercase tracking-widest text-emerald-400 mt-1">
                BPM
              </div>
            </div>

            <button
              onClick={() => setBpm((b) => Math.min(280, b + 1))}
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-white active:scale-95"
            >
              <Plus className="h-5 w-5" />
            </button>
          </div>

          <input
            type="range"
            min={30}
            max={280}
            value={bpm}
            onChange={(e) => setBpm(Number(e.target.value))}
            className="w-full accent-emerald-400 cursor-pointer"
          />

          {/* Pulsanti Avvia & Tap affiancati */}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-3 text-xs sm:text-sm font-black shadow transition active:scale-95 ${
                isPlaying
                  ? "bg-red-500 hover:bg-red-400 text-white"
                  : "bg-emerald-400 hover:bg-emerald-300 text-zinc-950"
              }`}
            >
              {isPlaying ? (
                <>
                  <Square className="h-4 w-4 fill-current" /> {t.stopClick}
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 fill-current" /> {t.startClick}
                </>
              )}
            </button>

            <button
              onClick={handleTapTempo}
              className="rounded-xl border border-emerald-400/40 bg-emerald-400/10 hover:bg-emerald-400/20 py-3 text-xs sm:text-sm font-black text-emerald-300 active:scale-95 transition"
            >
              {t.tapTempo}
            </button>
          </div>

          {/* Battiti & Suono */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-zinc-800/80">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                {t.beatsLabel}
              </label>
              <div className="grid grid-cols-5 gap-1">
                {[2, 3, 4, 5, 6].map((num) => (
                  <button
                    key={num}
                    onClick={() => setBeatsPerMeasure(num)}
                    className={`rounded-lg py-1.5 font-mono text-xs font-black transition ${
                      beatsPerMeasure === num
                        ? "bg-emerald-400 text-zinc-950"
                        : "bg-zinc-800 text-zinc-400 hover:text-white"
                    }`}
                  >
                    {num}/4
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                {t.soundLabel}
              </label>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: "woodblock", label: t.sndWood },
                    { id: "beep", label: t.sndBeep },
                    { id: "hihat", label: t.sndHihat },
                  ] as { id: ClickSoundType; label: string }[]
                ).map((snd) => (
                  <button
                    key={snd.id}
                    onClick={() => setSoundType(snd.id)}
                    className={`rounded-lg py-1.5 text-xs font-bold transition ${
                      soundType === snd.id
                        ? "bg-emerald-400 text-zinc-950"
                        : "bg-zinc-800 text-zinc-400 hover:text-white"
                    }`}
                  >
                    {snd.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-4 text-center">
          {tunerError && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-2.5 text-xs text-red-300">
              {tunerError}
            </div>
          )}

          <div className="py-1">
            <div className="inline-flex items-baseline justify-center">
              <span
                className={`font-mono text-6xl font-black tracking-tight ${
                  !isTunerActive || detectedNote === "--"
                    ? "text-zinc-600"
                    : Math.abs(centsOff) <= 5
                    ? "text-emerald-400"
                    : "text-white"
                }`}
              >
                {detectedNote}
              </span>
              {detectedOctave !== null && (
                <span className="ml-1 font-mono text-xl font-bold text-zinc-400">
                  {detectedOctave}
                </span>
              )}
            </div>
            <div className="mt-0.5 font-mono text-xs text-zinc-400">
              {detectedFreq > 0 ? `${detectedFreq.toFixed(1)} Hz` : "440 Hz (A4)"}
            </div>
          </div>

          <div className="max-w-sm mx-auto space-y-1.5">
            <div className="relative h-3.5 rounded-full bg-zinc-950 border border-zinc-800 overflow-hidden">
              <div className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-emerald-400 z-10" />
              {isTunerActive && detectedNote !== "--" && (
                <div
                  style={{
                    left: `${Math.min(95, Math.max(5, 50 + centsOff))}%`,
                  }}
                  className={`absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-75 ${
                    Math.abs(centsOff) <= 5
                      ? "bg-emerald-400 scale-125"
                      : "bg-sky-400"
                  }`}
                />
              )}
            </div>
            <div className="flex justify-between text-[10px] font-mono text-zinc-500 px-1">
              <span>{t.flat}</span>
              <span className="text-emerald-400 font-bold">
                {isTunerActive && detectedNote !== "--"
                  ? Math.abs(centsOff) <= 5
                    ? t.inTune
                    : `${centsOff > 0 ? "+" : ""}${centsOff} cents`
                  : t.listening}
              </span>
              <span>{t.sharp}</span>
            </div>
          </div>

          <button
            onClick={isTunerActive ? stopTuner : startTuner}
            className={`mx-auto flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-xs sm:text-sm font-black shadow transition ${
              isTunerActive
                ? "bg-red-500 hover:bg-red-400 text-white"
                : "bg-emerald-400 hover:bg-emerald-300 text-zinc-950"
            }`}
          >
            {isTunerActive ? (
              <>
                <MicOff className="h-4 w-4" /> {t.stopTuner}
              </>
            ) : (
              <>
                <Mic className="h-4 w-4" /> {t.startTuner}
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
