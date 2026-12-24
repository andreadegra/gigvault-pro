"use client";

import React, { useState, useRef } from "react";
import { loadStoreData, saveStoreData, clearAllStoreData } from "@/lib/storage";
import {
  ListMusic,
  Timer,
  LayoutGrid,
  Calculator,
  Package,
  Mail,
  Upload,
  Trash2,
  Disc3,
} from "lucide-react";
import SetlistManager from "@/components/SetlistManager";
import StageTools from "@/components/StageTools";
import StagePlotBuilder from "@/components/StagePlotBuilder";
import GigSplitCalculator from "@/components/GigSplitCalculator";
import GearVault from "@/components/GearVault";
import { loadStoreData, saveStoreData } from "@/lib/storage";

type TabId = "setlist" | "tools" | "stageplot" | "gigsplit" | "vault";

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
  const [activeTab, setActiveTab] = useState<TabId>("setlist");
  const [activeSetlistId, setActiveSetlistId] = useState<string>("default-1");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const navItems: {
    id: TabId;
    label: string;
    shortLabel: string;
    icon: React.ElementType;
  }[] = [
    { id: "setlist", label: "Setlist", shortLabel: "Setlist", icon: ListMusic },
    { id: "tools", label: "Click & Tuner", shortLabel: "Click", icon: Timer },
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


    try {
      localStorage.clear();
      sessionStorage.clear();

      for (const key of ALL_STORE_KEYS) {
        await saveStoreData(key, null);
      }

      const knownDbs = ["keyval-store", "gigvault-db", "GigVaultDB", "localforage"];
      if ("databases" in indexedDB) {
        const dbs = await indexedDB.databases();
        for (const db of dbs) {
          if (db.name && !knownDbs.includes(db.name)) {
            knownDbs.push(db.name);
          }
        }
      }
      for (const dbName of knownDbs) {
        indexedDB.deleteDatabase(dbName);
      }
    } catch (err) {
      console.error("Errore durante il reset:", err);
    }

    setTimeout(() => {
      window.location.href = window.location.pathname;
    }, 300);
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
          <div className="flex items-center gap-2.5 px-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500 text-zinc-950 shadow-lg shadow-amber-500/20">
              <Disc3 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-black tracking-tight text-white leading-none">
                GigVault <span className="text-amber-500">PRO</span>
              </h1>
              <p className="text-[11px] text-zinc-400 mt-1">
                Valigetta digitale per il live
              </p>
            </div>
          </div>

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
                      ? "bg-amber-500 text-zinc-950 shadow-md shadow-amber-500/20"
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
              className="flex items-center justify-center gap-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 px-2.5 py-2 text-xs font-bold text-amber-300 transition"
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
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500 text-zinc-950">
            <Disc3 className="h-4 w-4" />
          </div>
          <span className="text-sm font-black tracking-tight text-white">
            GigVault <span className="text-amber-500">PRO</span>
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={exportFullBackup}
            title="Invia Backup via Mail"
            className="flex items-center gap-1 rounded-lg bg-amber-500/15 border border-amber-500/40 px-2.5 py-1.5 text-[11px] font-bold text-amber-300"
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
        <div className="grid grid-cols-5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center py-2.5 text-[10px] font-medium transition-colors ${
                  isActive ? "text-amber-500 font-bold" : "text-zinc-400 hover:text-zinc-200"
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
