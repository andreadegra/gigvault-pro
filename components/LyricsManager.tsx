"use client";

import React, { useState, useEffect, useRef } from "react";
import {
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
  Play,
  Pause,
  Tag,
  MessageSquareWarning,
} from "lucide-react";
import { Setlist, SongItem, loadStoreData, saveStoreData } from "@/lib/storage";

interface LyricsManagerProps {
  initialSetlistId: string;
  initialSongId: string | null;
  onBackToSetlist: () => void;
}

const SCROLL_SPEEDS = [
  { level: 1, label: "1x", pxPerTick: 0.12 },
  { level: 2, label: "2x", pxPerTick: 0.24 },
  { level: 3, label: "3x", pxPerTick: 0.40 },
  { level: 4, label: "4x", pxPerTick: 0.65 },
];


export default function LyricsManager({
  initialSetlistId,
  initialSongId,
  onBackToSetlist,
}: LyricsManagerProps) {
  const [setlists, setSetlists] = useState<Setlist[]>([]);
  const [setlistId, setSetlistId] = useState<string>(initialSetlistId);
  const [songId, setSongId] = useState<string | null>(initialSongId);
  const [mode, setMode] = useState<"read" | "edit">("read");
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [fontSize, setFontSize] = useState<number>(20);
  const [loaded, setLoaded] = useState<boolean>(false);

  const [isScrolling, setIsScrolling] = useState<boolean>(false);
  const [scrollSpeed, setScrollSpeed] = useState<number>(2);
  const lyricsBoxRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const scrollRemainderRef = useRef<number>(0);

  useEffect(() => {
    loadStoreData<Setlist[]>("setlists", []).then((data) => {
      if (data && data.length > 0) {
        setSetlists(data);
        const foundSet = data.find((s) => s.id === initialSetlistId) || data[0];
        setSetlistId(foundSet.id);
        if (initialSongId && foundSet.songs.some((sg) => sg.id === initialSongId)) {
          setSongId(initialSongId);
        } else if (foundSet.songs.length > 0) {
          setSongId(foundSet.songs[0].id);
        }
      }
      setLoaded(true);
    });
  }, [initialSetlistId, initialSongId]);

  useEffect(() => {
    setIsScrolling(false);
    scrollRemainderRef.current = 0;
    if (lyricsBoxRef.current) {
      lyricsBoxRef.current.scrollTop = 0;
    }
  }, [songId, mode]);

  useEffect(() => {
    if (!isScrolling || mode !== "read") return;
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
  }, [isScrolling, scrollSpeed, mode]);

  const persistSetlists = (updated: Setlist[]) => {
    setSetlists(updated);
    if (loaded) saveStoreData("setlists", updated);
  };

  const activeSetlist = setlists.find((s) => s.id === setlistId) || setlists[0];
  const songIndex =
    activeSetlist?.songs.findIndex((sg) => sg.id === songId) ?? -1;
  const activeSong = songIndex >= 0 ? activeSetlist.songs[songIndex] : null;

  const handleUpdateSong = (patch: Partial<SongItem>) => {
    if (!activeSong || !activeSetlist) return;
    const updated = setlists.map((s) =>
      s.id === activeSetlist.id
        ? {
            ...s,
            songs: s.songs.map((sg) =>
              sg.id === activeSong.id ? { ...sg, ...patch } : sg
            ),
          }
        : s
    );
    persistSetlists(updated);
  };

  const insertTagAtCursor = (tagText: string) => {
    if (!activeSong) return;
    const currentText = activeSong.lyricsAndNotes || "";
    const ta = textareaRef.current;

    if (!ta) {
      const prefix = currentText && !currentText.endsWith("\n") ? "\n" : "";
      handleUpdateSong({ lyricsAndNotes: currentText + prefix + tagText });
      return;
    }

    const start = ta.selectionStart ?? currentText.length;
    const end = ta.selectionEnd ?? currentText.length;
    const needsLeadingNewline = start > 0 && currentText[start - 1] !== "\n";
    const insertion = (needsLeadingNewline ? "\n" : "") + tagText;

    const updatedText =
      currentText.slice(0, start) + insertion + currentText.slice(end);
    handleUpdateSong({ lyricsAndNotes: updatedText });

    requestAnimationFrame(() => {
      ta.focus();
      const newCursor = start + insertion.length;
      ta.setSelectionRange(newCursor, newCursor);
    });
  };

  const handleAddCustomSection = () => {
    const label = prompt("Nome sezione (es. INTRO, STROFA 2, ASSOLO):");
    if (!label || !label.trim()) return;
    insertTagAtCursor(`[${label.trim().toUpperCase()}]\n`);
  };

  const handleAddStageNote = () => {
    const note = prompt("Nota per il palco (lascia vuoto per scrivere dopo #):");
    if (note === null) return;
    if (note.trim()) {
      insertTagAtCursor(`# ${note.trim()}\n`);
    } else {
      insertTagAtCursor(`# `);
    }
  };

  const goPrev = () => {
    if (activeSetlist && songIndex > 0) {
      setSongId(activeSetlist.songs[songIndex - 1].id);
    }
  };

  const goNext = () => {
    if (activeSetlist && songIndex < activeSetlist.songs.length - 1) {
      setSongId(activeSetlist.songs[songIndex + 1].id);
    }
  };

  if (!activeSetlist || !activeSong) {
    return (
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-8 text-center space-y-3">
        <p className="text-sm text-zinc-400">
          Nessun brano trovato. Aggiungi prima un brano nella Setlist.
        </p>
        <button
          onClick={onBackToSetlist}
          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-zinc-950"
        >
          <ArrowLeft className="h-4 w-4" /> Vai alla Setlist
        </button>
      </div>
    );
  }

  const containerClass = isFullscreen
    ? "fixed inset-0 z-50 bg-zinc-950 flex flex-col p-3 md:p-5 overflow-hidden"
    : "space-y-3 pb-20";
  return (
    <div className={containerClass}>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-2.5 shrink-0">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {!isFullscreen && (
            <button
              onClick={onBackToSetlist}
              className="shrink-0 flex items-center gap-1 rounded-xl bg-zinc-800 hover:bg-zinc-700 px-2.5 py-2 text-xs font-semibold text-zinc-200 border border-zinc-700"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Scaletta
            </button>
          )}

          <select
            value={activeSong.id}
            onChange={(e) => setSongId(e.target.value)}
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
            onClick={goPrev}
            disabled={songIndex <= 0}
            className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 disabled:opacity-30 text-white"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            onClick={goNext}
            disabled={songIndex >= activeSetlist.songs.length - 1}
            className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 disabled:opacity-30 text-white"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          {mode === "read" && (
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
            onClick={() => setMode(mode === "read" ? "edit" : "read")}
            className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold border ${
              mode === "edit"
                ? "bg-emerald-500 text-zinc-950 border-emerald-500"
                : "bg-zinc-800 text-amber-400 border-zinc-700 hover:bg-zinc-700"
            }`}
          >
            {mode === "read" ? (
              <>
                <Edit3 className="h-3.5 w-3.5" /> Modifica
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" /> Leggi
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

      {mode === "read" && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-900/60 px-3 py-2 shrink-0">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsScrolling(!isScrolling)}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-black transition ${
                isScrolling
                  ? "bg-red-500 text-white"
                  : "bg-emerald-500 text-zinc-950 hover:bg-emerald-400"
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
              {songIndex + 1}. {activeSong.title}
            </span>
            {activeSong.musicalKey && activeSong.musicalKey !== "-" && (
              <span className="rounded bg-amber-500/15 px-2 py-0.5 font-bold text-amber-400">
                {activeSong.musicalKey}
              </span>
            )}
          </div>
        </div>
      )}
      {mode === "read" ? (
        <div
          ref={lyricsBoxRef}
          style={{ fontSize: `${fontSize}px`, lineHeight: 1.65 }}
          className={`rounded-2xl bg-zinc-950 border border-zinc-800 p-4 md:p-6 font-sans whitespace-pre-wrap overflow-y-auto ${
            isFullscreen ? "flex-1" : "h-[65vh]"
          }`}
        >
          {!activeSong.lyricsAndNotes || !activeSong.lyricsAndNotes.trim() ? (
            <div className="text-center py-12 space-y-3">
              <p className="text-sm text-zinc-500">
                Nessun testo o accordo inserito per questo brano.
              </p>
              <button
                onClick={() => setMode("edit")}
                className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-zinc-950"
              >
                Inserisci Testo e Accordi
              </button>
            </div>
          ) : (
            <div className="pb-48">
              {activeSong.instrumentNote && (
                <div className="mb-4 inline-flex items-center gap-1.5 rounded-lg bg-sky-500/15 border border-sky-500/30 px-3 py-1 text-xs font-semibold text-sky-300">
                  <Guitar className="h-3.5 w-3.5" /> {activeSong.instrumentNote}
                </div>
              )}

              {activeSong.lyricsAndNotes.split("\n").map((line, i) => {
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
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Tonalità</label>
              <input
                type="text"
                value={activeSong.musicalKey}
                onChange={(e) => handleUpdateSong({ musicalKey: e.target.value })}
                className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">BPM</label>
              <input
                type="number"
                value={activeSong.bpm}
                onChange={(e) =>
                  handleUpdateSong({ bpm: Number(e.target.value) || 120 })
                }
                className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                Note Strumento / Patch
              </label>
              <input
                type="text"
                placeholder="Es. Capotasto 2, Crunch..."
                value={activeSong.instrumentNote}
                onChange={(e) =>
                  handleUpdateSong({ instrumentNote: e.target.value })
                }
                className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm text-white"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold text-zinc-300">
                Testo, Accordi e Note Palco
              </label>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleAddCustomSection}
                  className="flex items-center gap-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 px-2.5 py-1 text-xs font-bold text-amber-300"
                >
                  <Tag className="h-3.5 w-3.5" /> + Aggiungi Sezione
                </button>

                <button
                  type="button"
                  onClick={handleAddStageNote}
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
                    onClick={() => insertTagAtCursor(`[${sec}]\n`)}
                    className="rounded-md bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 px-2 py-0.5 font-mono text-[11px] font-semibold text-zinc-300"
                  >
                    [{sec}]
                  </button>
                )
              )}
            </div>

            <textarea
              ref={textareaRef}
              rows={13}
              placeholder={"[INTRO - Am / G / F / E]\nScrivi qui testo e accordi...\n# Nota per il palco"}
              value={activeSong.lyricsAndNotes}
              onChange={(e) =>
                handleUpdateSong({ lyricsAndNotes: e.target.value })
              }
              className="w-full rounded-xl bg-zinc-950 border border-zinc-700 p-3 font-mono text-sm text-zinc-100"
            />
          </div>
        </div>
      )}
    </div>
  );
}
