"use client";

import React, { useState, useEffect } from "react";
import {
  ShieldCheck,
  Plus,
  Trash2,
  Camera,
  Printer,
  Search,
  DollarSign,
  Hash,
} from "lucide-react";
import { loadStoreData, saveStoreData } from "@/lib/storage";

export interface GearItem {
  id: string;
  name: string;
  brand: string;
  model: string;
  category: "Chitarra / Basso" | "Batteria / Percussioni" | "Tastiere / Synth" | "Ampli / Pedali" | "Audio / Microfoni" | "Altro";
  serialNumber: string;
  purchaseYear: string;
  estimatedValue: number;
  identifyingMarks: string;
  photoFront?: string;
  photoSerial?: string;
}

// Comprime la foto prima di salvarla in IndexedDB (max 900px, peso ~120KB)
function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const maxDim = 900;
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx?.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.78));
      };
      img.onerror = reject;
      img.src = ev.target?.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function GearVault() {
  const [items, setItems] = useState<GearItem[]>([]);
  const [loaded, setLoaded] = useState<boolean>(false);
  const [search, setSearch] = useState<string>("");
  const [showForm, setShowForm] = useState<boolean>(false);

  // Campi nuovo strumento
  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [category, setCategory] = useState<GearItem["category"]>("Chitarra / Basso");
  const [serialNumber, setSerialNumber] = useState("");
  const [purchaseYear, setPurchaseYear] = useState("");
  const [estimatedValue, setEstimatedValue] = useState<number>(0);
  const [identifyingMarks, setIdentifyingMarks] = useState("");
  const [photoFront, setPhotoFront] = useState<string | undefined>(undefined);
  const [photoSerial, setPhotoSerial] = useState<string | undefined>(undefined);

  useEffect(() => {
    loadStoreData<GearItem[]>("gear_vault", []).then((data) => {
      if (data) setItems(data);
      setLoaded(true);
    });
  }, []);

  const persistItems = (updated: GearItem[]) => {
    setItems(updated);
    if (loaded) saveStoreData("gear_vault", updated);
  };
  const handlePhotoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: "front" | "serial"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressImageFile(file);
    if (target === "front") setPhotoFront(compressed);
    else setPhotoSerial(compressed);
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const newItem: GearItem = {
      id: `gear-${Date.now()}`,
      name: name.trim(),
      brand: brand.trim(),
      model: model.trim(),
      category,
      serialNumber: serialNumber.trim() || "N/D",
      purchaseYear: purchaseYear.trim(),
      estimatedValue: Number(estimatedValue) || 0,
      identifyingMarks: identifyingMarks.trim(),
      photoFront,
      photoSerial,
    };

    persistItems([newItem, ...items]);
    setName("");
    setBrand("");
    setModel("");
    setSerialNumber("");
    setPurchaseYear("");
    setEstimatedValue(0);
    setIdentifyingMarks("");
    setPhotoFront(undefined);
    setPhotoSerial(undefined);
    setShowForm(false);
  };

  const handleDeleteItem = (id: string) => {
    if (!confirm("Rimuovere questo strumento dal Gear Vault?")) return;
    persistItems(items.filter((i) => i.id !== id));
  };

  const filteredItems = items.filter((item) => {
    const q = search.toLowerCase();
    return (
      item.name.toLowerCase().includes(q) ||
      item.brand.toLowerCase().includes(q) ||
      item.model.toLowerCase().includes(q) ||
      item.serialNumber.toLowerCase().includes(q)
    );
  });

  const totalValue = items.reduce((sum, i) => sum + (i.estimatedValue || 0), 0);

  return (
    <div className="space-y-6">
      {/* HEADER RIEPILOGO VALORE E STAMPA PDF DENUNCIA */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5">
        <div>
          <div className="flex items-center gap-2 text-amber-500 font-bold text-xs uppercase tracking-wider">
            <ShieldCheck className="h-4 w-4" /> Registro Strumenti & Seriali
          </div>
          <div className="mt-1 flex items-baseline gap-4">
            <span className="text-2xl md:text-3xl font-black text-white">
              {items.length} <span className="text-sm font-normal text-zinc-400">pezzi</span>
            </span>
            <span className="text-xl md:text-2xl font-black text-emerald-400">
              {totalValue.toLocaleString("it-IT")} €{" "}
              <span className="text-xs font-normal text-zinc-400">valore assicurato</span>
            </span>
          </div>
        </div>

        <div className="no-print flex flex-wrap gap-2">
          <button
            onClick={() => setShowForm(!showForm)}
            className="flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 px-4 py-2.5 text-xs font-black text-zinc-950"
          >
            <Plus className="h-4 w-4" /> {showForm ? "Chiudi Scheda" : "Registra Strumento"}
          </button>
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 px-4 py-2.5 text-xs font-bold text-white border border-zinc-700"
          >
            <Printer className="h-4 w-4 text-amber-400" /> Stampa PDF Denuncia
          </button>
        </div>
      </div>

      {/* FORM NUOVO STRUMENTO */}
      {showForm && (
        <form
          onSubmit={handleAddItem}
          className="no-print rounded-2xl border border-amber-500/40 bg-zinc-900/90 p-5 space-y-4"
        >
          <h3 className="text-sm font-bold text-white">Nuova Scheda Strumento</h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Nome / Descrizione *</label>
              <input
                required
                type="text"
                placeholder="es. Fender Stratocaster USA"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Marca</label>
              <input
                type="text"
                placeholder="es. Fender"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Categoria</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as GearItem["category"])}
                className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm text-white"
              >
                <option>Chitarra / Basso</option>
                <option>Batteria / Percussioni</option>
                <option>Tastiere / Synth</option>
                <option>Ampli / Pedali</option>
                <option>Audio / Microfoni</option>
                <option>Altro</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Numero di Serie (S/N)</label>
              <input
                type="text"
                placeholder="es. US21048921"
                value={serialNumber}
                onChange={(e) => setSerialNumber(e.target.value)}
                className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 font-mono text-sm text-amber-400"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Valore Stimato (€)</label>
              <input
                type="number"
                value={estimatedValue}
                onChange={(e) => setEstimatedValue(Number(e.target.value) || 0)}
                className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Anno / Note Segni Particolari</label>
              <input
                type="text"
                placeholder="es. Graffio sul retro, custodia rigida"
                value={identifyingMarks}
                onChange={(e) => setIdentifyingMarks(e.target.value)}
                className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <label className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-700 bg-zinc-950 p-3 text-xs text-zinc-300 cursor-pointer hover:border-amber-500">
              <Camera className="h-4 w-4 text-amber-500" />
              <span>{photoFront ? "Foto Strumento Caricata ✓" : "Carica Foto Strumento"}</span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handlePhotoUpload(e, "front")}
                className="hidden"
              />
            </label>
            <label className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-700 bg-zinc-950 p-3 text-xs text-zinc-300 cursor-pointer hover:border-amber-500">
              <Hash className="h-4 w-4 text-amber-500" />
              <span>{photoSerial ? "Foto Seriale Caricata ✓" : "Carica Foto Etichetta Seriale"}</span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handlePhotoUpload(e, "serial")}
                className="hidden"
              />
            </label>
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-600 py-3 text-xs font-black text-zinc-950"
          >
            SALVA NEL REGISTRO OFFLINE
          </button>
        </form>
      )}

      {/* BARRA RICERCA */}
      <div className="no-print relative">
        <Search className="absolute left-3.5 top-3 h-4 w-4 text-zinc-500" />
        <input
          type="text"
          placeholder="Cerca per nome, marca o numero di serie..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-xl bg-zinc-900/70 border border-zinc-800 pl-10 pr-4 py-2.5 text-sm text-white"
        />
      </div>

      {/* LISTA SCHEDE STRUMENTI */}
      {filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-10 text-center text-zinc-500 text-sm">
          Nessuno strumento registrato. Clicca &quot;Registra Strumento&quot; per archiviare foto e seriali.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-semibold text-amber-400">{item.category}</span>
                  <h4 className="text-base font-black text-white">{item.name}</h4>
                  <p className="text-xs text-zinc-400">
                    {item.brand} {item.model}
                  </p>
                </div>
                <button
                  onClick={() => handleDeleteItem(item.id)}
                  className="no-print p-1.5 text-zinc-500 hover:text-red-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-lg bg-zinc-950 border border-zinc-800 px-2.5 py-1 font-mono text-amber-300">
                  S/N: {item.serialNumber}
                </span>
                <span className="flex items-center gap-1 rounded-lg bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1 font-bold text-emerald-400">
                  <DollarSign className="h-3 w-3" /> {item.estimatedValue.toLocaleString("it-IT")} €
                </span>
              </div>

              {item.identifyingMarks && (
                <p className="text-xs text-zinc-300 bg-zinc-950/70 rounded-lg p-2">
                  Note: {item.identifyingMarks}
                </p>
              )}

              {(item.photoFront || item.photoSerial) && (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  {item.photoFront && (
                    <img
                      src={item.photoFront}
                      alt={item.name}
                      className="h-32 w-full object-cover rounded-xl border border-zinc-800"
                    />
                  )}
                  {item.photoSerial && (
                    <img
                      src={item.photoSerial}
                      alt={`Seriale ${item.serialNumber}`}
                      className="h-32 w-full object-cover rounded-xl border border-zinc-800"
                    />
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
