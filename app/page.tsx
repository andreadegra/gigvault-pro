"use client";

import React, { useState, useRef } from "react";
import {
  Home as HomeIcon,
  ListMusic,
  Wrench,
  LayoutGrid,
  Calculator,
  Package,
  Mail,
  Upload,
  Trash2,
  Disc3,
  ArrowRight,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import SetlistManager from "@/components/SetlistManager";
import StageTools from "@/components/StageTools";
import StagePlotBuilder from "@/components/StagePlotBuilder";
import GigSplitCalculator from "@/components/GigSplitCalculator";
import GearVault from "@/components/GearVault";
import { loadStoreData, saveStoreData, clearAllStoreData } from "@/lib/storage";

type TabId = "home" | "setlist" | "tools" | "stageplot" | "gigsplit" | "vault";

const ALL_STORE_KEYS = [
  "setlists",
  "activeSetlistId",
  "stageplot",
  "stagePlot",
  "stage_plot",
  "stageplot_items",
  "stageplot_elements",
  "stageplot_notes",
  "gear",
  "gearVault",
  "gear_vault",
  "gear_items",
  "gigsplit",
  "gigSplit",
  "gig_split",
  "gigsplit_data",
];

export default function Home() {
  const [activeTab, setActiveTab] = useState<TabId>("home");
  const [activeSetlistId, setActiveSetlistId] = useState<string>("default-1");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const navItems: {
    id: TabId;
    label: string;
    shortLabel: string;
    icon: React.ElementType;
  }[] = [
    { id: "home", label: "Home", shortLabel: "Home", icon: HomeIcon },
    { id: "setlist", label: "Setlist", shortLabel: "Setlist", icon: ListMusic },
    { id: "tools", label: "Utility", shortLabel: "Utility", icon: Wrench },
    { id: "stageplot", label: "Stage Plot", shortLabel: "Palco", icon: LayoutGrid },
    { id: "gigsplit", label: "Pro GigSplit", shortLabel: "Split", icon: Calculator },
    { id: "vault", label: "Gear Vault", shortLabel: "Gear", icon: Package },
  ];

  const exportFullBackup = async () => {
    try {
      const storeDump: Record<string, unknown> = {};
      for (const key of ALL_STORE_KEYS) {
        const val = await loadStoreData(key, null);
        if (val !== null && val !== undefined) {
          storeDump[key] = val;
        }
      }
      const localDump: Record<string, string> = {};
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k) localDump[k] = localStorage.getItem(k) || "";
      }

      const payload = {
        app: "GigVault PRO",
        exportedAt: new Date().toISOString(),
        store: storeDump,
        localStorage: localDump,
      };

      const jsonStr = JSON.stringify(payload, null, 2);
      const blob = new Blob([jsonStr], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const dateStr = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `gigvault-backup-${dateStr}.json`;
      a.click();
      URL.revokeObjectURL(url);

      const subject = encodeURIComponent(`GigVault PRO Backup (${dateStr})`);
      const body = encodeURIComponent(
        `In allegato il file di backup JSON scaricato (gigvault-backup-${dateStr}.json).\nAllega il file scaricato a questa email per conservarlo o condividerlo con la band.`
      );
      window.open(`mailto:?subject=${subject}&body=${body}`, "_blank");
    } catch (e) {
      alert("Errore durante l'esportazione del backup.");
      console.error(e);
    }
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (parsed.store && typeof parsed.store === "object") {
        for (const [k, v] of Object.entries(parsed.store)) {
          await saveStoreData(k, v);
        }
      }
      if (parsed.localStorage && typeof parsed.localStorage === "object") {
        for (const [k, v] of Object.entries(parsed.localStorage)) {
          if (typeof v === "string") localStorage.setItem(k, v);
        }
      }
      alert("Backup importato con successo! L'app verrà ricaricata.");
      window.location.reload();
    } catch (err) {
      alert("File JSON non valido o danneggiato.");
      console.error(err);
    } finally {
      e.target.value = "";
    }
  };

  const handleResetAll = async () => {
    const firstCheck = window.confirm(
      "⚠️ ATTENZIONE: Stai per cancellare TUTTE le scalette, i testi, la mappa palco, i conti GigSplit e l'inventario.\n\nSei sicuro di voler procedere?"
    );
    if (!firstCheck) return;

    const secondCheck = window.prompt(
      "🛑 SECONDA CONFERMA DI SICUREZZA:\nQuesta operazione è irreversibile.\n\nScrivi CANCELLA in maiuscolo per resettare completamente l'app:"
    );
    if (secondCheck?.trim().toUpperCase() !== "CANCELLA") {
      alert("Operazione annullata. Nessun dato è stato eliminato.");
      return;
    }

    await clearAllStoreData();
    window.location.href = window.location.pathname;
  };
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col">
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleImportBackup}
        className="hidden"
      />

      {/* Sidebar Desktop */}
      <aside className="no-print hidden md:fixed md:inset-y-0 md:left-0 md:flex md:w-64 md:flex-col border-r border-zinc-800/80 bg-zinc-950 p-4 justify-between z-30">
        <div className="space-y-6">
          <button
            onClick={() => setActiveTab("home")}
            className="flex items-center gap-2.5 px-2 text-left group"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-400 text-zinc-950 shadow-lg shadow-emerald-400/20 group-hover:scale-105 transition">
              <Disc3 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-black tracking-tight text-white leading-none">
                GigVault <span className="text-emerald-400">PRO</span>
              </h1>
              <p className="text-[11px] text-zinc-400 mt-1">
                Valigetta digitale per il live
              </p>
            </div>
          </button>

          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-bold transition-all ${
                    isActive
                      ? "bg-emerald-400 text-zinc-950 shadow-md shadow-emerald-400/20"
                      : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-zinc-800/80 pt-4 space-y-2">
          <p className="px-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
            Backup & Sync (JSON)
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              onClick={exportFullBackup}
              className="flex items-center justify-center gap-1.5 rounded-lg bg-emerald-400/15 hover:bg-emerald-400/25 border border-emerald-400/40 px-2.5 py-2 text-xs font-bold text-emerald-300 transition"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>Invia Mail</span>
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center justify-center gap-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 px-2.5 py-2 text-xs font-semibold text-zinc-300 transition"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Importa</span>
            </button>
          </div>
          <button
            type="button"
            onClick={handleResetAll}
            className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 px-3 py-1.5 text-[11px] font-bold text-red-400 transition"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Cancella Tutto (Reset)</span>
          </button>
        </div>
      </aside>

      {/* Header Mobile */}
      <header className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-zinc-800/80 bg-zinc-950/95 backdrop-blur px-4 py-3 md:hidden">
        <button
          onClick={() => setActiveTab("home")}
          className="flex items-center gap-2"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-400 text-zinc-950">
            <Disc3 className="h-4 w-4" />
          </div>
          <span className="text-sm font-black tracking-tight text-white">
            GigVault <span className="text-emerald-400">PRO</span>
          </span>
        </button>
        <div className="flex items-center gap-1.5">
          <button
            onClick={exportFullBackup}
            title="Invia Backup via Mail"
            className="flex items-center gap-1 rounded-lg bg-emerald-400/15 border border-emerald-400/40 px-2.5 py-1.5 text-[11px] font-bold text-emerald-300"
          >
            <Mail className="h-3.5 w-3.5" />
            <span>Invia</span>
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            title="Importa Backup"
            className="flex items-center gap-1 rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-1.5 text-[11px] font-medium text-zinc-300"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Importa</span>
          </button>
          <button
            onClick={handleResetAll}
            title="Cancella tutto e resetta l'app"
            className="flex items-center gap-1 rounded-lg bg-red-500/10 border border-red-500/30 px-2.5 py-1.5 text-[11px] font-bold text-red-400 hover:bg-red-500/20"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>
      <main className="flex-1 pb-24 md:pb-8 md:pl-64 print:pl-0 print:pb-0">
        <div className="mx-auto max-w-6xl p-4 md:p-8">
          {activeTab === "home" && (
            <div className="space-y-8">
              {/* Hero Banner */}
              <div className="relative overflow-hidden rounded-3xl border border-emerald-400/25 bg-gradient-to-br from-zinc-900 via-zinc-900 to-emerald-950/40 p-6 md:p-10 shadow-2xl">
                <div className="max-w-2xl space-y-4">
                  <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3.5 py-1 text-xs font-bold text-emerald-300">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>SUITE LIVE ALL-IN-ONE • 100% OFFLINE</span>
                  </div>
                  <h2 className="text-3xl md:text-4xl font-black tracking-tight text-white leading-tight">
                    Tutto ciò che serve alla tua band,{" "}
                    <span className="text-emerald-400">pronto sul palco.</span>
                  </h2>
                  <p className="text-sm md:text-base text-zinc-300 leading-relaxed">
                    Gestisci scalette con click integrato e testi a scorrimento, disegna la scheda tecnica per il fonico, accorda gli strumenti e dividi i cachet a fine serata — anche senza connessione internet.
                  </p>
                  <div className="pt-2 flex flex-wrap items-center gap-3">
                    <button
                      onClick={() => setActiveTab("setlist")}
                      className="flex items-center gap-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 px-5 py-3 text-sm font-black text-zinc-950 shadow-lg shadow-emerald-400/20 transition"
                    >
                      <span>Apri Scaletta Live</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => setActiveTab("stageplot")}
                      className="flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900/80 hover:bg-zinc-800 px-5 py-3 text-sm font-bold text-zinc-200 transition"
                    >
                      <span>Crea Mappa Palco</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Griglia Moduli */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  {
                    id: "setlist" as TabId,
                    title: "Setlist & Testi Live",
                    desc: "Scalette illimitate, click batterista per ogni brano, auto-scroll e stampa PDF.",
                    icon: ListMusic,
                  },
                  {
                    id: "tools" as TabId,
                    title: "Utility Palco",
                    desc: "Metronomo di precisione e accordatore cromatico sempre a portata di mano.",
                    icon: Wrench,
                  },
                  {
                    id: "stageplot" as TabId,
                    title: "Stage Plot & Input List",
                    desc: "Pianta palco interattiva con spie, IEM, 220V e scheda PDF pronta per il fonico.",
                    icon: LayoutGrid,
                  },
                  {
                    id: "gigsplit" as TabId,
                    title: "Pro GigSplit",
                    desc: "Calcolo trasparente di spese viaggio, rimborsi e ripartizione cachet band.",
                    icon: Calculator,
                  },
                  {
                    id: "vault" as TabId,
                    title: "Gear Vault",
                    desc: "Inventario strumentazione con numeri di serie, valore assicurativo e note.",
                    icon: Package,
                  },
                ].map((card) => {
                  const Icon = card.icon;
                  return (
                    <button
                      key={card.id}
                      onClick={() => setActiveTab(card.id)}
                      className="group text-left rounded-2xl border border-zinc-800/90 bg-zinc-900/50 hover:bg-zinc-900 hover:border-emerald-400/40 p-5 transition-all flex flex-col justify-between space-y-4"
                    >
                      <div className="space-y-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-400/15 border border-emerald-400/30 text-emerald-300 group-hover:bg-emerald-400 group-hover:text-zinc-950 transition">
                          <Icon className="h-5 w-5" />
                        </div>
                        <h3 className="text-base font-black text-white group-hover:text-emerald-300 transition">
                          {card.title}
                        </h3>
                        <p className="text-xs text-zinc-400 leading-relaxed">
                          {card.desc}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 text-xs font-bold text-emerald-400">
                        <span>Apri modulo</span>
                        <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Barra Punti di Forza */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-4 text-xs text-zinc-300">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>Funziona senza Wi-Fi o rete dati sul palco</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>Esportazione PDF pulita per scaletta e fonico</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>Backup istantaneo via email per tutta la band</span>
                </div>
              </div>
            </div>
          )}

          {activeTab === "setlist" && (
            <SetlistManager
              activeSetlistId={activeSetlistId}
              onChangeSetlistId={setActiveSetlistId}
            />
          )}
          {activeTab === "tools" && <StageTools />}
          {activeTab === "stageplot" && <StagePlotBuilder />}
          {activeTab === "gigsplit" && <GigSplitCalculator />}
          {activeTab === "vault" && <GearVault />}
        </div>
      </main>

      <nav className="no-print fixed bottom-0 inset-x-0 z-30 border-t border-zinc-800 bg-zinc-950/95 backdrop-blur md:hidden">
        <div className="grid grid-cols-6">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center py-2.5 text-[10px] font-medium transition-colors ${
                  isActive ? "text-emerald-400 font-bold" : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Icon className={`h-5 w-5 mb-1 ${isActive ? "stroke-[2.5]" : ""}`} />
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
