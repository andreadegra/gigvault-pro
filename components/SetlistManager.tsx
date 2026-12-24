"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Plus,
  Trash2,
  Play,
  Square,
  Pause,
  ArrowUp,
  ArrowDown,
  Copy,
  Clock,
  Printer,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
  Edit3,
  Eye,
  ArrowLeft,
  Guitar,
  Tag,
  MessageSquareWarning,
} from "lucide-react";
import { Setlist, SongItem, loadStoreData, saveStoreData } from "@/lib/storage";
import { playClickSound } from "@/lib/audioEngine";

interface Props {
  activeSetlistId: string;
  onChangeSetlistId: (id: string) => void;
}

const DEFAULT_SETLISTS: Setlist[] = [
  {
    id: "default-1",
    name: "Scaletta Principale",
    songs: [],
  },
];

const SCROLL_SPEEDS = [
  { level: 1, label: "1x", pxPerSec: 18 },
  { level: 2, label: "2x", pxPerSec: 32 },
  { level: 3, label: "3x", pxPerSec: 50 },
  { level: 4, label: "4x", pxPerSec: 75 },
];

export default function SetlistManager({
  activeSetlistId,
  onChangeSetlistId,
}: Props) {
  const [setlists, setSetlists] = useState<Setlist[]>(DEFAULT_SETLISTS);
  const [isLoaded, setIsLoaded] = useState(false);

  const [view, setView] = useState<"list" | "song" | "add">("list");
  const [selectedSongId, setSelectedSongId] = useState<string>("");
  const [songMode, setSongMode] = useState<"read" | "edit">("read");

  // Form nuovo brano
  const [title, setTitle] = useState("");
  const [bpm, setBpm] = useState(120);
  const [musicalKey, setMusicalKey] = useState("");
  const [instrumentNote, setInstrumentNote] = useState("");
  const [lyricsAndNotes, setLyricsAndNotes] = useState("");

  // Stato Teleprompter
  const [isScrolling, setIsScrolling] = useState(false);
  const [scrollSpeed, setScrollSpeed] = useState<number>(2);
  const [fontSize, setFontSize] = useState<number>(22);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const lyricsBoxRef = useRef<HTMLDivElement | null>(null);
  const scrollRemainderRef = useRef<number>(0);

  // Ref Textarea per inserimento rapido tag
  const addTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const editTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Motore Click Live
  const [playingSongId, setPlayingSongId] = useState<string | null>(null);
  const [currentBeat, setCurrentBeat] = useState<number>(0);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const nextNoteTimeRef = useRef<number>(0);
  const currentBeatRef = useRef<number>(0);
  const timerIDRef = useRef<number | null>(null);
  useEffect(() => {
    loadStoreData<Setlist[]>("setlists", DEFAULT_SETLISTS).then((data) => {
      if (data && data.length > 0) {
        setSetlists(data);
        if (!data.some((s) => s.id === activeSetlistId)) {
          onChangeSetlistId(data[0].id);
        }
      }
      setIsLoaded(true);
    });
  }, []);

  useEffect(() => {
    if (isLoaded) saveStoreData("setlists", setlists);
  }, [setlists, isLoaded]);

  const activeSetlist =
    setlists.find((s) => s.id === activeSetlistId) || setlists[0];
  const playingSong =
    activeSetlist?.songs.find((s) => s.id === playingSongId) || null;
  const selectedIndex =
    activeSetlist?.songs.findIndex((s) => s.id === selectedSongId) ?? -1;
  const selectedSong =
    selectedIndex >= 0 ? activeSetlist.songs[selectedIndex] : null;

  const scheduler = useCallback(() => {
    const ctx = audioCtxRef.current;
    if (!ctx || !playingSong) return;
    while (nextNoteTimeRef.current < ctx.currentTime + 0.1) {
      const beatNumber = currentBeatRef.current;
      playClickSound(ctx, nextNoteTimeRef.current, beatNumber === 0, "woodblock");
      const delayMs = Math.max(
        0,
        (nextNoteTimeRef.current - ctx.currentTime) * 1000
      );
      setTimeout(() => setCurrentBeat(beatNumber + 1), delayMs);
      nextNoteTimeRef.current += 60.0 / (playingSong.bpm || 120);
      currentBeatRef.current =
        (beatNumber + 1) % (playingSong.beatsPerMeasure || 4);
    }
    timerIDRef.current = window.setTimeout(scheduler, 25);
  }, [playingSong]);

  useEffect(() => {
    if (playingSong) {
      if (!audioCtxRef.current) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current.state === "suspended")
        audioCtxRef.current.resume();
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
  }, [playingSong, scheduler]);

  useEffect(() => {
    if (!isScrolling || view !== "song" || songMode !== "read") return;
    const speedObj =
      SCROLL_SPEEDS.find((s) => s.level === scrollSpeed) || SCROLL_SPEEDS[1];
    let lastTime = performance.now();
    let rafId: number;

    const tick = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      if (lyricsBoxRef.current) {
        scrollRemainderRef.current += speedObj.pxPerSec * dt;
        const wholePx = Math.floor(scrollRemainderRef.current);
        if (wholePx >= 1) {
          lyricsBoxRef.current.scrollTop += wholePx;
          scrollRemainderRef.current -= wholePx;
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isScrolling, scrollSpeed, view, songMode]);

  useEffect(() => {
    setPlayingSongId(null);
    setIsScrolling(false);
    scrollRemainderRef.current = 0;
    if (lyricsBoxRef.current) lyricsBoxRef.current.scrollTop = 0;
  }, [selectedSongId, songMode, view]);
  const insertTag = (
    ta: HTMLTextAreaElement | null,
    currentVal: string,
    onChangeVal: (v: string) => void,
    tagText: string
  ) => {
    if (!ta) {
      const prefix = currentVal && !currentVal.endsWith("\n") ? "\n" : "";
      onChangeVal(currentVal + prefix + tagText);
      return;
    }
    const prevScrollTop = ta.scrollTop;
    const start = ta.selectionStart ?? currentVal.length;
    const end = ta.selectionEnd ?? currentVal.length;
    const needsNewline = start > 0 && currentVal[start - 1] !== "\n";
    const insertion = (needsNewline ? "\n" : "") + tagText;
    onChangeVal(currentVal.slice(0, start) + insertion + currentVal.slice(end));
    setTimeout(() => {
      ta.focus({ preventScroll: true });
      const pos = start + insertion.length;
      ta.setSelectionRange(pos, pos);
      ta.scrollTop = prevScrollTop;
    }, 0);
  };

  const handleAddSong = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const newSong: SongItem = {
      id: `song-${Date.now()}`,
      title: title.trim(),
      artist: "",
      bpm: Number(bpm) || 120,
      beatsPerMeasure: 4,
      musicalKey: musicalKey.trim() || "-",
      instrumentNote: instrumentNote.trim(),
      durationSec: 210,
      lyricsAndNotes: lyricsAndNotes,
    };
    setSetlists((prev) =>
      prev.map((s) =>
        s.id === activeSetlist.id ? { ...s, songs: [...s.songs, newSong] } : s
      )
    );
    setTitle("");
    setBpm(120);
    setMusicalKey("");
    setInstrumentNote("");
    setLyricsAndNotes("");
    setView("list");
  };

  const handleUpdateSong = (songId: string, updated: Partial<SongItem>) => {
    setSetlists((prev) =>
      prev.map((s) =>
        s.id === activeSetlist.id
          ? {
              ...s,
              songs: s.songs.map((sg) =>
                sg.id === songId ? { ...sg, ...updated } : sg
              ),
            }
          : s
      )
    );
  };

  const handleDeleteSong = (songId: string) => {
    if (playingSongId === songId) setPlayingSongId(null);
    setSetlists((prev) =>
      prev.map((s) =>
        s.id === activeSetlist.id
          ? { ...s, songs: s.songs.filter((sg) => sg.id !== songId) }
          : s
      )
    );
  };

  const moveSong = (index: number, direction: -1 | 1) => {
    const newSongs = [...activeSetlist.songs];
    const target = index + direction;
    if (target < 0 || target >= newSongs.length) return;
    [newSongs[index], newSongs[target]] = [newSongs[target], newSongs[index]];
    setSetlists((prev) =>
      prev.map((s) =>
        s.id === activeSetlist.id ? { ...s, songs: newSongs } : s
      )
    );
  };

  const handleCreateSetlist = () => {
    const name = prompt("Nome della nuova scaletta (es. Live Sabato Sera):");
    if (!name || !name.trim()) return;
    const newSet: Setlist = {
      id: `setlist-${Date.now()}`,
      name: name.trim(),
      songs: [],
    };
    setSetlists((prev) => [...prev, newSet]);
    onChangeSetlistId(newSet.id);
    setView("list");
  };

  const handleCloneSetlist = () => {
    const name = prompt(
      "Nome per la scaletta clonata:",
      `${activeSetlist.name} (Copia)`
    );
    if (!name || !name.trim()) return;
    const cloned: Setlist = {
      id: `setlist-${Date.now()}`,
      name: name.trim(),
      songs: activeSetlist.songs.map((sg, i) => ({
        ...sg,
        id: `song-${Date.now()}-${i}`,
      })),
    };
    setSetlists((prev) => [...prev, cloned]);
    onChangeSetlistId(cloned.id);
  };

  const handleDeleteSetlist = () => {
    if (setlists.length <= 1) return;
    if (!confirm(`Eliminare la scaletta "${activeSetlist.name}"?`)) return;
    const remaining = setlists.filter((s) => s.id !== activeSetlist.id);
    setSetlists(remaining);
    onChangeSetlistId(remaining[0].id);
    setView("list");
  };

  const totalSec =
    activeSetlist?.songs.reduce((acc, s) => acc + s.durationSec, 0) || 0;
  const totalMin = Math.round(totalSec / 60);
  if (view === "add") {
    return (
      <div className="space-y-4 pb-20">
        <div className="flex items-center justify-between">
          <button
            onClick={() => setView("list")}
            className="flex items-center gap-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 px-3.5 py-2 text-xs font-bold text-zinc-200 border border-zinc-700"
          >
            <ArrowLeft className="h-4 w-4" /> Torna alla Scaletta
          </button>
          <h2 className="text-base font-black text-white">Nuovo Brano</h2>
        </div>

        <form
          onSubmit={handleAddSong}
          className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 md:p-6"
        >
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-zinc-400 mb-1">
                Titolo Brano *
              </label>
              <input
                type="text"
                required
                placeholder="Es. Sultan of Swing"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">
                Tonalità
              </label>
              <input
                type="text"
                placeholder="Es. Dm / Am"
                value={musicalKey}
                onChange={(e) => setMusicalKey(e.target.value)}
                className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">
                BPM (Click)
              </label>
              <input
                type="number"
                min={30}
                max={280}
                value={bpm}
                onChange={(e) => setBpm(Number(e.target.value))}
                className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-400 mb-1">
              Note Strumento / Patch
            </label>
            <input
              type="text"
              placeholder="Es. Strato Pos. 2 • Synth Pad • Capo 3°"
              value={instrumentNote}
              onChange={(e) => setInstrumentNote(e.target.value)}
              className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm text-white"
            />
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold text-zinc-300">
                Testo, Accordi e Note Palco
              </label>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    const sec = prompt(
                      "Nome sezione (es. INTRO, STROFA 2, ASSOLO):"
                    );
                    if (sec && sec.trim()) {
                      insertTag(
                        addTextareaRef.current,
                        lyricsAndNotes,
                        setLyricsAndNotes,
                        `[${sec.trim().toUpperCase()}]\n`
                      );
                    }
                  }}
                  className="flex items-center gap-1 rounded-lg bg-emerald-400/20 hover:bg-emerald-400/30 border border-emerald-400/40 px-2.5 py-1 text-xs font-bold text-emerald-300"
                >
                  <Tag className="h-3.5 w-3.5" /> + Aggiungi Sezione
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    const note = prompt(
                      "Nota per il palco (lascia vuoto per scrivere dopo #):"
                    );
                    if (note !== null) {
                      insertTag(
                        addTextareaRef.current,
                        lyricsAndNotes,
                        setLyricsAndNotes,
                        note.trim() ? `# ${note.trim()}\n` : `# `
                      );
                    }
                  }}
                  className="flex items-center gap-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 px-2.5 py-1 text-xs font-bold text-sky-300"
                >
                  <MessageSquareWarning className="h-3.5 w-3.5" /> + Aggiungi Nota
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {["INTRO", "STROFA", "RITORNELLO", "SPECIAL", "ASSOLO", "FINALE"].map(
                (sec) => (
                  <button
                    key={sec}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() =>
                      insertTag(
                        addTextareaRef.current,
                        lyricsAndNotes,
                        setLyricsAndNotes,
                        `[${sec}]\n`
                      )
                    }
                    className="rounded-md bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 px-2 py-0.5 font-mono text-[11px] font-semibold text-zinc-300"
                  >
                    [{sec}]
                  </button>
                )
              )}
            </div>

            <textarea
              ref={addTextareaRef}
              rows={10}
              placeholder={"[INTRO]\n# Attacca batteria\n\n[STROFA 1]\nScrivi qui il testo..."}
              value={lyricsAndNotes}
              onChange={(e) => setLyricsAndNotes(e.target.value)}
              className="w-full rounded-xl bg-zinc-950 border border-zinc-700 p-3 font-mono text-sm text-zinc-100"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setView("list")}
              className="rounded-xl bg-zinc-800 px-4 py-2 text-xs font-semibold text-zinc-300"
            >
              Annulla
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-400 hover:bg-emerald-300 px-5 py-2 text-xs font-black text-zinc-950"
            >
              Salva nella Scaletta
            </button>
          </div>
        </form>
      </div>
    );
  }
  if (view === "song" && selectedSong) {
    const containerClass = isFullscreen
      ? "fixed inset-0 z-50 bg-zinc-950 flex flex-col p-3 md:p-5 overflow-hidden"
      : "space-y-3 pb-20";

    return (
      <div className={containerClass}>
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-2.5 shrink-0">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            {!isFullscreen && (
              <button
                onClick={() => {
                  setIsFullscreen(false);
                  setView("list");
                }}
                className="shrink-0 flex items-center gap-1 rounded-xl bg-zinc-800 hover:bg-zinc-700 px-3 py-2 text-xs font-bold text-zinc-200 border border-zinc-700"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Scaletta
              </button>
            )}

            <select
              value={selectedSong.id}
              onChange={(e) => setSelectedSongId(e.target.value)}
              className="min-w-0 flex-1 sm:max-w-xs rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs sm:text-sm font-bold text-white"
            >
              {activeSetlist.songs.map((sg, idx) => (
                <option key={sg.id} value={sg.id}>
                  {idx + 1}. {sg.title}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() =>
                selectedIndex > 0 &&
                setSelectedSongId(activeSetlist.songs[selectedIndex - 1].id)
              }
              disabled={selectedIndex <= 0}
              className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 disabled:opacity-30 text-white"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={() =>
                selectedIndex < activeSetlist.songs.length - 1 &&
                setSelectedSongId(activeSetlist.songs[selectedIndex + 1].id)
              }
              disabled={selectedIndex >= activeSetlist.songs.length - 1}
              className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 disabled:opacity-30 text-white"
            >
              <ChevronRight className="h-4 w-4" />
            </button>

            {songMode === "read" && (
              <>
                <button
                  onClick={() => setFontSize((f) => Math.max(14, f - 2))}
                  className="p-2 rounded-xl bg-zinc-800 text-zinc-300 hover:text-white"
                >
                  <ZoomOut className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setFontSize((f) => Math.min(40, f + 2))}
                  className="p-2 rounded-xl bg-zinc-800 text-zinc-300 hover:text-white"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>
              </>
            )}

            <button
              onClick={() => setSongMode(songMode === "read" ? "edit" : "read")}
              className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold border ${
                songMode === "edit"
                  ? "bg-emerald-400 text-zinc-950 border-emerald-400"
                  : "bg-zinc-800 text-emerald-300 border-zinc-700 hover:bg-zinc-700"
              }`}
            >
              {songMode === "read" ? (
                <>
                  <Edit3 className="h-3.5 w-3.5" /> Modifica
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" /> Fine Modifica
                </>
              )}
            </button>

            <button
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="flex items-center gap-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 px-3 py-2 text-xs font-extrabold text-zinc-950"
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5" /> Esci
                </>
              ) : (
                <>
                  <Maximize2 className="h-3.5 w-3.5" /> Tutto Schermo
                </>
              )}
            </button>
          </div>
        </div>

        {songMode === "read" && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-900/60 px-3 py-2 shrink-0">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() =>
                  setPlayingSongId((prev) =>
                    prev === selectedSong.id ? null : selectedSong.id
                  )
                }
                className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-mono text-xs font-black transition ${
                  playingSongId === selectedSong.id
                    ? currentBeat === 1
                      ? "bg-emerald-300 text-zinc-950 scale-105 shadow-lg"
                      : "bg-red-500 text-white shadow"
                    : "bg-emerald-400 text-zinc-950 hover:bg-emerald-300"
                }`}
              >
                {playingSongId === selectedSong.id ? (
                  <>
                    <Square className="h-3.5 w-3.5 fill-current" /> STOP
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 fill-current" /> PLAY
                  </>
                )}
              </button>

              <button
                onClick={() => setIsScrolling(!isScrolling)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-black transition ${
                  isScrolling
                    ? "bg-red-500 text-white"
                    : "bg-zinc-800 text-zinc-200 hover:bg-zinc-700 border border-zinc-700"
                }`}
              >
                {isScrolling ? (
                  <>
                    <Pause className="h-3.5 w-3.5 fill-current" /> PAUSA SCROLL
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 fill-current" /> AUTO-SCROLL
                  </>
                )}
              </button>

              <div className="flex items-center gap-1">
                {SCROLL_SPEEDS.map((sp) => (
                  <button
                    key={sp.level}
                    onClick={() => setScrollSpeed(sp.level)}
                    className={`rounded-lg px-2.5 py-1 font-mono text-xs font-bold transition ${
                      scrollSpeed === sp.level
                        ? "bg-emerald-400 text-zinc-950"
                        : "bg-zinc-800 text-zinc-400 hover:text-white"
                    }`}
                  >
                    {sp.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="font-bold text-white truncate max-w-[160px] sm:max-w-xs">
                {selectedIndex + 1}. {selectedSong.title}
              </span>
              {selectedSong.musicalKey && selectedSong.musicalKey !== "-" && (
                <span className="rounded bg-emerald-400/15 px-2 py-0.5 font-bold text-emerald-300">
                  {selectedSong.musicalKey}
                </span>
              )}
              <span className="rounded bg-zinc-800 px-2 py-0.5 font-mono text-zinc-300">
                {selectedSong.bpm} BPM
              </span>
            </div>
          </div>
        )}
        {songMode === "read" ? (
          <div
            ref={lyricsBoxRef}
            style={{ fontSize: `${fontSize}px`, lineHeight: 1.65 }}
            className={`rounded-2xl bg-zinc-950 border border-zinc-800 p-4 md:p-6 font-sans whitespace-pre-wrap overflow-y-auto ${
              isFullscreen ? "flex-1" : "h-[65vh]"
            }`}
          >
            {!selectedSong.lyricsAndNotes || !selectedSong.lyricsAndNotes.trim() ? (
              <div className="text-center py-12 space-y-3">
                <p className="text-sm text-zinc-500">
                  Nessun testo inserito per questo brano.
                </p>
                <button
                  onClick={() => setSongMode("edit")}
                  className="rounded-xl bg-emerald-400 px-4 py-2 text-xs font-bold text-zinc-950"
                >
                  Inserisci Testo e Note
                </button>
              </div>
            ) : (
              <div className="pb-48">
                {selectedSong.instrumentNote && (
                  <div className="mb-4 inline-flex items-center gap-1.5 rounded-lg bg-sky-500/15 border border-sky-500/30 px-3 py-1 text-xs font-semibold text-sky-300">
                    <Guitar className="h-3.5 w-3.5" /> {selectedSong.instrumentNote}
                  </div>
                )}

                {selectedSong.lyricsAndNotes.split("\n").map((line, i) => {
                  const trimmed = line.trim();
                  const isNote = trimmed.startsWith("[") || trimmed.startsWith("#");
                  if (isNote) {
                    return (
                      <div
                        key={i}
                        className="my-1.5 inline-block rounded-md bg-emerald-400/15 border-l-4 border-emerald-400 px-2.5 py-0.5 font-mono text-[0.82em] font-bold text-emerald-300"
                      >
                        {line}
                      </div>
                    );
                  }
                  return (
                    <div key={i} className="text-zinc-100 min-h-[1.2em]">
                      {line}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 overflow-y-auto">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs text-zinc-400 mb-1">Titolo</label>
                <input
                  type="text"
                  value={selectedSong.title}
                  onChange={(e) =>
                    handleUpdateSong(selectedSong.id, { title: e.target.value })
                  }
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm font-bold text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Tonalità</label>
                <input
                  type="text"
                  value={selectedSong.musicalKey}
                  onChange={(e) =>
                    handleUpdateSong(selectedSong.id, { musicalKey: e.target.value })
                  }
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">BPM</label>
                <input
                  type="number"
                  value={selectedSong.bpm}
                  onChange={(e) =>
                    handleUpdateSong(selectedSong.id, {
                      bpm: Number(e.target.value) || 120,
                    })
                  }
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                Note Strumento / Patch
              </label>
              <input
                type="text"
                value={selectedSong.instrumentNote}
                onChange={(e) =>
                  handleUpdateSong(selectedSong.id, { instrumentNote: e.target.value })
                }
                className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm text-white"
              />
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold text-zinc-300">
                  Testo, Accordi e Note Palco
                </label>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      const sec = prompt("Nome sezione (es. INTRO, STROFA 2, ASSOLO):");
                      if (sec && sec.trim()) {
                        insertTag(
                          editTextareaRef.current,
                          selectedSong.lyricsAndNotes,
                          (v) => handleUpdateSong(selectedSong.id, { lyricsAndNotes: v }),
                          `[${sec.trim().toUpperCase()}]\n`
                        );
                      }
                    }}
                    className="flex items-center gap-1 rounded-lg bg-emerald-400/20 hover:bg-emerald-400/30 border border-emerald-400/40 px-2.5 py-1 text-xs font-bold text-emerald-300"
                  >
                    <Tag className="h-3.5 w-3.5" /> + Aggiungi Sezione
                  </button>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      const note = prompt("Nota per il palco (vuoto per scrivere dopo #):");
                      if (note !== null) {
                        insertTag(
                          editTextareaRef.current,
                          selectedSong.lyricsAndNotes,
                          (v) => handleUpdateSong(selectedSong.id, { lyricsAndNotes: v }),
                          note.trim() ? `# ${note.trim()}\n` : `# `
                        );
                      }
                    }}
                    className="flex items-center gap-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 px-2.5 py-1 text-xs font-bold text-sky-300"
                  >
                    <MessageSquareWarning className="h-3.5 w-3.5" /> + Aggiungi Nota
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {["INTRO", "STROFA", "RITORNELLO", "SPECIAL", "ASSOLO", "FINALE"].map(
                  (sec) => (
                    <button
                      key={sec}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() =>
                        insertTag(
                          editTextareaRef.current,
                          selectedSong.lyricsAndNotes,
                          (v) =>
                            handleUpdateSong(selectedSong.id, { lyricsAndNotes: v }),
                          `[${sec}]\n`
                        )
                      }
                      className="rounded-md bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 px-2 py-0.5 font-mono text-[11px] font-semibold text-zinc-300"
                    >
                      [{sec}]
                    </button>
                  )
                )}
              </div>

              <textarea
                ref={editTextareaRef}
                rows={12}
                value={selectedSong.lyricsAndNotes}
                onChange={(e) =>
                  handleUpdateSong(selectedSong.id, { lyricsAndNotes: e.target.value })
                }
                className="w-full rounded-xl bg-zinc-950 border border-zinc-700 p-3 font-mono text-sm text-zinc-100"
              />
            </div>
          </div>
        )}
      </div>
    );
  }
  return (
    <div className="space-y-4 pb-24">
      <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
          <select
            value={activeSetlist?.id}
            onChange={(e) => {
              setPlayingSongId(null);
              onChangeSetlistId(e.target.value);
            }}
            className="min-w-0 flex-1 sm:max-w-xs rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs sm:text-sm font-bold text-white"
          >
            {setlists.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.songs.length})
              </option>
            ))}
          </select>

          <button
            onClick={handleCreateSetlist}
            className="flex items-center gap-1 rounded-xl bg-zinc-800 hover:bg-zinc-700 px-3 py-2 text-xs font-semibold text-zinc-200 border border-zinc-700"
          >
            <Plus className="h-3.5 w-3.5 text-emerald-400" /> Nuova
          </button>

          <button
            onClick={handleCloneSetlist}
            className="flex items-center gap-1 rounded-xl bg-zinc-800 hover:bg-zinc-700 px-3 py-2 text-xs font-semibold text-zinc-200 border border-zinc-700"
          >
            <Copy className="h-3.5 w-3.5 text-emerald-400" /> Clona
          </button>

          {setlists.length > 1 && (
            <button
              onClick={handleDeleteSetlist}
              className="p-2 rounded-xl bg-zinc-800 hover:bg-red-500/20 text-zinc-400 hover:text-red-400 border border-zinc-700"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-1.5 text-xs text-zinc-400">
            <Clock className="h-4 w-4 text-emerald-400" />
            <span>
              <strong className="text-white">{totalMin} min</strong>
            </span>
          </div>

          <button
            onClick={() => {
              setPlayingSongId(null);
              setView("add");
            }}
            className="flex items-center gap-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 px-3.5 py-2 text-xs sm:text-sm font-black text-zinc-950 shadow"
          >
            <Plus className="h-4 w-4" /> Aggiungi Brano
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 space-y-2">
        <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
          <h2 className="text-base sm:text-lg font-black uppercase tracking-wide text-white">
            {activeSetlist?.name}
          </h2>
          <span className="text-xs font-mono text-zinc-400">
            {activeSetlist?.songs.length} BRANI • {totalMin} MIN
          </span>
        </div>

        {activeSetlist?.songs.length === 0 ? (
          <div className="py-12 text-center space-y-3">
            <p className="text-sm text-zinc-400">
              Nessun brano presente in questa scaletta.
            </p>
            <button
              onClick={() => setView("add")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 px-4 py-2 text-xs font-black text-zinc-950"
            >
              <Plus className="h-4 w-4" /> Aggiungi il primo brano
            </button>
          </div>
        ) : (
          <div className="divide-y divide-zinc-800/80">
            {activeSetlist?.songs.map((song, idx) => {
              const isPlaying = playingSongId === song.id;

              return (
                <div
                  key={song.id}
                  onClick={() => {
                    setPlayingSongId(null);
                    setSelectedSongId(song.id);
                    setSongMode("read");
                    setView("song");
                  }}
                  className={`flex items-center justify-between gap-2 py-3 px-2 rounded-lg cursor-pointer transition-colors ${
                    isPlaying
                      ? currentBeat === 1
                        ? "bg-emerald-400/20"
                        : "bg-zinc-800/80"
                      : "hover:bg-zinc-800/60"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <span className="w-6 shrink-0 text-right font-mono text-sm sm:text-base font-black text-emerald-400">
                      {idx + 1}.
                    </span>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPlayingSongId((prev) =>
                          prev === song.id ? null : song.id
                        );
                      }}
                      title={
                        isPlaying ? "Ferma Click" : `Avvia Click ${song.bpm} BPM`
                      }
                      className={`no-print shrink-0 flex items-center gap-1 rounded-lg px-2 py-1.5 font-mono text-[11px] font-black transition ${
                        isPlaying
                          ? "bg-red-500 text-white shadow"
                          : "bg-emerald-400/15 hover:bg-emerald-400/25 text-emerald-300 border border-emerald-400/40"
                      }`}
                    >
                      {isPlaying ? (
                        <>
                          <Square className="h-3 w-3 fill-current" />
                          <span>STOP</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-3 w-3 fill-current" />
                          <span>{song.bpm}</span>
                        </>
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm sm:text-base font-bold text-white">
                        {song.title}
                      </p>
                      <div className="flex items-center gap-2 text-[11px] text-zinc-400">
                        {song.musicalKey && song.musicalKey !== "-" && (
                          <span className="font-semibold text-emerald-300">
                            Key: {song.musicalKey}
                          </span>
                        )}
                        {song.instrumentNote && (
                          <span className="truncate text-sky-300">
                            • {song.instrumentNote}
                          </span>
                        )}
                        <span className="hidden print:inline">
                          • {song.bpm} BPM
                        </span>
                      </div>
                    </div>
                  </div>

                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="no-print flex items-center gap-1 shrink-0"
                  >
                    <div className="flex flex-col">
                      <button
                        type="button"
                        onClick={() => moveSong(idx, -1)}
                        disabled={idx === 0}
                        className="p-0.5 text-zinc-500 hover:text-white disabled:opacity-20"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveSong(idx, 1)}
                        disabled={idx === activeSetlist.songs.length - 1}
                        className="p-0.5 text-zinc-500 hover:text-white disabled:opacity-20"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteSong(song.id)}
                      className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <button
        onClick={() => window.print()}
        className="no-print fixed bottom-20 right-4 md:bottom-6 md:right-6 z-40 flex items-center gap-2 rounded-full bg-emerald-400 hover:bg-emerald-300 active:scale-95 px-4 py-3 text-xs font-extrabold text-zinc-950 shadow-xl shadow-black/70 border border-emerald-200/60"
      >
        <Printer className="h-4 w-4" />
        <span>PDF SCALETTA</span>
      </button>
    </div>
  );
}
