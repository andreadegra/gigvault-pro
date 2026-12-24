# GigVault PRO — Stato del Progetto (Aggiornato: 24 Dicembre 2026)

## Panoramica
**GigVault PRO** è una Progressive Web App (PWA) offline-first sviluppata in **Next.js 15 (App Router) + TypeScript + Tailwind CSS + Lucide Icons**, ospitata su GitHub e distribuita su **Vercel** (`gigvault-pro-live.vercel.app`).

---

## Architettura e Menu Principale (5 Sezioni)
1. **Setlist (Hub Unico Scaletta + Testi/Accordi + Click Live)** — `components/SetlistManager.tsx`
   - **Gestione Scalette:** creazione, clonazione, eliminazione, riordino brani (`Su` / `Giù`), conteggio totale brani e minuti.
   - **Click Rapido in Lista:** tasto BPM / STOP su ogni riga con lampeggio visivo sul battere `1` per lanciare il click al volo.
   - **Scheda Brano Integrata (cliccando sul brano):**
     - **Tasto `PLAY` / `STOP` Click** direttamente nella barra superiore del testo (pensato per il batterista che canta e legge il testo contemporaneamente, con stop automatico al cambio brano).
     - **Auto-Scroll fluido** con velocità regolabili (`1x`, `2x`, `3x`, `4x`), zoom testo (`+` / `-`) e modalità **Tutto Schermo** per tablet/leggio digitale.
     - **Editor Testo & Note Palco:** pulsanti rapidi per inserire sezioni strutturate (`[INTRO]`, `[STROFA]`, `[RITORNELLO]`, `[SPECIAL]`, `[ASSOLO]`, `[FINALE]` o personalizzate) e avvisi evidenziati (`# Nota palco`).
   - **Stampa / PDF Scaletta:** pulsante flottante `PDF SCALETTA` ottimizzato per la stampa pulita da palco (`window.print()`).

2. **Click & Tuner** — `components/MetronomeTuner.tsx`
   - Metronomo di precisione basato su **Web Audio API** (`lib/audioEngine.ts`) con scelta timbro click, accenti e indicatore visivo beat.
   - Accordatore cromatico integrato tramite microfono del dispositivo.

3. **Stage Plot** — `components/StagePlotBuilder.tsx`
   - Costruttore visuale della disposizione palco e scheda tecnica per fonici/service.

4. **Pro GigSplit** — `components/GigSplitCalculator.tsx`
   - Calcolatore rimborsi spese, cachet netto per musicista, trattenute/ritenute e ripartizione incassi serata.

5. **Gear Vault** — `components/GearVault.tsx`
   - Inventario strumentazione, numeri di serie, valore assicurativo e note manutenzione.

---

## Persistenza Dati & Backup
- **Storage Locale Offline-First** (`lib/storage.ts`): salvataggio automatico istantaneo nel browser senza necessità di connessione internet sul palco.
- **Backup & Sync (JSON)** nella barra laterale/footer: esportazione via **Invia Mail** e ripristino tramite **Importa** file `.json`.

---

## Prossimi Sviluppi Possibili
- Test sul campo durante prove e live con tablet sul leggio.
- Eventuali rifiniture su **Stage Plot** (esportazione scheda tecnica PDF) o **Pro GigSplit** (storico serate).
