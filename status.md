# GigVault Pro — Stato del Sistema (`status.md`)

**Ultimo aggiornamento:** 24 Dicembre 2026
**Stato generale:** Fase 1 — Scheletro Base & Layout Responsive (Smartphone + Tablet)

---

## 1. Architettura
* **Frontend:** Next.js 15 App Router + Tailwind CSS + Lucide Icons (deploy su Vercel)
* **Storage:** 100% Locale Offline (`IndexedDB` + Export/Import JSON) — *Zero costi server*
* **Audio Engine:** Web Audio API nativa (Metronomo multi-suono + Accordatore Cromatico)

---

## 2. Moduli Pianificati
* [x] **Core Layout:** Navigazione adattiva Smartphone (Bottom Bar) e Tablet/iPad (Sidebar fissa), Dark Mode nativa da palco.
* [ ] **Modulo 1 — Tools Palco:** Metronomo Pro (4 suoni + flash visivo) & Accordatore Cromatico.
* [ ] **Modulo 2 — Setlist & Live Mode:** Scalette, testi con note sovrapposte, BPM/Tonalità/Cambio chitarra + Click brano integrato.
* [ ] **Modulo 3 — Pro GigSplit:** Calcolo lordo/netto (ritenuta, IVA/forfettario, INPS/Ex-ENPALS, agenzia, rimborsi) + riepilogo WhatsApp.
* [ ] **Modulo 4 — Stage Plot & Input List:** Setup Master + varianti rapide + export PDF fonico.
* [ ] **Modulo 5 — Gear Vault:** Inventario strumenti con foto, seriali, scontrini ed export PDF denuncia/assicurazione.
