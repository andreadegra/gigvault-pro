"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Plus,
  Trash2,
  Clock,
  ArrowUp,
  ArrowDown,
  Printer,
  Copy,
  Play,
  Square,
  Pause,
  Maximize2,
  Minimize2,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Eye,
  ZoomIn,
  ZoomOut,
  ArrowLeft,
  Guitar,
  Tag,
  MessageSquareWarning,
  Save,
  X,
} from "lucide-react";
import { Setlist, SongItem, loadStoreData, saveStoreData } from "@/lib/storage";
import { playClickSound } from "@/lib/audioEngine";

interface SetlistManagerProps {
  activeSetlistId: string;
  onChangeSetlistId: (id: string) => void;
}

const SCROLL_SPEEDS = [
  { level: 1, label: "1x", pxPerTick: 0.12 },
  { level: 2, label: "2x", pxPerTick: 0.24 },
  { level: 3, label: "3x", pxPerTick: 0.4 },
  { level: 4, label: "4x", pxPerTick: 0.65 },
];

const DEFAULT_SETLISTS: Setlist[] = [
  {
    id: "default-1",
    name: "Scaletta Live Demo",
    songs: [
      {
        id: "song-1",
        title: "Brano Apertura (Demo)",
        artist: "Band",
        bpm: 124,
        beatsPerMeasure: 4,
        musicalKey: "Em",
        instrumentNote: "Elettrica Standard / Crunch",
        durationSec: 230,
        lyricsAndNotes:
          "[INTRO]\n8 battute solo batteria + basso\n\n[STROFA]\nPrima strofa di esempio per testare la lettura sul palco\n\n# ATTENZIONE: Stop secco prima del ritornello!",
      },
    ],
  },
];
export default function SetlistManager({
  activeSetlistId,
  onChangeSetlistId,
}: SetlistManagerProps) {
  const [setlists, setSetlists] = useState<Setlist[]>(DEFAULT_SETLISTS);
  const [loaded, setLoaded] = useState<boolean>(false);

  const [view, setView] = useState<"list" | "add" | "song">("list");
  const [selectedSongId, setSelectedSongId] = useState<string | null>(null);
  const [songMode, setSongMode] = useState<"read" | "edit">("read");
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [fontSize, setFontSize] = useState<number>(20);

  const [newTitle, setNewTitle] = useState<string>("");
  const [newKey, setNewKey] = useState<string>("");
  const [newBpm, setNewBpm] = useState<string>("120");
  const [newInstrument, setNewInstrument] = useState<string>("");
  const [newLyrics, setNewLyrics] = useState<string>("");

  const [playingSongId, setPlayingSongId] = useState<string | null>(null);
  const [currentBeat, setCurrentBeat] = useState<number>(0);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const nextNoteTimeRef = useRef<number>(0);
  const currentBeatRef = useRef<number>(0);
  const timerIDRef = useRef<number | null>(null);

  const [isScrolling, setIsScrolling] = useState<boolean>(false);
  const [scrollSpeed, setScrollSpeed] = useState<number>(2);
  const lyricsBoxRef = useRef<HTMLDivElement | null>(null);
  const addTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const editTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const scrollRemainderRef = useRef<number>(0);

  useEffect(() => {
    loadStoreData<Setlist[]>("setlists", DEFAULT_SETLISTS).then((data) => {
      if (data && data.length > 0) {
        setSetlists(data);
        if (!data.some((s) => s.id === activeSetlistId)) {
          onChangeSetlistId(data[0].id);
        }
      }
      setLoaded(true);
    });
  }, []);

  const persistSetlists = (updated: Setlist[]) => {
    setSetlists(updated);
    if (loaded) saveStoreData("setlists", updated);
  };

  const activeSetlist =
    setlists.find((s) => s.id === activeSetlistId) || setlists[0];
  const playingSong =
    activeSetlist?.songs.find((sg) => sg.id === playingSongId) || null;
  const selectedIndex =
    activeSetlist?.songs.findIndex((sg) => sg.id === selectedSongId) ?? -1;
  const selectedSong =
    selectedIndex >= 0 ? activeSetlist.songs[selectedIndex] : null;

  const scheduler = useCallback(() => {
    const ctx = audioCtxRef.current;
    if (!ctx || !playingSong) return;
    while (nextNoteTimeRef.current < ctx.currentTime + 0.1) {
      const beatNumber = currentBeatRef.current;
      playClickSound(ctx, nextNoteTimeRef.current, beatNumber === 0, "woodblock");
      const delayMs = Math.max(0, (nextNoteTimeRef.current - ctx.currentTime) * 1000);
      setTimeout(() => setCurrentBeat(beatNumber + 1), delayMs);
      nextNoteTimeRef.current += 60.0 / (playingSong.bpm || 120);
      currentBeatRef.current = (beatNumber + 1) % (playingSong.beatsPerMeasure || 4);
    }
    timerIDRef.current = window.setTimeout(scheduler, 25);
  }, [playingSong]);

  useEffect(() => {
    if (playingSong) {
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
  }, [playingSong, scheduler]);

useEffect(() => {
    setPlayingSongId(null);
    setIsScrolling(false);
    scrollRemainderRef.current = 0;
    if (lyricsBoxRef.current) lyricsBoxRef.current.scrollTop = 0;
  }, [selectedSongId, songMode, view]);

  useEffect(() => {
    if (!isScrolling || view !== "song" || songMode !== "read") return;
    const speedObj =
      SCROLL_SPEEDS.find((s) => s.level === scrollSpeed) || SCROLL_SPEEDS[1];
    const timer = window.setInterval(() => {
      const el = lyricsBoxRef.current;
      if (!el) return;
      scrollRemainderRef.current += speedObj.pxPerTick;
      const step = Math.floor(scrollRemainderRef.current);
      if (step >= 1) {
        el.scrollTop += step;
        scrollRemainderRef.current -= step;
      }
      if (el.scrollTop + el.clientHeight >= el.scrollHeight - 2) {
        setIsScrolling(false);
      }
    }, 30);
    return () => clearInterval(timer);
  }, [isScrolling, scrollSpeed, view, songMode]);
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

  const handleSaveNewSong = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const created: SongItem = {
      id: `song-${Date.now()}`,
      title: newTitle.trim(),
      artist: "",
      bpm: Number(newBpm) || 120,
      beatsPerMeasure: 4,
      musicalKey: newKey.trim() || "-",
      instrumentNote: newInstrument.trim(),
      durationSec: 210,
      lyricsAndNotes: newLyrics,
    };
    const updated = setlists.map((s) =>
      s.id === activeSetlist.id ? { ...s, songs: [...s.songs, created] } : s
    );
    persistSetlists(updated);
    setNewTitle("");
    setNewKey("");
    setNewBpm("120");
    setNewInstrument("");
    setNewLyrics("");
    setView("list");
  };

  const handleUpdateSong = (songId: string, patch: Partial<SongItem>) => {
    const updated = setlists.map((s) =>
      s.id === activeSetlist.id
        ? {
            ...s,
            songs: s.songs.map((sg) => (sg.id === songId ? { ...sg, ...patch } : sg)),
          }
        : s
    );
    persistSetlists(updated);
  };

  const handleDeleteSong = (songId: string) => {
    if (!confirm("Rimuovere questo brano dalla scaletta?")) return;
    if (playingSongId === songId) setPlayingSongId(null);
    const updated = setlists.map((s) =>
      s.id === activeSetlist.id
        ? { ...s, songs: s.songs.filter((sg) => sg.id !== songId) }
        : s
    );
    persistSetlists(updated);
    if (selectedSongId === songId) setView("list");
  };

  const moveSong = (index: number, direction: -1 | 1) => {
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= activeSetlist.songs.length) return;
    const copy = [...activeSetlist.songs];
    const [removed] = copy.splice(index, 1);
    copy.splice(newIndex, 0, removed);
    const updated = setlists.map((s) =>
      s.id === activeSetlist.id ? { ...s, songs: copy } : s
    );
    persistSetlists(updated);
  };

  const handleCreateSetlist = () => {
    const name = prompt("Nome della nuova scaletta:");
    if (!name || !name.trim()) return;
    const newSet: Setlist = { id: `set-${Date.now()}`, name: name.trim(), songs: [] };
    persistSetlists([...setlists, newSet]);
    onChangeSetlistId(newSet.id);
  };

  const handleCloneSetlist = () => {
    const name = prompt("Nome scaletta clonata:", `${activeSetlist.name} (Copia)`);
    if (!name || !name.trim()) return;
    const cloned: Setlist = {
      ...JSON.parse(JSON.stringify(activeSetlist)),
      id: `set-${Date.now()}`,
      name: name.trim(),
    };
    persistSetlists([...setlists, cloned]);
    onChangeSetlistId(cloned.id);
  };

  const handleDeleteSetlist = () => {
    if (setlists.length <= 1) return;
    if (!confirm(`Eliminare "${activeSetlist.name}"?`)) return;
    const updated = setlists.filter((s) => s.id !== activeSetlist.id);
    persistSetlists(updated);
    onChangeSetlistId(updated[0].id);
  };

  const totalMin = Math.floor(
    (activeSetlist?.songs.reduce((acc, s) => acc + (s.durationSec || 0), 0) || 0) / 60
  );

  if (view === "add") {
    return (
      <form
        onSubmit={handleSaveNewSong}
        className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 md:p-6 pb-20"
      >
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
          <h2 className="text-lg font-black text-white">Nuovo Brano in Scaletta</h2>
          <button
            type="button"
            onClick={() => setView("list")}
            className="flex items-center gap-1 rounded-xl bg-zinc-800 px-3 py-1.5 text-xs font-bold text-zinc-300 hover:text-white"
          >
            <X className="h-4 w-4" /> Annulla
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-xs text-zinc-400 mb-1">Titolo Brano *</label>
            <input
              type="text"
              required
              autoFocus
              placeholder="Es. Come Together"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm font-bold text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Tonalità</label>
            <input
              type="text"
              placeholder="Es. Dm"
              value={newKey}
              onChange={(e) => setNewKey(e.target.value)}
              className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">BPM</label>
            <input
              type="number"
              value={newBpm}
              onChange={(e) => setNewBpm(e.target.value)}
              className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm text-white"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-zinc-400 mb-1">
            Note Strumento / Patch (opzionale)
          </label>
          <input
            type="text"
            placeholder="Es. Capotasto 2, Suono Crunch..."
            value={newInstrument}
            onChange={(e) => setNewInstrument(e.target.value)}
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
                onClick={() => {
                  const sec = prompt("Nome sezione (es. INTRO, STROFA 2, ASSOLO):");
                  if (sec && sec.trim()) {
                    insertTag(
                      addTextareaRef.current,
                      newLyrics,
                      setNewLyrics,
                      `[${sec.trim().toUpperCase()}]\n`
                    );
                  }
                }}
                className="flex items-center gap-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 px-2.5 py-1 text-xs font-bold text-amber-300"
              >
                <Tag className="h-3.5 w-3.5" /> + Aggiungi Sezione
              </button>
              <button
                type="button"
                onClick={() => {
                  const note = prompt("Nota per il palco (vuoto per scrivere dopo #):");
                  if (note !== null) {
                    insertTag(
                      addTextareaRef.current,
                      newLyrics,
                      setNewLyrics,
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
            {["INTRO", "STROFA", "RITORNELLO", "SPECIAL", "ASSOLO", "FINALE"].map((sec) => (
              <button
                
                type="button"
                onClick={() =>
                  insertTag(addTextareaRef.current, newLyrics, setNewLyrics, `[${sec}]\n`)
                }
                className="rounded-md bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 px-2 py-0.5 font-mono text-[11px] font-semibold text-zinc-300"
              >
                [{sec}]
              </button>
            ))}
          </div>

          <textarea
            ref={addTextareaRef}
            rows={10}
            placeholder={"[INTRO]\nScrivi qui testo e accordi...\n# Nota per il palco"}
            value={newLyrics}
            onChange={(e) => setNewLyrics(e.target.value)}
            className="w-full rounded-xl bg-zinc-950 border border-zinc-700 p-3 font-mono text-sm text-zinc-100"
          />
        </div>

        <button
          type="submit"
          className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 px-6 py-3 text-sm font-black text-zinc-950"
        >
          <Save className="h-4 w-4" /> SALVA BRANO IN SCALETTA
        </button>
      </form>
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
                  ? "bg-emerald-500 text-zinc-950 border-emerald-500"
                  : "bg-zinc-800 text-amber-400 border-zinc-700 hover:bg-zinc-700"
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
              className="flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 px-3 py-2 text-xs font-extrabold text-zinc-950"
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
                      ? "bg-amber-400 text-zinc-950 scale-105 shadow-lg"
                      : "bg-red-500 text-white shadow"
                    : "bg-emerald-500 text-zinc-950 hover:bg-emerald-400"
                }`}
              >
                {playingSongId === selectedSong.id ? (
                  <>
                    <Square className="h-3.5 w-3.5 fill-current" /> STOP CLICK
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 fill-current" /> PLAY CLICK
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
                        ? "bg-amber-500 text-zinc-950"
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
                <span className="rounded bg-amber-500/15 px-2 py-0.5 font-bold text-amber-400">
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
                  className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-zinc-950"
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
                        className="my-1.5 inline-block rounded-md bg-amber-500/20 border-l-4 border-amber-500 px-2.5 py-0.5 font-mono text-[0.82em] font-bold text-amber-300"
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
                    className="flex items-center gap-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 px-2.5 py-1 text-xs font-bold text-amber-300"
                  >
                    <Tag className="h-3.5 w-3.5" /> + Aggiungi Sezione
                  </button>
                  <button
                    type="button"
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
            <Plus className="h-3.5 w-3.5 text-amber-400" /> Nuova
          </button>

          <button
            onClick={handleCloneSetlist}
            className="flex items-center gap-1 rounded-xl bg-zinc-800 hover:bg-zinc-700 px-3 py-2 text-xs font-semibold text-zinc-200 border border-zinc-700"
          >
            <Copy className="h-3.5 w-3.5 text-amber-400" /> Clona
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
            <Clock className="h-4 w-4 text-amber-500" />
            <span>
              <strong className="text-white">{totalMin} min</strong>
            </span>
          </div>

          <button
            onClick={() => {
              setPlayingSongId(null);
              setView("add");
            }}
            className="flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 px-3.5 py-2 text-xs sm:text-sm font-black text-zinc-950 shadow"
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
          <div className="py-10 text-center space-y-3">
            <p className="text-xs text-zinc-500">Scaletta vuota.</p>
            <button
              onClick={() => setView("add")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-zinc-950"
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
                        ? "bg-emerald-500/20"
                        : "bg-zinc-800/80"
                      : "hover:bg-zinc-800/60"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <span className="w-6 shrink-0 text-right font-mono text-sm sm:text-base font-black text-amber-500">
                      {idx + 1}.
                    </span>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPlayingSongId((prev) => (prev === song.id ? null : song.id));
                      }}
                      title={isPlaying ? "Ferma Click" : `Avvia Click ${song.bpm} BPM`}
                      className={`no-print shrink-0 flex items-center gap-1 rounded-lg px-2 py-1.5 font-mono text-[11px] font-black transition ${
                        isPlaying
                          ? "bg-red-500 text-white shadow"
                          : "bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/40"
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
                          <span className="font-semibold text-amber-400">
                            Key: {song.musicalKey}
                          </span>
                        )}
                        {song.instrumentNote && (
                          <span className="truncate text-sky-300">
                            • {song.instrumentNote}
                          </span>
                        )}
                        <span className="hidden print:inline">• {song.bpm} BPM</span>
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
        className="no-print fixed bottom-20 right-4 md:bottom-6 md:right-6 z-40 flex items-center gap-2 rounded-full bg-amber-500 hover:bg-amber-400 active:scale-95 px-4 py-3 text-xs font-extrabold text-zinc-950 shadow-xl shadow-black/70 border border-amber-300/60"
      >
        <Printer className="h-4 w-4" />
        <span>PDF SCALETTA</span>
      </button>
    </div>
  );
}
