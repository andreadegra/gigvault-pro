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
} from "lucide-react";
import { loadStoreData, saveStoreData } from "@/lib/storage";

export interface GearItem {
  id: string;
  name: string;
  category: "Strumenti" | "Amplificatori" | "Effetti" | "Microfoni & IEM" | "Accessori & Cavi";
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

export default function GearVault() {
  const [items, setItems] = useState<GearItem[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("Tutte");
  const [showAddForm, setShowAddForm] = useState(false);

  // Campi nuovo articolo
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

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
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
    <div className="space-y-5 pb-24">
      {/* Intestazione */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
        <div>
          <h2 className="text-xl font-black tracking-tight text-white flex items-center gap-2">
            <Package className="h-5 w-5 text-emerald-400" />
            <span>
              Gear <span className="text-emerald-400">Vault</span>
            </span>
          </h2>
          <p className="text-xs text-zinc-400">
            Inventario strumentazione, numeri di serie e checklist carico furgone
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm(!showAddForm)}
          className="flex items-center gap-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 px-4 py-2 text-xs font-black text-zinc-950 shadow transition"
        >
          <Plus className="h-4 w-4" />
          <span>{showAddForm ? "Chiudi Modulo" : "Aggiungi Strumento"}</span>
        </button>
      </div>

      {/* Statistiche Rapide */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-zinc-400">
            <Package className="h-4 w-4 text-emerald-400" />
            <span>Articoli Registrati</span>
          </div>
          <p className="mt-1 font-mono text-2xl font-black text-white">
            {items.length}
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-zinc-400">
            <CheckCircle2 className="h-4 w-4 text-sky-400" />
            <span>Pronti / Caricati</span>
          </div>
          <p className="mt-1 font-mono text-2xl font-black text-white">
            {packedCount} / {items.length}
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-400/30 bg-emerald-400/10 p-4">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
            <ShieldCheck className="h-4 w-4" />
            <span>Valore Assicurativo Totale</span>
          </div>
          <p className="mt-1 font-mono text-2xl font-black text-emerald-400">
            € {totalValue.toLocaleString("it-IT")}
          </p>
        </div>
      </div>

      {/* Modulo Aggiunta Strumento */}
      {showAddForm && (
        <form
          onSubmit={handleAddItem}
          className="space-y-4 rounded-2xl border border-emerald-400/30 bg-zinc-900/80 p-4 md:p-5"
        >
          <h3 className="text-sm font-black text-white">
            Registra Nuovo Articolo nel Vault
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                Nome Strumento / Modello *
              </label>
              <input
                type="text"
                required
                placeholder="Es. Fender Stratocaster American Pro II"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                Categoria
              </label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as GearItem["category"])
                }
                className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm text-white"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                Valore Stimato (€)
              </label>
              <input
                type="number"
                min={0}
                placeholder="0"
                value={estimatedValue}
                onChange={(e) => setEstimatedValue(e.target.value)}
                className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 font-mono text-sm text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                Numero di Serie (S/N)
              </label>
              <input
                type="text"
                placeholder="Es. US22048912"
                value={serialNumber}
                onChange={(e) => setSerialNumber(e.target.value)}
                className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 font-mono text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                Note / Custodia / Manutenzione
              </label>
              <input
                type="text"
                placeholder="Es. Custodia rigida nera, corde 010-046"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm text-white"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="rounded-xl bg-zinc-800 px-4 py-2 text-xs font-semibold text-zinc-300"
            >
              Annulla
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-400 hover:bg-emerald-300 px-5 py-2 text-xs font-black text-zinc-950"
            >
              Salva nel Vault
            </button>
          </div>
        </form>
      )}
      {/* Barra Ricerca & Filtri */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
          <input
            type="text"
            placeholder="Cerca strumento, seriale o nota..."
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
          <option value="Tutte">Tutte le categorie ({items.length})</option>
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* Elenco Articoli */}
      {filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 py-12 text-center space-y-2 px-4">
          <AlertCircle className="h-6 w-6 text-zinc-500 mx-auto" />
          <p className="text-sm font-semibold text-zinc-300">
            {items.length === 0
              ? "Il tuo Gear Vault è vuoto"
              : "Nessun articolo trovato con questi filtri"}
          </p>
          <p className="text-xs text-zinc-500">
            {items.length === 0
              ? "Registra strumenti, pedaliere, spie IEM e numeri di serie per averli sempre con te."
              : "Prova a cambiare categoria o parola chiave."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className={`rounded-2xl border p-4 transition flex flex-col justify-between space-y-3 ${
                item.packed
                  ? "border-emerald-400/40 bg-emerald-950/15"
                  : "border-zinc-800 bg-zinc-900/60"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1">
                  <span className="inline-block rounded-md bg-zinc-800 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                    {item.category}
                  </span>
                  <h4 className="text-base font-black text-white">
                    {item.name}
                  </h4>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => togglePacked(item.id)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-black transition ${
                      item.packed
                        ? "bg-emerald-400 text-zinc-950"
                        : "bg-zinc-800 text-zinc-400 hover:text-white"
                    }`}
                  >
                    {item.packed ? "Caricato ✓" : "Da caricare"}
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

              <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-400 pt-2 border-t border-zinc-800/80">
                {item.serialNumber && (
                  <span className="flex items-center gap-1 font-mono text-zinc-300">
                    <Hash className="h-3.5 w-3.5 text-emerald-400" />
                    S/N: {item.serialNumber}
                  </span>
                )}
                <span className="flex items-center gap-1 font-mono font-bold text-emerald-300">
                  <Euro className="h-3.5 w-3.5" />
                  {item.estimatedValue.toLocaleString("it-IT")}
                </span>
              </div>

              {item.notes && (
                <p className="text-xs text-zinc-400 bg-zinc-950/70 rounded-lg px-3 py-2 border border-zinc-800/60">
                  {item.notes}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
