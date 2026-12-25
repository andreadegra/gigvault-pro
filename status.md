# LiveCue PRO / GigVault PRO — Stato Avanzamento Progetto

**Ultimo aggiornamento:** 25 Dicembre 2026 (ore 02:32)  
**Prossima sessione programmata:** 27 Dicembre 2026

---

## ✅ Funzionalità Completate

### 1. Gestione Scalette & Vista Live (`components/SetlistManager.tsx`)
* **Gestione Multi-Scaletta:** Creazione, rinomina, clonazione, eliminazione e calcolo automatico della durata totale.
* **Editor Brani, Testi & Accordi:**
  * Ricerca rapida online di testo e accordi per titolo/artista.
  * Funzione *Incolla & Formatta* per racchiudere automaticamente gli accordi tra parentesi quadre `[Am]`.
  * Inserimento rapido di sezioni (`[Intro]`, `[Strofa]`, `[Ritornello]`, `[Bridge]`, `[Solo]`, `[Finale]`), accordi e note sul palco mantenendo fissa la posizione del cursore e dello scroll.
* **Modalità Live sul Palco:**
  * Trasposizione accordi in tempo reale (`-1` / `0` / `+1` semitoni) con aggiornamento automatico della tonalità.
  * Controllo dimensione testo (`A-` / `A+`), auto-scroll regolabile (velocità 1–10) e *Screen Wake Lock* per impedire lo spegnimento dello schermo.
  * Click metronomo sincronizzato al BPM e al tempo del brano selezionato, con navigazione rapida brano precedente/successivo.
* **Condivisione & Stampa:**
  * Copia scaletta formattata negli appunti per WhatsApp o Borderò.
  * Modalità **Stampa Palco / PDF** a schermo intero ad alto contrasto con isolamento CSS `@media print`.

### 2. Utility da Palco (`components/StageTools.tsx`)
* **Interfaccia a 4 Schede:** Layout compatto ottimizzato per smartphone e tablet senza scorrimenti eccessivi:
  1. **Metronomo:** Regolazione BPM (30–280), indicatore visivo battiti, tempi dispari/pari, *Tap Tempo* e selezione timbro (*Woodblock*, *Beep*, *Hi-Hat*).
  2. **Accordatore Cromatico:** Rilevamento nota, ottava, frequenza in Hz e scostamento in cents tramite microfono.
  3. **Orologio Live & Coprifuoco:** Orologio digitale ad alto contrasto con conto alla rovescia verso l'orario di fine concerto e avvisi visivi negli ultimi 10 minuti.
  4. **Fonometro dB:** Misurazione indicativa del livello sonoro in sala/palco con barra dinamica e salvataggio del picco massimo.

---

## 📅 Da Fare il 27 Dicembre 2026 (Promemoria)

- [ ] **Privacy & Accesso Protetto (Priorità):**
  - Aggiungere la schermata di blocco con **PIN segreto** in `app/page.tsx` per impedire l'accesso a chiunque abbia il link.
  - Creare `public/robots.txt` (`Disallow: /`) e aggiungere `robots: { index: false, follow: false }` in `app/layout.tsx` per bloccare Google e i motori di ricerca.
  - Verificare che il repository GitHub sia impostato su **Private**.
- [ ] **Icona & SplashScreen:**
  - Caricare `public/logo.png` e aggiornare `components/BrandLogo.tsx` + `icons` in `app/layout.tsx` (tab del browser).
  - Aumentare la durata dello `SplashScreen` in `app/page.tsx` da `1250` ms a `2500`–`3000` ms.
- [ ] **Test sul Campo:**
  - Verificare su smartphone/tablet **Stampa Palco / PDF**, trasposizione Live e le 4 schede Utility.
