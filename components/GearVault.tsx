"use client";

import React, { useState, useEffect } from "react";
import {
  Plus,
  Trash2,
  Package,
  Search,
  ShieldCheck,
  Hash,
  Euro,
  CheckCircle2,
  AlertCircle,
  FileWarning,
  CheckSquare,
  Square,
} from "lucide-react";
import { loadStoreData, saveStoreData } from "@/lib/storage";

export interface GearItem {
  id: string;
  name: string;
  category:
    | "Strumenti"
    | "Amplificatori"
    | "Effetti"
    | "Microfoni & IEM"
    | "Accessori & Cavi";
  serialNumber: string;
  estimatedValue: number;
  notes: string;
  packed: boolean;
}

const CATEGORIES: GearItem["category"][] = [
  "Strumenti",
  "Amplificatori",
  "Effetti",
  "Microfoni & IEM",
  "Accessori & Cavi",
];

const TEXTS = {
  it: {
    intro:
      "Archivia strumenti, numeri di serie, checklist carico furgone e genera il report denuncia furto.",
    closeForm: "Chiudi Modulo",
    addGear: "Aggiungi Strumento",
    exportSelected: "Esporta Furto",
    reportTheft: "Report Furto / Assic.",
    formTitle: "+ Registra Nuovo Articolo nel Vault",
    lblName: "Nome Strumento / Modello *",
    phName: "Es. Fender Stratocaster American Pro II",
    lblCat: "Categoria",
    lblVal: "Valore Stimato (€)",
    lblSn: "Numero di Serie (S/N)",
    phSn: "Es. US22048912",
    lblNotes: "Segni Particolari / Custodia / Note",
    phNotes: "Es. Custodia rigida nera, graffio sul retro",
    cancel: "Annulla",
    save: "Salva nel Vault",
    statItems: "Articoli",
    statLoaded: "Caricati",
    statValue: "Valore Tot.",
    searchPh: "Cerca strumento, seriale o nota...",
    allCats: "Tutte le categorie",
    theftHint1: "Spunta uno o più articoli per esportare un",
    theftHintHighlight: "Report Furto / Assicurazione",
    theftHint2: "mirato (oppure esporta subito l'intero inventario).",
    emptyTitle: "Il tuo Gear Vault è vuoto",
    noFilterTitle: "Nessun articolo trovato con questi filtri",
    emptySub:
      "Premi 'Aggiungi Strumento' in alto per registrare strumenti, pedaliere e numeri di serie.",
    noFilterSub: "Prova a cambiare categoria o parola chiave.",
    packedYes: "Caricato ✓",
    packedNo: "Da caricare",
    catLabels: {
      Strumenti: "Strumenti",
      Amplificatori: "Amplificatori",
      Effetti: "Effetti",
      "Microfoni & IEM": "Microfoni & IEM",
      "Accessori & Cavi": "Accessori & Cavi",
    },
  },
  en: {
    intro:
      "Catalog instruments, serial numbers, van load-out checklist and export theft/insurance reports.",
    closeForm: "Close Form",
    addGear: "Add Gear",
    exportSelected: "Export Theft",
    reportTheft: "Theft / Insurance Report",
    formTitle: "+ Register New Item in Vault",
    lblName: "Instrument / Model Name *",
    phName: "E.g. Fender Stratocaster American Pro II",
    lblCat: "Category",
    lblVal: "Estimated Value (€)",
    lblSn: "Serial Number (S/N)",
    phSn: "E.g. US22048912",
    lblNotes: "Distinguishing Marks / Case / Notes",
    phNotes: "E.g. Black hardcase, scratch on back",
    cancel: "Cancel",
    save: "Save to Vault",
    statItems: "Items",
    statLoaded: "Loaded",
    statValue: "Total Value",
    searchPh: "Search gear, serial or note...",
    allCats: "All categories",
    theftHint1: "Check one or more items to export a targeted",
    theftHintHighlight: "Theft / Insurance Report",
    theftHint2: "(or export the entire inventory right away).",
    emptyTitle: "Your Gear Vault is empty",
    noFilterTitle: "No gear found matching these filters",
    emptySub:
      "Tap 'Add Gear' above to register instruments, pedalboards and serial numbers.",
    noFilterSub: "Try changing category or search keyword.",
    packedYes: "Loaded ✓",
    packedNo: "To load",
    catLabels: {
      Strumenti: "Instruments",
      Amplificatori: "Amplifiers",
      Effetti: "Effects",
      "Microfoni & IEM": "Mics & IEM",
      "Accessori & Cavi": "Accessories & Cables",
    },
  },
};

export default function GearVault({ lang = "it" }: { lang?: "it" | "en" }) {
  const t = TEXTS[lang];
  const [items, setItems] = useState<GearItem[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("Tutte");
  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedForTheft, setSelectedForTheft] = useState<string[]>([]);

  const [name, setName] = useState("");
  const [category, setCategory] = useState<GearItem["category"]>("Strumenti");
  const [serialNumber, setSerialNumber] = useState("");
  const [estimatedValue, setEstimatedValue] = useState<string>("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    loadStoreData<GearItem[]>("gear", []).then((saved) => {
      if (Array.isArray(saved)) setItems(saved);
      setIsLoaded(true);
    });
  }, []);

  useEffect(() => {
    if (isLoaded) saveStoreData("gear", items);
  }, [items, isLoaded]);

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const newItem: GearItem = {
      id: `gear-${Date.now()}`,
      name: name.trim(),
      category,
      serialNumber: serialNumber.trim(),
      estimatedValue: Number(estimatedValue) || 0,
      notes: notes.trim(),
      packed: false,
    };

    setItems((prev) => [newItem, ...prev]);
    setName("");
    setSerialNumber("");
    setEstimatedValue("");
    setNotes("");
    setShowAddForm(false);
  };

  const togglePacked = (id: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, packed: !item.packed } : item
      )
    );
  };

  const toggleTheftSelection = (id: string) => {
    setSelectedForTheft((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
    setSelectedForTheft((prev) => prev.filter((itemId) => itemId !== id));
  };

  const exportTheftReport = () => {
    if (items.length === 0) return;

    const targetItems =
      selectedForTheft.length > 0
        ? items.filter((i) => selectedForTheft.includes(i.id))
        : items;

    const totalStolenValue = targetItems.reduce(
      (sum, item) => sum + (Number(item.estimatedValue) || 0),
      0
    );

    const today = new Date().toLocaleDateString(
      lang === "it" ? "it-IT" : "en-US"
    );
    const lines = [
      `====================================================`,
      lang === "it"
        ? `ELENCO STRUMENTAZIONE MUSICALE (USO DENUNCIA / ASSICURAZIONE)`
        : `MUSICAL EQUIPMENT INVENTORY (POLICE REPORT / INSURANCE)`,
      `${lang === "it" ? "Data" : "Date"}: ${today}`,
      `${lang === "it" ? "Articoli inclusi" : "Included items"}: ${
        targetItems.length
      }`,
      `${
        lang === "it" ? "Valore complessivo stimato" : "Total estimated value"
      }: € ${totalStolenValue.toFixed(2)}`,
      `====================================================`,
      ``,
      ...targetItems.map((item, idx) => {
        return [
          `${idx + 1}. ${item.name.toUpperCase()} [${t.catLabels[item.category]}]`,
          `   • S/N: ${item.serialNumber || "N/A"}`,
          `   • Value: € ${(Number(item.estimatedValue) || 0).toFixed(2)}`,
          item.notes ? `   • Notes: ${item.notes}` : null,
          ``,
        ]
          .filter(Boolean)
          .join("\n");
      }),
      `====================================================`,
      `Generated via LiveCue PRO`,
    ];

    const blob = new Blob([lines.join("\n")], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `LiveCue-Gear-Report-${new Date()
      .toISOString()
      .slice(0, 10)}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const filteredItems = items.filter((item) => {
    const matchesCat =
      selectedCategory === "Tutte" || item.category === selectedCategory;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      item.name.toLowerCase().includes(q) ||
      item.serialNumber.toLowerCase().includes(q) ||
      item.notes.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  const totalValue = items.reduce(
    (sum, item) => sum + (Number(item.estimatedValue) || 0),
    0
  );
  const packedCount = items.filter((i) => i.packed).length;
  return (
    <div className="space-y-3.5 pb-24">
      <p className="text-xs text-zinc-400 px-1">{t.intro}</p>

      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3.5 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setShowAddForm(!showAddForm)}
          className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 px-4 py-2.5 text-xs font-black text-zinc-950 shadow transition"
        >
          <Plus className="h-4 w-4" />
          <span>{showAddForm ? t.closeForm : t.addGear}</span>
        </button>

        {items.length > 0 && (
          <button
            type="button"
            onClick={exportTheftReport}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 rounded-xl bg-amber-200 hover:bg-amber-100 px-3.5 py-2.5 text-xs font-extrabold text-zinc-950 border border-amber-300/80 shadow transition"
          >
            <FileWarning className="h-4 w-4" />
            <span>
              {selectedForTheft.length > 0
                ? `${t.exportSelected} (${selectedForTheft.length})`
                : t.reportTheft}
            </span>
          </button>
        )}
      </div>

      {showAddForm && (
        <form
          onSubmit={handleAddItem}
          className="space-y-3 rounded-2xl border border-emerald-400/40 bg-zinc-900/90 p-3.5 md:p-5 shadow-lg"
        >
          <h3 className="text-sm font-black text-emerald-400">{t.formTitle}</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                {t.lblName}
              </label>
              <input
                type="text"
                required
                autoFocus
                placeholder={t.phName}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-xs sm:text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                {t.lblCat}
              </label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as GearItem["category"])
                }
                className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-xs sm:text-sm text-white"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {t.catLabels[cat]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                {t.lblVal}
              </label>
              <input
                type="number"
                min={0}
                placeholder="0"
                value={estimatedValue}
                onChange={(e) => setEstimatedValue(e.target.value)}
                className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 font-mono text-xs sm:text-sm text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                {t.lblSn}
              </label>
              <input
                type="text"
                placeholder={t.phSn}
                value={serialNumber}
                onChange={(e) => setSerialNumber(e.target.value)}
                className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 font-mono text-xs sm:text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                {t.lblNotes}
              </label>
              <input
                type="text"
                placeholder={t.phNotes}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-xs sm:text-sm text-white"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="rounded-xl bg-zinc-800 px-4 py-2 text-xs font-semibold text-zinc-300"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-400 hover:bg-emerald-300 px-5 py-2 text-xs font-black text-zinc-950"
            >
              {t.save}
            </button>
          </div>
        </form>
      )}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-400">
            <Package className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
            <span className="truncate">{t.statItems}</span>
          </div>
          <p className="mt-1 font-mono text-lg sm:text-2xl font-black text-white">
            {items.length}
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-400">
            <CheckCircle2 className="h-3.5 w-3.5 text-sky-400 shrink-0" />
            <span className="truncate">{t.statLoaded}</span>
          </div>
          <p className="mt-1 font-mono text-lg sm:text-2xl font-black text-white">
            {packedCount}/{items.length}
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-400/30 bg-emerald-400/10 p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{t.statValue}</span>
          </div>
          <p className="mt-1 font-mono text-base sm:text-2xl font-black text-emerald-400 truncate">
            € {totalValue.toLocaleString("it-IT")}
          </p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
          <input
            type="text"
            placeholder={t.searchPh}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-900/70 pl-9 pr-3 py-2 text-xs sm:text-sm text-white"
          />
        </div>

        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="rounded-xl border border-zinc-800 bg-zinc-900/70 px-3 py-2 text-xs sm:text-sm font-semibold text-zinc-200"
        >
          <option value="Tutte">
            {t.allCats} ({items.length})
          </option>
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {t.catLabels[cat]}
            </option>
          ))}
        </select>
      </div>

      {items.length > 0 && (
        <p className="text-[11px] text-zinc-400 px-1">
          {t.theftHint1}{" "}
          <span className="text-amber-200 font-semibold">
            {t.theftHintHighlight}
          </span>{" "}
          {t.theftHint2}
        </p>
      )}

      {filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 py-10 text-center space-y-2 px-4">
          <AlertCircle className="h-6 w-6 text-zinc-500 mx-auto" />
          <p className="text-sm font-semibold text-zinc-300">
            {items.length === 0 ? t.emptyTitle : t.noFilterTitle}
          </p>
          <p className="text-xs text-zinc-500">
            {items.length === 0 ? t.emptySub : t.noFilterSub}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {filteredItems.map((item) => {
            const isSelectedTheft = selectedForTheft.includes(item.id);
            return (
              <div
                key={item.id}
                className={`rounded-2xl border p-3.5 transition flex flex-col justify-between space-y-2.5 ${
                  isSelectedTheft
                    ? "border-amber-300/70 bg-amber-300/5"
                    : item.packed
                    ? "border-emerald-400/40 bg-emerald-950/15"
                    : "border-zinc-800 bg-zinc-900/60"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => toggleTheftSelection(item.id)}
                      className="mt-0.5 text-zinc-400 hover:text-amber-200 shrink-0"
                    >
                      {isSelectedTheft ? (
                        <CheckSquare className="h-4 w-4 text-amber-300" />
                      ) : (
                        <Square className="h-4 w-4" />
                      )}
                    </button>

                    <div className="min-w-0">
                      <span className="inline-block rounded-md bg-zinc-800 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                        {t.catLabels[item.category]}
                      </span>
                      <h3 className="mt-1 text-sm sm:text-base font-black text-white truncate">
                        {item.name}
                      </h3>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => togglePacked(item.id)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-black transition ${
                        item.packed
                          ? "bg-emerald-400 text-zinc-950"
                          : "bg-zinc-800 text-zinc-400 hover:text-white"
                      }`}
                    >
                      {item.packed ? t.packedYes : t.packedNo}
                    </button>

                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="p-1.5 text-zinc-500 hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {item.serialNumber && (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-zinc-950 border border-zinc-800 px-2.5 py-1 font-mono text-zinc-300">
                      <Hash className="h-3 w-3 text-emerald-400" />
                      S/N: {item.serialNumber}
                    </span>
                  )}

                  <span className="inline-flex items-center gap-1 rounded-lg bg-zinc-950 border border-zinc-800 px-2.5 py-1 font-mono text-emerald-400 font-bold">
                    <Euro className="h-3 w-3" />
                    {item.estimatedValue.toLocaleString("it-IT")}
                  </span>
                </div>

                {item.notes && (
                  <p className="text-xs text-zinc-400 bg-zinc-950/60 rounded-lg px-2.5 py-1.5 border border-zinc-800/80">
                    {item.notes}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
