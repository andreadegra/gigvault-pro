# LiveCue PRO — Stato del Progetto (Aggiornato: 25 Dicembre 2026)

## Informazioni Generali
* **Nome App**: LiveCue PRO — Live Band & Stage Management Suite
* **URL Produzione**: https://vercel.app
* **Repository GitHub**: `andreadegra/gigvault-pro` (branch `main`)
* **Stack Tecnologico**: Next.js (App Router), TypeScript, Tailwind CSS, Lucide React, Web Audio API, LocalStorage / IndexedDB (`lib/storage.ts`).
* **Lingue Supportate**: Italiano (`IT`) e Inglese (`EN`) con switch istantaneo nell'header e su tutte le schede.

---

## Moduli Completati e Funzionanti

### 1. Identità Visiva & Home (`app/page.tsx`, `components/BrandLogo.tsx`, `app/layout.tsx`)
* Logo personalizzato `LiveCueIcon` e schermata di avvio (`SplashScreen`).
* Home dashboard con card interattive per l'accesso rapido a tutte le 5 sezioni.
* Barra di navigazione superiore (desktop) e inferiore fissa (mobile).
* Sistema di backup completo **Esporta / Invia JSON** e **Importa JSON** per trasferire scalette, stage plot e inventario tra dispositivi.

### 2. Setlist & Testi Live (`components/SetlistManager.tsx`)
* **Vista Scaletta Pulita**: elenco ordinato dei brani con durata totale calcolata in tempo reale, riordino (su/giù), modifica, eliminazione e gestione multi-scaletta (Nuova, Clona, Elimina) con fallback sicuro anti-crash.
* **Editor Brano Dedicato (`+ Nuovo Brano`)**: inserimento di Titolo, Artista, Click BPM, Tempo (`4/4`, `3/4`, `6/8`, `5/4`, `7/8`), Tonalità, Durata e area testo ampia.
* **Tag Rapidi Automatici**: pulsanti a un tocco per inserire sezioni (`[Intro]`, `[Strofa]`, `[Ritornello]`, `[Bridge]`, `[Solo]`, `[Finale]`), note inline (`[Nota: ...]`) e accordi (`[C]`, `[Am]`, `[G7]`, ecc.) con evidenziamento colorato.
* **Schermata Live Palco**: apertura diretta toccando il brano, **Auto-Scroll calibrato lento (velocità 1–10)**, **Metronomo / Click per il batterista** con indicatore visivo dei battiti e navigazione rapida brano precedente/successivo.

### 3. Metronomo & Accordatore (`components/StageTools.tsx`)
* Metronomo preciso tramite Web Audio API (`lib/audioEngine.ts`), Tap Tempo e selezione timbro click.
* Accordatore cromatico in tempo reale con rilevamento frequenza tramite microfono.
* Traduzione completa `IT / EN`.

### 4. Stage Plot & Input List (`components/StagePlotBuilder.tsx`)
* Pianta palco interattiva drag-and-drop con icone strumenti, monitor, amplificatori e mixer.
* Tabella Input List / Scheda Canali per il fonico ed esportazione PDF/stampa.
* Traduzione completa `IT / EN`.

### 5. Divisione Cachet / Gig Split (`components/GigSplitCalculator.tsx`)
* Calcolo automatico di cachet lordo, rimborsi spese diretti, percentuale Cassa Band e quote individuali per musicista (con pesi `1x`, `0.75x`, `0.5x`, `2x`).
* Copia riepilogo formattato pronto da incollare su WhatsApp.
* Traduzione completa `IT / EN`.

### 6. Gear Vault (`components/GearVault.tsx`)
* Inventario completo della strumentazione con categoria, marca/modello, numero di serie, valore stimato e stato assicurativo/manutenzione.
* Esportazione report per assicurazione o denuncia furto.
* Traduzione completa `IT / EN`.

---

## Prossimi Sviluppi Opzionali
* Pulsante rapido per **rinominare** una scaletta esistente.
* Trasposizione automatica di semitono (`+1 / -1`) degli accordi tra parentesi quadre `[...]` nella schermata Live.
* Installazione come PWA (aggiunta icona su schermata Home iOS/Android con manifest dedicato).
