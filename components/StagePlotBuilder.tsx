"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Plus,
  Trash2,
  Copy,
  Printer,
  SlidersHorizontal,
  Volume2,
  Headphones,
  Zap,
  GripHorizontal,
} from "lucide-react";
import { loadStoreData, saveStoreData } from "@/lib/storage";

export interface StageNode {
  id: string;
  label: string;
  role: "musician" | "monitor" | "iem" | "power";
  x: number;
  y: number;
}

export interface InputChannel {
  id: string;
  channelNum: number;
  source: string;
  micOrDi: string;
  phantom48v: boolean;
  notes: string;
}

export interface MonitorSend {
  id: string;
  auxName: string;
  targetNodeLabel: string;
  channelVolumes?: Record<string, number>; // channelId -> 0..100
  notes?: string;
}

export interface StageSetup {
  id: string;
  name: string;
  techContact: string;
  stageNotes: string;
  nodes: StageNode[];
  channels: InputChannel[];
  monitors: MonitorSend[];
}

const DEFAULT_SETUPS: StageSetup[] = [
  {
    id: "setup-master",
    name: "Setup Palco Principale",
    techContact: "",
    stageNotes: "",
    nodes: [
      { id: "n1", label: "Batteria", role: "musician", x: 50, y: 24 },
      { id: "n2", label: "Basso", role: "musician", x: 25, y: 38 },
      { id: "n3", label: "Chitarra", role: "musician", x: 75, y: 38 },
      { id: "n4", label: "Voce Lead", role: "musician", x: 50, y: 68 },
      { id: "n5", label: "Spia: Voce Lead", role: "monitor", x: 50, y: 84 },
      { id: "n7", label: "IEM: Batteria", role: "iem", x: 63, y: 24 },
      { id: "n6", label: "220V", role: "power", x: 18, y: 22 },
    ],
    channels: [],
    monitors: [],
  },
];

export default function StagePlotBuilder() {
  const [setups, setSetups] = useState<StageSetup[]>(DEFAULT_SETUPS);
  const [activeId, setActiveId] = useState<string>("setup-master");
  const [loaded, setLoaded] = useState<boolean>(false);
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
  const [selectedMonitorTarget, setSelectedMonitorTarget] = useState<string>("");
  const stageRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    loadStoreData<StageSetup[]>("stage_setups", DEFAULT_SETUPS).then((data) => {
      if (data && data.length > 0) {
        setSetups(data);
        setActiveId(data[0].id);
      }
      setLoaded(true);
    });
  }, []);

  const persistSetups = (updated: StageSetup[]) => {
    setSetups(updated);
    if (loaded) saveStoreData("stage_setups", updated);
  };

  const activeSetup = setups.find((s) => s.id === activeId) || setups[0];

  const musicianNodes = activeSetup.nodes.filter((n) => n.role === "musician");
  const stageMonitorNodes = activeSetup.nodes.filter(
    (n) => n.role === "monitor" || n.role === "iem"
  );

  const activeTarget =
    selectedMonitorTarget && musicianNodes.some((m) => m.label === selectedMonitorTarget)
      ? selectedMonitorTarget
      : musicianNodes[0]?.label || "";

  const updateCurrent = (patch: Partial<StageSetup>) => {
    const updated = setups.map((s) =>
      s.id === activeSetup.id ? { ...s, ...patch } : s
    );
    persistSetups(updated);
  };

  const handleCloneSetup = () => {
    const newName = prompt(
      "Nome del nuovo setup clonato (es. Club Piccolo 8 Canali):",
      `${activeSetup.name} (Ridotto)`
    );
    if (!newName || !newName.trim()) return;
    const cloned: StageSetup = {
      ...JSON.parse(JSON.stringify(activeSetup)),
      id: `setup-${Date.now()}`,
      name: newName.trim(),
    };
    const updated = [...setups, cloned];
    persistSetups(updated);
    setActiveId(cloned.id);
  };

  const handleDeleteSetup = () => {
    if (setups.length <= 1) return;
    if (!confirm(`Eliminare il setup "${activeSetup.name}"?`)) return;
    const updated = setups.filter((s) => s.id !== activeSetup.id);
    persistSetups(updated);
    setActiveId(updated[0].id);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingNodeId || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const x = Math.min(94, Math.max(6, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(92, Math.max(8, ((e.clientY - rect.top) / rect.height) * 100));

    updateCurrent({
      nodes: activeSetup.nodes.map((n) =>
        n.id === draggingNodeId ? { ...n, x: Math.round(x), y: Math.round(y) } : n
      ),
    });
  };

  const addMusicianOrPower = (role: "musician" | "power") => {
    const label =
      role === "power"
        ? "220V"
        : prompt("Nome musicista / strumento sul palco (es. Tastiere, Cori):");
    if (!label || !label.trim()) return;
    const newNode: StageNode = {
      id: `node-${Date.now()}`,
      label: label.trim(),
      role,
      x: 50,
      y: 45,
    };
    updateCurrent({ nodes: [...activeSetup.nodes, newNode] });
  };

  const addMonitorOrIem = (role: "monitor" | "iem") => {
    if (!activeTarget) {
      alert("Inserisci prima almeno un Musicista sulla mappa del palco!");
      return;
    }
    const targetNode = musicianNodes.find((m) => m.label === activeTarget);
    const prefix = role === "monitor" ? "Spia" : "IEM";
    const offsetX = role === "monitor" ? 0 : 11;
    const offsetY = role === "monitor" ? 13 : 0;

    const newNode: StageNode = {
      id: `node-${Date.now()}`,
      label: `${prefix}: ${activeTarget}`,
      role,
      x: Math.min(92, (targetNode?.x ?? 50) + offsetX),
      y: Math.min(90, (targetNode?.y ?? 50) + offsetY),
    };
    updateCurrent({ nodes: [...activeSetup.nodes, newNode] });
  };

  const removeNode = (id: string) => {
    updateCurrent({ nodes: activeSetup.nodes.filter((n) => n.id !== id) });
  };

  const addChannel = () => {
    const nextNum = activeSetup.channels.length + 1;
    const newCh: InputChannel = {
      id: `ch-${Date.now()}`,
      channelNum: nextNum,
      source: "",
      micOrDi: "",
      phantom48v: false,
      notes: "",
    };
    updateCurrent({ channels: [...activeSetup.channels, newCh] });
  };

  const updateChannel = (id: string, patch: Partial<InputChannel>) => {
    updateCurrent({
      channels: activeSetup.channels.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    });
  };

  const removeChannel = (id: string) => {
    const filtered = activeSetup.channels
      .filter((c) => c.id !== id)
      .map((c, idx) => ({ ...c, channelNum: idx + 1 }));
    updateCurrent({ channels: filtered });
  };

  const addMonitor = () => {
    const nextNum = activeSetup.monitors.length + 1;
    const alreadyAssigned = new Set(activeSetup.monitors.map((m) => m.targetNodeLabel));
    const nextUnassigned =
      stageMonitorNodes.find((n) => !alreadyAssigned.has(n.label)) ||
      stageMonitorNodes[0];

    const newMon: MonitorSend = {
      id: `mon-${Date.now()}`,
      auxName: `AUX ${nextNum}`,
      targetNodeLabel: nextUnassigned ? nextUnassigned.label : "",
      channelVolumes: {},
      notes: "",
    };
    updateCurrent({ monitors: [...activeSetup.monitors, newMon] });
  };

  const updateMonitor = (id: string, patch: Partial<MonitorSend>) => {
    updateCurrent({
      monitors: activeSetup.monitors.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    });
  };

  const removeMonitor = (id: string) => {
    const renumbered = activeSetup.monitors
      .filter((m) => m.id !== id)
      .map((m, idx) => ({ ...m, auxName: `AUX ${idx + 1}` }));
    updateCurrent({ monitors: renumbered });
  };

  const setAuxChannelVolume = (auxId: string, channelId: string, volume: number) => {
    const targetMon = activeSetup.monitors.find((m) => m.id === auxId);
    if (!targetMon) return;
    const updatedVols = { ...(targetMon.channelVolumes || {}), [channelId]: volume };
    updateMonitor(auxId, { channelVolumes: updatedVols });
  };

  return (
    <div className="space-y-5">
      {/* BARRA CONTROLLI SETUP & STAMPA PDF */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={activeSetup.id}
            onChange={(e) => setActiveId(e.target.value)}
            className="rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs sm:text-sm font-bold text-white"
          >
            {setups.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <button
            onClick={handleCloneSetup}
            className="flex items-center gap-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 px-3 py-2 text-xs font-semibold text-amber-400 border border-zinc-700"
          >
            <Copy className="h-3.5 w-3.5" /> Clona palco
          </button>

          {setups.length > 1 && (
            <button
              onClick={handleDeleteSetup}
              className="p-2 rounded-xl bg-zinc-800 hover:bg-red-500/20 text-zinc-400 hover:text-red-400 border border-zinc-700"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>

        <button
          onClick={() => window.print()}
          className="flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 px-3.5 py-2 text-xs font-black text-zinc-950 shadow-lg shadow-amber-500/10"
        >
          <Printer className="h-4 w-4" /> PDF FONICO
        </button>
      </div>

      {/* INTESTAZIONE SCHEDA TECNICA */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] text-zinc-400 mb-1">Nome Configurazione</label>
            <input
              type="text"
              value={activeSetup.name}
              onChange={(e) => updateCurrent({ name: e.target.value })}
              className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm font-bold text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] text-zinc-400 mb-1">Contatto Referente Tecnico</label>
            <input
              type="text"
              placeholder="Nome e Telefono referente band"
              value={activeSetup.techContact}
              onChange={(e) => updateCurrent({ techContact: e.target.value })}
              className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm text-white"
            />
          </div>
        </div>
        <div>
          <label className="block text-[11px] text-zinc-400 mb-1">Note Generali Palco & Corrente</label>
          <input
            type="text"
            placeholder="Es. Richieste prese 220V Schuko, pedana batteria..."
            value={activeSetup.stageNotes}
            onChange={(e) => updateCurrent({ stageNotes: e.target.value })}
            className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm text-zinc-200"
          />
        </div>
      </div>

      {/* PIANTA DEL PALCO DRAG & DROP */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <SlidersHorizontal className="h-4 w-4 text-amber-500" />
            Pianta Palco
          </div>

          <div className="no-print flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => addMusicianOrPower("musician")}
              className="flex items-center gap-1 rounded-lg bg-amber-500 hover:bg-amber-600 px-2.5 py-1.5 text-xs font-bold text-zinc-950"
            >
              <Plus className="h-3.5 w-3.5" /> Musicista
            </button>

            <button
              onClick={() => addMusicianOrPower("power")}
              className="flex items-center gap-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 px-2.5 py-1.5 text-xs font-semibold text-yellow-400 border border-zinc-700"
            >
              <Zap className="h-3.5 w-3.5" /> 220V
            </button>

            <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-zinc-950 border border-zinc-700 px-2 py-1">
              <select
                value={activeTarget}
                onChange={(e) => setSelectedMonitorTarget(e.target.value)}
                className="rounded-lg bg-zinc-900 border border-zinc-700 px-2 py-1 text-xs font-bold text-white"
              >
                {musicianNodes.length === 0 ? (
                  <option value="">Nessun musicista</option>
                ) : (
                  musicianNodes.map((m) => (
                    <option key={m.id} value={m.label}>
                      {m.label}
                    </option>
                  ))
                )}
              </select>

              <button
                onClick={() => addMonitorOrIem("monitor")}
                className="flex items-center gap-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 px-2 py-1 text-xs font-semibold text-sky-300"
              >
                <Volume2 className="h-3.5 w-3.5" /> + Spia
              </button>

              <button
                onClick={() => addMonitorOrIem("iem")}
                className="flex items-center gap-1 rounded-lg bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/40 px-2 py-1 text-xs font-semibold text-purple-300"
              >
                <Headphones className="h-3.5 w-3.5" /> + In-Ear
              </button>
            </div>
          </div>
        </div>

        {/* AREA PALCO */}
        <div
          ref={stageRef}
          onPointerMove={handlePointerMove}
          onPointerUp={() => setDraggingNodeId(null)}
          onPointerLeave={() => setDraggingNodeId(null)}
          className="relative h-72 md:h-96 w-full rounded-xl border-2 border-dashed border-zinc-700 bg-zinc-950 overflow-hidden touch-none select-none"
        >
          <span className="absolute top-2 left-3 text-[10px] font-bold uppercase tracking-widest text-zinc-600">
            FONDO PALCO
          </span>
          <span className="absolute bottom-2 inset-x-0 text-center text-[10px] font-black uppercase tracking-widest text-amber-500/70">
            ▼ FRONTE PALCO / PUBBLICO ▼
          </span>

          {activeSetup.nodes.map((node) => {
            const styleByRole =
              node.role === "musician"
                ? "bg-amber-500 text-zinc-950 border-amber-300 font-bold"
                : node.role === "monitor"
                ? "bg-sky-500/20 text-sky-300 border-sky-500 font-semibold"
                : node.role === "iem"
                ? "bg-purple-500/20 text-purple-300 border-purple-500 font-semibold"
                : "bg-yellow-500/20 text-yellow-300 border-yellow-500 font-mono font-bold";

            return (
              <div
                key={node.id}
                onPointerDown={() => setDraggingNodeId(node.id)}
                style={{ left: `${node.x}%`, top: `${node.y}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] sm:text-xs shadow-lg cursor-grab active:cursor-grabbing ${styleByRole}`}
              >
                <GripHorizontal className="h-3 w-3 opacity-60 no-print" />
                <span className="whitespace-nowrap">{node.label}</span>
                <button
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => removeNode(node.id)}
                  className="no-print ml-1 opacity-60 hover:opacity-100"
                >
                  ×
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* TABELLA INPUT LIST (CANALI MIXER) */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">
            Input List ({activeSetup.channels.length} Canali)
          </h3>
          <button
            onClick={addChannel}
            className="no-print flex items-center gap-1 rounded-lg bg-amber-500 hover:bg-amber-600 px-3 py-1.5 text-xs font-bold text-zinc-950"
          >
            <Plus className="h-3.5 w-3.5" /> Aggiungi Canale
          </button>
        </div>

        {activeSetup.channels.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-950/60 p-5 text-center text-xs text-zinc-500">
            Input List vuota. Inserisci i canali qui e appariranno subito come fader nelle Linee Aux sotto.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-800 text-zinc-400">
                  <th className="py-2 pr-2 w-10">CH</th>
                  <th className="py-2 px-1.5">Strumento</th>
                  <th className="py-2 px-1.5">Mic / DI</th>
                  <th className="py-2 px-1 text-center w-12">+48V</th>
                  <th className="py-2 px-1.5">Note</th>
                  <th className="py-2 pl-1 w-7 no-print"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {activeSetup.channels.map((ch) => (
                  <tr key={ch.id}>
                    <td className="py-2 pr-2 font-mono font-black text-amber-500">
                      {ch.channelNum}
                    </td>
                    <td className="py-1.5 px-1">
                      <input
                        type="text"
                        placeholder="es. Cassa, Voce..."
                        value={ch.source}
                        onChange={(e) => updateChannel(ch.id, { source: e.target.value })}
                        className="w-full min-w-[110px] rounded-lg bg-zinc-950 border border-zinc-800 px-2 py-1.5 text-white"
                      />
                    </td>
                    <td className="py-1.5 px-1">
                      <input
                        type="text"
                        placeholder="es. SM57, DI..."
                        value={ch.micOrDi}
                        onChange={(e) => updateChannel(ch.id, { micOrDi: e.target.value })}
                        className="w-full min-w-[100px] rounded-lg bg-zinc-950 border border-zinc-800 px-2 py-1.5 text-zinc-200"
                      />
                    </td>
                    <td className="py-1.5 px-1 text-center">
                      <input
                        type="checkbox"
                        checked={ch.phantom48v}
                        onChange={(e) => updateChannel(ch.id, { phantom48v: e.target.checked })}
                        className="h-4 w-4 accent-amber-500"
                      />
                    </td>
                    <td className="py-1.5 px-1">
                      <input
                        type="text"
                        placeholder="Note..."
                        value={ch.notes}
                        onChange={(e) => updateChannel(ch.id, { notes: e.target.value })}
                        className="w-full min-w-[90px] rounded-lg bg-zinc-950 border border-zinc-800 px-2 py-1.5 text-zinc-300"
                      />
                    </td>
                    <td className="py-1.5 pl-1 no-print">
                      <button
                        onClick={() => removeChannel(ch.id)}
                        className="p-1 text-zinc-500 hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* SEZIONE LINEE AUX: MINI-MIXER DIRECT TOUCH */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-white">
              Linee Aux & Volumi Spie ({activeSetup.monitors.length})
            </h3>
            <p className="text-[11px] text-zinc-400">
              Alza la barra degli strumenti che vuoi sentire in ogni spia (0% = muto)
            </p>
          </div>
          <button
            onClick={addMonitor}
            className="no-print flex items-center gap-1 rounded-lg bg-sky-500 hover:bg-sky-600 px-3 py-1.5 text-xs font-black text-zinc-950"
          >
            <Plus className="h-3.5 w-3.5" /> Aggiungi AUX
          </button>
        </div>

        {activeSetup.monitors.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-950/60 p-5 text-center text-xs text-zinc-500">
            Nessuna linea Aux configurata. Tocca &quot;+ Aggiungi AUX&quot;.
          </div>
        ) : (
          <div className="space-y-3">
            {activeSetup.monitors.map((mon) => {
              const targetValue = mon.targetNodeLabel || "";
              const existsOnStage = stageMonitorNodes.some(
                (n) => n.label === targetValue
              );
              const namedChannels = activeSetup.channels.filter(
                (c) => c.source.trim() !== ""
              );
              const vols = mon.channelVolumes || {};

              return (
                <div
                  key={mon.id}
                  className="rounded-xl bg-zinc-950 border border-zinc-800 p-3 space-y-3 text-xs"
                >
                  {/* INTESTAZIONE CARD AUX */}
                  <div className="flex items-center gap-2">
                    <span className="shrink-0 rounded-lg bg-sky-500/15 border border-sky-500/40 px-2.5 py-1.5 font-mono font-black text-sky-400">
                      {mon.auxName}
                    </span>

                    <select
                      value={targetValue}
                      onChange={(e) =>
                        updateMonitor(mon.id, { targetNodeLabel: e.target.value })
                      }
                      className="min-w-0 flex-1 rounded-lg bg-zinc-900 border border-zinc-700 px-2.5 py-1.5 font-bold text-white"
                    >
                      <option value="">-- Assegna Spia / IEM --</option>
                      {!existsOnStage && targetValue && (
                        <option value={targetValue}>{targetValue}</option>
                      )}
                      {stageMonitorNodes.map((n) => (
                        <option key={n.id} value={n.label}>
                          {n.label}
                        </option>
                      ))}
                    </select>

                    <button
                      onClick={() => removeMonitor(mon.id)}
                      className="no-print shrink-0 p-1.5 text-zinc-500 hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {/* MINI-FADER DIRETTI PER OGNI STRUMENTO DELLA INPUT LIST */}
                  {namedChannels.length === 0 ? (
                    <p className="text-[11px] text-zinc-500 italic px-1">
                      Inserisci gli strumenti nella Input List sopra per regolare i volumi qui.
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                      {namedChannels.map((ch) => {
                        const val = vols[ch.id] ?? 0;
                        const isActive = val > 0;
                        return (
                          <div
                            key={ch.id}
                            className={`rounded-lg border px-2.5 py-1.5 transition-colors ${
                              isActive
                                ? "bg-zinc-900 border-amber-500/40"
                                : "bg-zinc-900/40 border-zinc-800/80 opacity-75"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1 text-[11px] mb-1">
                              <span
                                className={`truncate font-semibold ${
                                  isActive ? "text-white" : "text-zinc-400"
                                }`}
                              >
                                {ch.source}
                              </span>
                              <span
                                className={`shrink-0 font-mono text-[10px] font-bold ${
                                  isActive ? "text-amber-400" : "text-zinc-600"
                                }`}
                              >
                                {val === 0 ? "OFF" : `${val}%`}
                              </span>
                            </div>

                            <input
                              type="range"
                              min={0}
                              max={100}
                              step={5}
                              value={val}
                              onChange={(e) =>
                                setAuxChannelVolume(
                                  mon.id,
                                  ch.id,
                                  Number(e.target.value)
                                )
                              }
                              className="block w-full accent-amber-500 cursor-pointer h-1.5 bg-zinc-800 rounded-lg"
                            />
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* NOTE EXTRA LINEA AUX */}
                  <input
                    type="text"
                    placeholder="Note linea (es. Click, Riverbero voce...)"
                    value={mon.notes || ""}
                    onChange={(e) => updateMonitor(mon.id, { notes: e.target.value })}
                    className="w-full rounded-lg bg-zinc-900/70 border border-zinc-800 px-2.5 py-1.5 text-[11px] text-zinc-300"
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

