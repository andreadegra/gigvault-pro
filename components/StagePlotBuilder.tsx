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
  User,
  Mic,
  ChevronDown,
  ChevronUp,
  Search,
  Maximize2,
  Minimize2,
  MapPin,
  ListOrdered,
} from "lucide-react";
import { loadStoreData, saveStoreData } from "@/lib/storage";

export type InstrumentIconType =
  | "auto"
  | "drums"
  | "percussion"
  | "bass"
  | "electric"
  | "acoustic"
  | "keys"
  | "vocals"
  | "brass"
  | "strings"
  | "person";

export interface StageNode {
  id: string;
  label: string;
  role: "musician" | "monitor" | "iem" | "power";
  icon?: InstrumentIconType;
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
  channelVolumes?: Record<string, number>;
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
const INSTRUMENT_CATEGORIES: {
  key: Exclude<InstrumentIconType, "auto">;
  label: string;
  defaultName: string;
}[] = [
  { key: "drums", label: "Batteria", defaultName: "Batteria" },
  { key: "percussion", label: "Percussioni", defaultName: "Percussioni" },
  { key: "bass", label: "Basso", defaultName: "Basso" },
  { key: "electric", label: "Chitarra Elettrica", defaultName: "Chitarra Elettrica" },
  { key: "acoustic", label: "Chitarra Acustica", defaultName: "Chitarra Acustica" },
  { key: "keys", label: "Tastiere / Piano", defaultName: "Tastiere" },
  { key: "vocals", label: "Voce / Cori", defaultName: "Voce" },
  { key: "brass", label: "Fiati / Sax / Tromba", defaultName: "Fiati" },
  { key: "strings", label: "Violini / Archi", defaultName: "Violino" },
  { key: "person", label: "Altro Musicista", defaultName: "Musicista" },
];

function resolveInstrumentType(node: StageNode): Exclude<InstrumentIconType, "auto"> {
  if (node.icon && node.icon !== "auto") return node.icon;
  const t = node.label.toLowerCase();
  if (t.includes("perc") || t.includes("conga") || t.includes("bongo") || t.includes("cajon") || t.includes("timb")) return "percussion";
  if (t.includes("batt") || t.includes("drum")) return "drums";
  if (t.includes("bass")) return "bass";
  if (t.includes("acust") || t.includes("class") || t.includes("nylon") || t.includes("acoustic")) return "acoustic";
  if (t.includes("chit") || t.includes("elettr") || t.includes("guitar")) return "electric";
  if (t.includes("tast") || t.includes("pian") || t.includes("synth") || t.includes("key") || t.includes("org")) return "keys";
  if (t.includes("voc") || t.includes("vox") || t.includes("cor") || t.includes("cant") || t.includes("mic")) return "vocals";
  if (t.includes("fiat") || t.includes("sax") || t.includes("tromb") || t.includes("clar") || t.includes("flaut") || t.includes("otton")) return "brass";
  if (t.includes("viol") || t.includes("cello") || t.includes("arch") || t.includes("contrab")) return "strings";
  return "person";
}

function InstrumentGlyph({ type, className = "h-4 w-4" }: { type: Exclude<InstrumentIconType, "auto">; className?: string }) {
  switch (type) {
    case "drums":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={className}>
          <circle cx="12" cy="14" r="6" />
          <path d="M3 7h6M15 7h6M6 7v5M18 7v5M9 20l-2 2M15 20l2 2" strokeLinecap="round" />
        </svg>
      );
    case "percussion":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={className}>
          <path d="M5 6h5l-1 13H6L5 6zM14 8h5l-1 11h-3L14 8z" strokeLinejoin="round" />
          <ellipse cx="7.5" cy="6" rx="2.5" ry="1.2" />
          <ellipse cx="16.5" cy="8" rx="2.5" ry="1.2" />
        </svg>
      );
    case "bass":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M20.5 2.5l1 1-2.5 2.5-1-1 2.5-2.5z" />
          <path d="M18.5 4.5L12 11" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M12.5 10.5c-1.8-1-4-.5-5.5 1-2 2-2.5 5.2-.8 6.9 1.7 1.7 4.9 1.2 6.9-.8 1.5-1.5 2-3.7 1-5.5l-1.6-1.6z" />
          <circle cx="9.2" cy="15.2" r="1.1" fill="white" fillOpacity="0.85" />
        </svg>
      );
    case "electric":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M19.5 3l1.5 1.5-2 2-1.5-1.5 2-2z" />
          <path d="M18 5l-5.5 5.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M12.5 10.5l-1.8-1.2-2.2 2.2 1.1 1.6c-1.6.5-3.2 1.8-4 3.4-.8 1.6-.2 3.4 1.1 4.4 1.3 1 3.2.8 4.5-.5 1.3-1.3 1.9-2.9 2.1-4.5l1.6 1.1 2.2-2.2-1.2-1.8-3.4-2.5z" />
        </svg>
      );
    case "acoustic":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M18.5 3.5l2 2-1.8 1.8-2-2 1.8-1.8z" />
          <path d="M17.2 5.2L12.5 10" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M12.8 9.6c-1.3-.6-2.9-.3-3.9.7-.8.8-1.1 1.8-1 2.8-1.2.1-2.3.6-3.2 1.5-1.8 1.8-1.9 4.5-.2 6.2 1.7 1.7 4.4 1.6 6.2-.2.9-.9 1.4-2 1.5-3.2 1 .1 2-.2 2.8-1 1-1 1.3-2.6.7-3.9l-2.9-2.9z" />
          <circle cx="9.6" cy="14.8" r="1.6" fill="#09090b" />
        </svg>
      );
    case "keys":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
          <rect x="2.5" y="5" width="19" height="14" rx="2" />
          <path d="M7.2 5v14M12 5v14M16.8 5v14" />
          <path d="M5.8 5v7.5h2.8V5M10.6 5v7.5h2.8V5M15.4 5v7.5h2.8V5" fill="currentColor" />
        </svg>
      );
    case "vocals":
      return <Mic className={className} />;
    case "brass":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M3 10.5h9l6.5-4.5v12L12 13.5H3v-3z" />
          <path d="M2 9v6M8 13.5v3.5h4v-3.5" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        </svg>
      );
    case "strings":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M19 3l2 2-1.5 1.5-2-2L19 3z" />
          <path d="M17.8 4.8L13 9.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M13 9.2c-1.4-.7-3-.3-4 .7-.7.7-1 1.6-.9 2.5-1 .1-2 .5-2.8 1.3-1.6 1.6-1.7 4.1-.2 5.6 1.5 1.5 4 1.4 5.6-.2.8-.8 1.2-1.8 1.3-2.8.9.1 1.8-.2 2.5-.9 1-1 1.4-2.6.7-4L13 9.2z" />
          <path d="M4 20L20 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    default:
      return <User className={className} />;
  }
}

function renderStageIcon(node: StageNode, className = "h-4 w-4") {
  if (node.role === "monitor") return <Volume2 className={className} />;
  if (node.role === "iem") return <Headphones className={className} />;
  if (node.role === "power") return <Zap className={className} />;
  return <InstrumentGlyph type={resolveInstrumentType(node)} className={className} />;
}

const DEFAULT_SETUPS: StageSetup[] = [
  {
    id: "setup-master",
    name: "Setup Palco Principale",
    techContact: "",
    stageNotes: "",
    nodes: [
      { id: "n1", label: "Batteria", role: "musician", icon: "drums", x: 50, y: 24 },
      { id: "n2", label: "Basso", role: "musician", icon: "bass", x: 24, y: 38 },
      { id: "n3", label: "Chitarra Elettrica", role: "musician", icon: "electric", x: 76, y: 38 },
      { id: "n8", label: "Chitarra Acustica", role: "musician", icon: "acoustic", x: 68, y: 56 },
      { id: "n4", label: "Voce Lead", role: "musician", icon: "vocals", x: 50, y: 68 },
      { id: "n5", label: "Spia Front", role: "monitor", x: 50, y: 84 },
      { id: "n7", label: "IEM Batteria", role: "iem", x: 65, y: 24 },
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
  const [activeTab, setActiveTab] = useState<"map" | "channels" | "aux">("map");

  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [expandedStage, setExpandedStage] = useState<boolean>(false);

  const [addingMusician, setAddingMusician] = useState<boolean>(false);
  const [newCategory, setNewCategory] = useState<Exclude<InstrumentIconType, "auto">>("drums");
  const [newLabel, setNewLabel] = useState<string>("");

  const [openAuxIds, setOpenAuxIds] = useState<Record<string, boolean>>({});
  const [auxSearch, setAuxSearch] = useState<Record<string, string>>({});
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

  const getNodeShortCode = (node: StageNode) => {
    const sameRoleNodes = activeSetup.nodes.filter((n) => n.role === node.role);
    const idx = sameRoleNodes.findIndex((n) => n.id === node.id) + 1;
    if (node.role === "musician") return `${idx}`;
    if (node.role === "monitor") return `S${idx}`;
    if (node.role === "iem") return `I${idx}`;
    return "";
  };

  const stageMonitorNodes = activeSetup.nodes.filter(
    (n) => n.role === "monitor" || n.role === "iem"
  );

  const selectedNode = activeSetup.nodes.find((n) => n.id === selectedNodeId) || null;

  const updateCurrent = (patch: Partial<StageSetup>) => {
    const updated = setups.map((s) =>
      s.id === activeSetup.id ? { ...s, ...patch } : s
    );
    persistSetups(updated);
  };

  const updateNode = (id: string, patch: Partial<StageNode>) => {
    updateCurrent({
      nodes: activeSetup.nodes.map((n) => (n.id === id ? { ...n, ...patch } : n)),
    });
  };
  const getNextFreeCoordinates = (existingNodes: StageNode[]) => {
    const slots = [
      { x: 35, y: 45 },
      { x: 65, y: 45 },
      { x: 50, y: 52 },
      { x: 25, y: 58 },
      { x: 75, y: 58 },
      { x: 40, y: 34 },
      { x: 60, y: 34 },
      { x: 35, y: 72 },
      { x: 65, y: 72 },
      { x: 20, y: 45 },
      { x: 80, y: 45 },
      { x: 50, y: 38 },
    ];

    for (const slot of slots) {
      const occupied = existingNodes.some(
        (n) => Math.abs(n.x - slot.x) < 10 && Math.abs(n.y - slot.y) < 10
      );
      if (!occupied) return slot;
    }

    const idx = existingNodes.length;
    return {
      x: 20 + ((idx * 17) % 60),
      y: 25 + ((idx * 13) % 55),
    };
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
    const x = Math.min(95, Math.max(5, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(93, Math.max(7, ((e.clientY - rect.top) / rect.height) * 100));

    updateCurrent({
      nodes: activeSetup.nodes.map((n) =>
        n.id === draggingNodeId ? { ...n, x: Math.round(x), y: Math.round(y) } : n
      ),
    });
  };
  const confirmAddMusician = () => {
    const catObj = INSTRUMENT_CATEGORIES.find((c) => c.key === newCategory);
    const finalLabel = newLabel.trim() || catObj?.defaultName || "Strumento";
    const pos = getNextFreeCoordinates(activeSetup.nodes);

    const newNode: StageNode = {
      id: `node-${Date.now()}`,
      label: finalLabel,
      role: "musician",
      icon: newCategory,
      x: pos.x,
      y: pos.y,
    };

    updateCurrent({ nodes: [...activeSetup.nodes, newNode] });
    setSelectedNodeId(newNode.id);
    setNewLabel("");
    setAddingMusician(false);
  };

  const addStageElement = (role: "monitor" | "iem" | "power") => {
    const promptsByRole: Record<"monitor" | "iem" | "power", string> = {
      monitor: "Nome spia da palco (es. Spia Front SX, Spia Fiati):",
      iem: "Nome sistema In-Ear (es. IEM Batteria, IEM Cori):",
      power: "",
    };
    const label = role === "power" ? "220V" : prompt(promptsByRole[role]);
    if (!label || !label.trim()) return;

    const pos = getNextFreeCoordinates(activeSetup.nodes);
    const newNode: StageNode = {
      id: `node-${Date.now()}`,
      label: label.trim(),
      role,
      x: pos.x,
      y: pos.y,
    };
    updateCurrent({ nodes: [...activeSetup.nodes, newNode] });
    setSelectedNodeId(newNode.id);
  };

  const removeNode = (id: string) => {
    if (selectedNodeId === id) setSelectedNodeId(null);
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

    const newId = `mon-${Date.now()}`;
    const newMon: MonitorSend = {
      id: newId,
      auxName: `AUX ${nextNum}`,
      targetNodeLabel: nextUnassigned ? nextUnassigned.label : "",
      channelVolumes: {},
      notes: "",
    };
    updateCurrent({ monitors: [...activeSetup.monitors, newMon] });
    setOpenAuxIds((prev) => ({ ...prev, [newId]: true }));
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

  const toggleAuxOpen = (id: string) => {
    setOpenAuxIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-4 pb-20">
      {/* BARRA CONTROLLI SETUP */}
      <div className="no-print flex items-center gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3">
        <select
          value={activeSetup.id}
          onChange={(e) => setActiveId(e.target.value)}
          className="min-w-0 flex-1 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs sm:text-sm font-bold text-white"
        >
          {setups.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>

        <button
          onClick={handleCloneSetup}
          className="shrink-0 flex items-center gap-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 px-3 py-2 text-xs font-semibold text-amber-400 border border-zinc-700"
        >
          <Copy className="h-3.5 w-3.5" /> Clona
        </button>

        {setups.length > 1 && (
          <button
            onClick={handleDeleteSetup}
            className="shrink-0 p-2 rounded-xl bg-zinc-800 hover:bg-red-500/20 text-zinc-400 hover:text-red-400 border border-zinc-700"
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

      {/* BARRA DI NAVIGAZIONE A SCHEDE (MAPPA / INPUT LIST / AUX LIST) */}
      <div className="no-print grid grid-cols-3 gap-1.5 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-1.5">
        <button
          onClick={() => setActiveTab("map")}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 px-2 text-xs font-bold transition ${
            activeTab === "map"
              ? "bg-amber-500 text-zinc-950 shadow"
              : "text-zinc-400 hover:text-white hover:bg-zinc-800/70"
          }`}
        >
          <MapPin className="h-3.5 w-3.5 shrink-0" />
          <span>Mappa ({activeSetup.nodes.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("channels")}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 px-2 text-xs font-bold transition ${
            activeTab === "channels"
              ? "bg-amber-500 text-zinc-950 shadow"
              : "text-zinc-400 hover:text-white hover:bg-zinc-800/70"
          }`}
        >
          <ListOrdered className="h-3.5 w-3.5 shrink-0" />
          <span>Input ({activeSetup.channels.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("aux")}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 px-2 text-xs font-bold transition ${
            activeTab === "aux"
              ? "bg-sky-500 text-zinc-950 shadow"
              : "text-zinc-400 hover:text-white hover:bg-zinc-800/70"
          }`}
        >
          <Volume2 className="h-3.5 w-3.5 shrink-0" />
          <span>Aux ({activeSetup.monitors.length})</span>
        </button>
      </div>
      {/* SEZIONE 1: PIANTA DEL PALCO (VISIBILE SE TAB === "map" O IN STAMPA PDF) */}
      <div
        className={`rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-3 ${
          activeTab === "map" ? "block" : "hidden print:block"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <SlidersHorizontal className="h-4 w-4 text-amber-500" />
            Pianta Palco ({activeSetup.nodes.length})
          </div>

          <div className="no-print flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setAddingMusician(!addingMusician)}
              className="flex items-center gap-1 rounded-lg bg-amber-500 hover:bg-amber-600 px-2.5 py-1.5 text-xs font-bold text-zinc-950"
            >
              <Plus className="h-3.5 w-3.5" /> Strumento / Voce
            </button>

            <button
              onClick={() => addStageElement("monitor")}
              className="flex items-center gap-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 px-2.5 py-1.5 text-xs font-semibold text-sky-300"
            >
              <Volume2 className="h-3.5 w-3.5" /> + Spia
            </button>

            <button
              onClick={() => addStageElement("iem")}
              className="flex items-center gap-1 rounded-lg bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/40 px-2.5 py-1.5 text-xs font-semibold text-purple-300"
            >
              <Headphones className="h-3.5 w-3.5" /> + In-Ear
            </button>

            <button
              onClick={() => addStageElement("power")}
              className="flex items-center gap-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 px-2.5 py-1.5 text-xs font-semibold text-yellow-400 border border-zinc-700"
            >
              <Zap className="h-3.5 w-3.5" /> 220V
            </button>

            <button
              onClick={() => setExpandedStage(!expandedStage)}
              title="Allarga / Riduci area palco"
              className="flex items-center gap-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 px-2 py-1.5 text-xs text-zinc-300 border border-zinc-700"
            >
              {expandedStage ? (
                <Minimize2 className="h-3.5 w-3.5" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* BARRA INSERIMENTO CON TENDINA CATEGORIA + NOME PERSONALIZZATO */}
        {addingMusician && (
          <div className="no-print flex flex-wrap items-center gap-2 rounded-xl bg-zinc-950 border border-amber-500/40 p-2.5 text-xs">
            <select
              value={newCategory}
              onChange={(e) => {
                const cat = e.target.value as Exclude<InstrumentIconType, "auto">;
                setNewCategory(cat);
              }}
              className="rounded-lg bg-zinc-900 border border-zinc-700 px-2.5 py-1.5 font-bold text-amber-400"
            >
              {INSTRUMENT_CATEGORIES.map((cat) => (
                <option key={cat.key} value={cat.key}>
                  {cat.label}
                </option>
              ))}
            </select>

            <input
              type="text"
              placeholder={`Etichetta (es. ${
                INSTRUMENT_CATEGORIES.find((c) => c.key === newCategory)?.defaultName || "Voce"
              }, Vox Drum...)`}
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && confirmAddMusician()}
              className="min-w-[160px] flex-1 rounded-lg bg-zinc-900 border border-zinc-700 px-2.5 py-1.5 text-white"
            />

            <button
              onClick={confirmAddMusician}
              className="rounded-lg bg-amber-500 hover:bg-amber-600 px-3 py-1.5 font-black text-zinc-950"
            >
              Aggiungi al Palco
            </button>

            <button
              onClick={() => setAddingMusician(false)}
              className="rounded-lg bg-zinc-800 px-2.5 py-1.5 text-zinc-400 hover:text-white"
            >
              Annulla
            </button>
          </div>
        )}
        {/* AREA PALCO CON ICONE STRUMENTI */}
        <div
          ref={stageRef}
          onPointerMove={handlePointerMove}
          onPointerUp={() => setDraggingNodeId(null)}
          onPointerLeave={() => setDraggingNodeId(null)}
          className={`relative w-full rounded-xl border-2 border-dashed border-zinc-700 bg-zinc-950 overflow-hidden touch-none select-none transition-all ${
            expandedStage ? "h-[480px] md:h-[600px]" : "h-72 md:h-96"
          }`}
        >
          <span className="absolute top-2 left-3 text-[10px] font-bold uppercase tracking-widest text-zinc-600">
            FONDO PALCO
          </span>

          {selectedNode && (
            <span className="no-print absolute top-2 right-3 rounded-md bg-zinc-900/95 border border-zinc-700 px-2 py-0.5 text-[11px] font-bold text-white shadow">
              {getNodeShortCode(selectedNode) && `[${getNodeShortCode(selectedNode)}] `}
              {selectedNode.label}
            </span>
          )}

          <span className="absolute bottom-2 inset-x-0 text-center text-[10px] font-black uppercase tracking-widest text-amber-500/70">
            ▼ FRONTE PALCO / PUBBLICO ▼
          </span>

          {activeSetup.nodes.map((node) => {
            const shortCode = getNodeShortCode(node);
            const isSelected = selectedNodeId === node.id;
            const styleByRole =
              node.role === "musician"
                ? "bg-amber-500 text-zinc-950 border-amber-200 font-black"
                : node.role === "monitor"
                ? "bg-sky-500/25 text-sky-300 border-sky-400 font-bold"
                : node.role === "iem"
                ? "bg-purple-500/25 text-purple-300 border-purple-400 font-bold"
                : "bg-yellow-500/25 text-yellow-300 border-yellow-400 font-bold";

            return (
              <div
                key={node.id}
                title={node.label}
                onPointerDown={() => {
                  setDraggingNodeId(node.id);
                  setSelectedNodeId(node.id);
                }}
                style={{ left: `${node.x}%`, top: `${node.y}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center gap-1 rounded-full border-2 px-2.5 py-1.5 text-[11px] shadow-lg cursor-grab active:cursor-grabbing ${styleByRole} ${
                  isSelected ? "ring-2 ring-white scale-110 z-10" : ""
                }`}
              >
                {renderStageIcon(node, "h-4 w-4")}
                {shortCode && <span className="font-mono text-[10px]">{shortCode}</span>}
              </div>
            );
          })}
        </div>

        {/* BARRA MODIFICA RAPIDA ELEMENTO SELEZIONATO */}
        {selectedNode && selectedNode.role === "musician" && (
          <div className="no-print flex flex-wrap items-center gap-2 rounded-xl bg-zinc-950 border border-zinc-800 p-2 text-[11px]">
            <span className="text-zinc-400 font-semibold">Modifica selezionato:</span>
            <select
              value={resolveInstrumentType(selectedNode)}
              onChange={(e) =>
                updateNode(selectedNode.id, {
                  icon: e.target.value as Exclude<InstrumentIconType, "auto">,
                })
              }
              className="rounded-lg bg-zinc-900 border border-zinc-700 px-2 py-1 font-bold text-amber-400"
            >
              {INSTRUMENT_CATEGORIES.map((cat) => (
                <option key={cat.key} value={cat.key}>
                  {cat.label}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={selectedNode.label}
              onChange={(e) => updateNode(selectedNode.id, { label: e.target.value })}
              className="min-w-[140px] flex-1 rounded-lg bg-zinc-900 border border-zinc-700 px-2.5 py-1 font-semibold text-white"
            />
          </div>
        )}

        {/* LEGENDA SIMBOLI PALCO */}
        {activeSetup.nodes.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5 pt-1">
            {activeSetup.nodes.map((node) => {
              const shortCode = getNodeShortCode(node);
              const isSelected = selectedNodeId === node.id;
              const badgeColor =
                node.role === "musician"
                  ? "bg-amber-500 text-zinc-950"
                  : node.role === "monitor"
                  ? "bg-sky-500/25 text-sky-300 border border-sky-500/50"
                  : node.role === "iem"
                  ? "bg-purple-500/25 text-purple-300 border border-purple-500/50"
                  : "bg-yellow-500/25 text-yellow-300 border border-yellow-500/50";

              return (
                <div
                  key={node.id}
                  onClick={() => setSelectedNodeId(node.id)}
                  className={`flex items-center justify-between gap-1.5 rounded-lg border px-2 py-1 text-[11px] cursor-pointer ${
                    isSelected
                      ? "bg-zinc-900 border-amber-500/60"
                      : "bg-zinc-950 border-zinc-800"
                  }`}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={`shrink-0 inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold ${badgeColor}`}
                    >
                      {renderStageIcon(node, "h-3.5 w-3.5")}
                      {shortCode && <span>{shortCode}</span>}
                    </span>
                    <span className="truncate font-semibold text-zinc-200">
                      {node.label}
                    </span>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      removeNode(node.id);
                    }}
                    className="no-print shrink-0 text-zinc-500 hover:text-red-400 px-1"
                  >
                    ×
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
      {/* SEZIONE 2: CHANNEL INPUT LIST (VISIBILE SE TAB === "channels" O IN STAMPA PDF) */}
      <div
        className={`rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-3 ${
          activeTab === "channels" ? "block" : "hidden print:block"
        }`}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">
            Channel Input List ({activeSetup.channels.length} Canali)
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
            Input List vuota. Aggiungi i canali qui e gestisci i volumi nella scheda Aux List.
          </div>
        ) : (
          <>
            {/* VISTA MOBILE */}
            <div className="md:hidden space-y-2 no-print">
              {activeSetup.channels.map((ch) => (
                <div
                  key={ch.id}
                  className="rounded-xl bg-zinc-950 border border-zinc-800 p-2.5 space-y-2 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span className="w-9 shrink-0 text-center rounded bg-amber-500/15 py-1 font-mono font-black text-amber-500">
                      {ch.channelNum}
                    </span>
                    <input
                      type="text"
                      placeholder="Strumento (es. Cassa, Voce...)"
                      value={ch.source}
                      onChange={(e) => updateChannel(ch.id, { source: e.target.value })}
                      className="min-w-0 flex-1 rounded-lg bg-zinc-900 border border-zinc-700 px-2.5 py-1.5 font-semibold text-white"
                    />
                    <label className="flex items-center gap-1 shrink-0 text-[11px] text-zinc-400">
                      <input
                        type="checkbox"
                        checked={ch.phantom48v}
                        onChange={(e) => updateChannel(ch.id, { phantom48v: e.target.checked })}
                        className="h-4 w-4 accent-amber-500"
                      />
                      48V
                    </label>
                    <button
                      onClick={() => removeChannel(ch.id)}
                      className="p-1 text-zinc-500 hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pl-11">
                    <input
                      type="text"
                      placeholder="Mic / DI (es. SM57)"
                      value={ch.micOrDi}
                      onChange={(e) => updateChannel(ch.id, { micOrDi: e.target.value })}
                      className="rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-1 text-[11px] text-zinc-200"
                    />
                    <input
                      type="text"
                      placeholder="Note / Asta"
                      value={ch.notes}
                      onChange={(e) => updateChannel(ch.id, { notes: e.target.value })}
                      className="rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-1 text-[11px] text-zinc-300"
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* VISTA DESKTOP & STAMPA PDF */}
            <div className="hidden md:block print:block overflow-x-auto">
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
                          placeholder="es. Cassa, Voce..."
                          value={ch.source}
                          onChange={(e) => updateChannel(ch.id, { source: e.target.value })}
                          className="w-full rounded-lg bg-zinc-950 border border-zinc-800 px-2.5 py-1.5 text-white"
                        />
                      </td>
                      <td className="py-1.5 px-1">
                        <input
                          type="text"
                          placeholder="es. SM57, DI..."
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
                          placeholder="Note..."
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
          </>
        )}
      </div>
      {/* SEZIONE 3: AUX LIST (VISIBILE SE TAB === "aux" O IN STAMPA PDF) */}
      <div
        className={`rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-3 ${
          activeTab === "aux" ? "block" : "hidden print:block"
        }`}
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-white">
              Aux List & Volumi Spie ({activeSetup.monitors.length})
            </h3>
            <p className="text-[11px] text-zinc-400">
              Tocca una linea Aux per regolare i volumi (solo quelli &gt; 0% vanno nel PDF)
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
          <div className="space-y-2.5">
            {activeSetup.monitors.map((mon) => {
              const targetValue = mon.targetNodeLabel || "";
              const existsOnStage = stageMonitorNodes.some(
                (n) => n.label === targetValue
              );
              const namedChannels = activeSetup.channels.filter(
                (c) => c.source.trim() !== ""
              );
              const vols = mon.channelVolumes || {};
              const activeChannels = namedChannels.filter(
                (ch) => (vols[ch.id] ?? 0) > 0
              );
              const isOpen = !!openAuxIds[mon.id];
              const query = (auxSearch[mon.id] || "").toLowerCase().trim();
              const filteredChannels = namedChannels.filter(
                (ch) =>
                  ch.source.toLowerCase().includes(query) ||
                  String(ch.channelNum) === query
              );
              return (
                <div
                  key={mon.id}
                  className="rounded-xl bg-zinc-950 border border-zinc-800 p-3 space-y-2.5 text-xs"
                >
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
                      onClick={() => toggleAuxOpen(mon.id)}
                      className="no-print shrink-0 flex items-center gap-1 rounded-lg bg-zinc-900 border border-zinc-700 px-2.5 py-1.5 text-[11px] font-semibold text-amber-400"
                    >
                      <span>Volumi ({activeChannels.length})</span>
                      {isOpen ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </button>

                    <button
                      onClick={() => removeMonitor(mon.id)}
                      className="no-print shrink-0 p-1.5 text-zinc-500 hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {activeChannels.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {activeChannels.map((ch) => (
                        <span
                          key={ch.id}
                          className="rounded-md bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 text-[11px] font-medium text-amber-300"
                        >
                          {ch.source}: <strong>{vols[ch.id]}%</strong>
                        </span>
                      ))}
                    </div>
                  )}

                  {isOpen && (
                    <div className="no-print pt-2 border-t border-zinc-800/80 space-y-2.5">
                      {namedChannels.length > 6 && (
                        <div className="relative">
                          <Search className="h-3.5 w-3.5 text-zinc-500 absolute left-2.5 top-2" />
                          <input
                            type="text"
                            placeholder="Filtra tra i canali (es. Voce, Cassa, 12)..."
                            value={auxSearch[mon.id] || ""}
                            onChange={(e) =>
                              setAuxSearch({ ...auxSearch, [mon.id]: e.target.value })
                            }
                            className="w-full rounded-lg bg-zinc-900 border border-zinc-800 pl-8 pr-3 py-1.5 text-xs text-white"
                          />
                        </div>
                      )}

                      {filteredChannels.length === 0 ? (
                        <p className="text-[11px] text-zinc-500 italic">
                          Nessuno strumento trovato. Inserisci prima i canali nella scheda Input.
                        </p>
                      ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-64 overflow-y-auto pr-1">
                          {filteredChannels.map((ch) => {
                            const val = vols[ch.id] ?? 0;
                            const isActive = val > 0;
                            return (
                              <div
                                key={ch.id}
                                className={`rounded-lg border px-2.5 py-1.5 ${
                                  isActive
                                    ? "bg-zinc-900 border-amber-500/40"
                                    : "bg-zinc-900/40 border-zinc-800/80 opacity-75"
                                }`}
                              >
                                <div className="flex items-center justify-between gap-1 text-[11px] mb-1">
                                  <span className="truncate font-semibold text-zinc-200">
                                    <span className="text-zinc-500 font-mono mr-1">
                                      {ch.channelNum}.
                                    </span>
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
                    </div>
                  )}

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

      {/* PULSANTE FLOTTANTE PDF FONICO SEMPRE A PORTATA DI POLLICE */}
      <button
        onClick={() => window.print()}
        className="no-print fixed bottom-20 right-4 md:bottom-6 md:right-6 z-40 flex items-center gap-2 rounded-full bg-amber-500 hover:bg-amber-400 active:scale-95 px-4 py-3 text-xs font-black text-zinc-950 shadow-xl shadow-black/60 border border-amber-300/60 transition"
      >
        <Printer className="h-4 w-4" />
        <span>PDF FONICO</span>
      </button>
    </div>
  );
}

      </div>
    </div>
  );
}
