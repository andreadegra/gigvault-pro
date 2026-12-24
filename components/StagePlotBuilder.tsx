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
  recipient: string;
  type: "Wedge (Spia)" | "In-Ear Monitor (IEM)" | "Wedge + IEM";
  mixRequest: string;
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
    name: "Master Band Completa (12 Ch)",
    techContact: "Referente Tecnico Band — Tel: +39 333 0000000",
    stageNotes: "Richieste 3 prese 220V Schuko sul palco (Front, Chitarra, Batteria).",
    nodes: [
      { id: "n1", label: "Batteria", role: "musician", x: 50, y: 24 },
      { id: "n2", label: "Basso", role: "musician", x: 25, y: 38 },
      { id: "n3", label: "Chitarra", role: "musician", x: 75, y: 38 },
      { id: "n4", label: "Voce Lead", role: "musician", x: 50, y: 68 },
      { id: "n5", label: "Spia: Voce Lead", role: "monitor", x: 50, y: 84 },
      { id: "n7", label: "IEM: Batteria", role: "iem", x: 63, y: 24 },
      { id: "n6", label: "220V", role: "power", x: 18, y: 22 },
    ],
    channels: [
      { id: "c1", channelNum: 1, source: "Cassa (Kick)", micOrDi: "Beta 52 / D6", phantom48v: false, notes: "" },
      { id: "c2", channelNum: 2, source: "Rullante (Snare)", micOrDi: "SM57", phantom48v: false, notes: "" },
      { id: "c3", channelNum: 3, source: "Overhead L/R", micOrDi: "Condensatori", phantom48v: true, notes: "Coppia stereo" },
      { id: "c4", channelNum: 4, source: "Basso Elettrico", micOrDi: "DI Box Attiva", phantom48v: true, notes: "Pre-EQ" },
      { id: "c5", channelNum: 5, source: "Chitarra Elettrica", micOrDi: "SM57 su coni", phantom48v: false, notes: "" },
      { id: "c6", channelNum: 6, source: "Voce Lead", micOrDi: "SM58 / Beta 58", phantom48v: false, notes: "Asta giraffa" },
    ],
    monitors: [
      { id: "m1", auxName: "AUX 1", recipient: "Spia: Voce Lead", type: "Wedge (Spia)", mixRequest: "Voce alta, Chitarra, un po' di Cassa" },
      { id: "m2", auxName: "AUX 2", recipient: "IEM: Batteria", type: "In-Ear Monitor (IEM)", mixRequest: "Click + Basso + Voce guida" },
    ],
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

  // Musicisti presenti sulla mappa
  const musicianNodes = activeSetup.nodes.filter((n) => n.role === "musician");
  // Spie e IEM già posizionati sulla mappa (es. "IEM: Batteria", "Spia: Voce Lead")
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
      source: "Nuovo Strumento",
      micOrDi: "SM57 / DI",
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

  // Quando aggiungi una linea Aux, pesca il primo monitor/IEM della mappa non ancora assegnato
  const addMonitor = () => {
    const nextAux = activeSetup.monitors.length + 1;
    const alreadyAssigned = new Set(activeSetup.monitors.map((m) => m.recipient));
    const nextUnassigned =
      stageMonitorNodes.find((n) => !alreadyAssigned.has(n.label)) ||
      stageMonitorNodes[0];

    const defaultRecipient = nextUnassigned ? nextUnassigned.label : "Spia: Voce Lead";
    const defaultType: MonitorSend["type"] =
      nextUnassigned?.role === "iem" || defaultRecipient.startsWith("IEM:")
        ? "In-Ear Monitor (IEM)"
        : "Wedge (Spia)";

    const newMon: MonitorSend = {
      id: `mon-${Date.now()}`,
      auxName: `AUX ${nextAux}`,
      recipient: defaultRecipient,
      type: defaultType,
      mixRequest: "Voce + Strumento proprio",
    };
    updateCurrent({ monitors: [...activeSetup.monitors, newMon] });
  };

  const updateMonitor = (id: string, patch: Partial<MonitorSend>) => {
    updateCurrent({
      monitors: activeSetup.monitors.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    });
  };

  const removeMonitor = (id: string) => {
    updateCurrent({ monitors: activeSetup.monitors.filter((m) => m.id !== id) });
  };
  return (
    <div className="space-y-6">
      {/* BARRA CONTROLLI SETUP & STAMPA PDF */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={activeSetup.id}
            onChange={(e) => setActiveId(e.target.value)}
            className="rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2 text-sm font-bold text-white"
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
            <Copy className="h-3.5 w-3.5" /> Clona per altro palco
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
          className="flex items-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-600 px-4 py-2.5 text-xs font-black text-zinc-950 shadow-lg shadow-amber-500/10"
        >
          <Printer className="h-4 w-4" /> STAMPA / SALVA PDF FONICO
        </button>
      </div>

      {/* INTESTAZIONE SCHEDA TECNICA */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Nome Configurazione</label>
            <input
              type="text"
              value={activeSetup.name}
              onChange={(e) => updateCurrent({ name: e.target.value })}
              className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm font-bold text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Contatto Referente Tecnico</label>
            <input
              type="text"
              value={activeSetup.techContact}
              onChange={(e) => updateCurrent({ techContact: e.target.value })}
              className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm text-white"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs text-zinc-400 mb-1">Note Generali Palco & Corrente</label>
          <input
            type="text"
            value={activeSetup.stageNotes}
            onChange={(e) => updateCurrent({ stageNotes: e.target.value })}
            className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm text-zinc-200"
          />
        </div>
      </div>

      {/* PIANTA DEL PALCO DRAG & DROP */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <SlidersHorizontal className="h-4 w-4 text-amber-500" />
            Pianta Palco
          </div>

          <div className="no-print flex flex-wrap items-center gap-2">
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

            <div className="flex items-center gap-1.5 rounded-xl bg-zinc-950 border border-zinc-700 px-2 py-1">
              <span className="text-[11px] text-zinc-400 pl-1">Assegna a:</span>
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
          className="relative h-80 md:h-96 w-full rounded-xl border-2 border-dashed border-zinc-700 bg-zinc-950 overflow-hidden touch-none select-none"
        >
          <span className="absolute top-2 left-3 text-[10px] font-bold uppercase tracking-widest text-zinc-600">
            FONDO PALCO (BACKLINE)
          </span>
          <span className="absolute bottom-2 inset-x-0 text-center text-[11px] font-black uppercase tracking-widest text-amber-500/70">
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
                className={`absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs shadow-lg cursor-grab active:cursor-grabbing ${styleByRole}`}
              >
                <GripHorizontal className="h-3.5 w-3.5 opacity-60 no-print" />
                <span>{node.label}</span>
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
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-3">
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

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-800 text-zinc-400">
                <th className="py-2 pr-2 w-12">CH</th>
                <th className="py-2 px-2">Strumento / Sorgente</th>
                <th className="py-2 px-2">Microfono / DI</th>
                <th className="py-2 px-2 text-center w-16">+48V</th>
                <th className="py-2 px-2">Note / Asta</th>
                <th className="py-2 pl-2 w-8 no-print"></th>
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
                      value={ch.source}
                      onChange={(e) => updateChannel(ch.id, { source: e.target.value })}
                      className="w-full rounded-lg bg-zinc-950 border border-zinc-800 px-2.5 py-1.5 text-white"
                    />
                  </td>
                  <td className="py-1.5 px-1">
                    <input
                      type="text"
                      value={ch.micOrDi}
                      onChange={(e) => updateChannel(ch.id, { micOrDi: e.target.value })}
                      className="w-full rounded-lg bg-zinc-950 border border-zinc-800 px-2.5 py-1.5 text-zinc-200"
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
                      value={ch.notes}
                      onChange={(e) => updateChannel(ch.id, { notes: e.target.value })}
                      className="w-full rounded-lg bg-zinc-950 border border-zinc-800 px-2.5 py-1.5 text-zinc-300"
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
      </div>

      {/* TABELLA MONITOR MIX / SPIA / IEM */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">
            Monitor Mix & In-Ear ({activeSetup.monitors.length} Linee)
          </h3>
          <button
            onClick={addMonitor}
            className="no-print flex items-center gap-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 px-3 py-1.5 text-xs font-bold text-sky-400 border border-zinc-700"
          >
            <Plus className="h-3.5 w-3.5" /> Aggiungi Linea Aux
          </button>
        </div>

        <div className="space-y-2">
          {activeSetup.monitors.map((mon) => {
            const existsOnStage = stageMonitorNodes.some(
              (n) => n.label === mon.recipient
            );

            return (
              <div
                key={mon.id}
                className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center rounded-xl bg-zinc-950 border border-zinc-800 p-2.5 text-xs"
              >
                <input
                  type="text"
                  value={mon.auxName}
                  onChange={(e) => updateMonitor(mon.id, { auxName: e.target.value })}
                  className="md:col-span-2 rounded-lg bg-zinc-900 border border-zinc-700 px-2.5 py-1.5 font-mono font-bold text-sky-400"
                />
                <select
                  value={mon.recipient}
                  onChange={(e) => {
                    const chosenLabel = e.target.value;
                    const chosenNode = stageMonitorNodes.find(
                      (n) => n.label === chosenLabel
                    );
                    const autoType: MonitorSend["type"] =
                      chosenNode?.role === "iem" || chosenLabel.startsWith("IEM:")
                        ? "In-Ear Monitor (IEM)"
                        : "Wedge (Spia)";
                    updateMonitor(mon.id, {
                      recipient: chosenLabel,
                      type: autoType,
                    });
                  }}
                  className="md:col-span-3 rounded-lg bg-zinc-900 border border-zinc-700 px-2.5 py-1.5 font-semibold text-white"
                >
                  {!existsOnStage && mon.recipient && (
                    <option value={mon.recipient}>{mon.recipient}</option>
                  )}
                  {stageMonitorNodes.map((n) => (
                    <option key={n.id} value={n.label}>
                      {n.label}
                    </option>
                  ))}
                </select>
                <select
                  value={mon.type}
                  onChange={(e) =>
                    updateMonitor(mon.id, {
                      type: e.target.value as MonitorSend["type"],
                    })
                  }
                  className="md:col-span-3 rounded-lg bg-zinc-900 border border-zinc-700 px-2 py-1.5 text-zinc-200"
                >
                  <option value="Wedge (Spia)">Wedge (Spia)</option>
                  <option value="In-Ear Monitor (IEM)">In-Ear Monitor (IEM)</option>
                  <option value="Wedge + IEM">Wedge + IEM</option>
                </select>
                <input
                  type="text"
                  value={mon.mixRequest}
                  onChange={(e) => updateMonitor(mon.id, { mixRequest: e.target.value })}
                  className="md:col-span-3 rounded-lg bg-zinc-900 border border-zinc-700 px-2.5 py-1.5 text-zinc-300"
                />
                <div className="md:col-span-1 flex justify-end no-print">
                  <button
                    onClick={() => removeMonitor(mon.id)}
                    className="p-1 text-zinc-500 hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
