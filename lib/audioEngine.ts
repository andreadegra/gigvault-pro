// Motore Audio nativo Web Audio API (Zero dipendenze esterne, latenza minima)

export type ClickSoundType = "woodblock" | "beep" | "cowbell" | "hihat";

export function playClickSound(
  ctx: AudioContext,
  time: number,
  isAccent: boolean,
  soundType: ClickSoundType
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  if (soundType === "woodblock") {
    osc.type = "sine";
    const freq = isAccent ? 1150 : 850;
    osc.frequency.setValueAtTime(freq, time);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.5, time + 0.045);

    gain.gain.setValueAtTime(isAccent ? 0.9 : 0.6, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.05);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(time);
    osc.stop(time + 0.055);
  } else if (soundType === "beep") {
    osc.type = "triangle";
    osc.frequency.setValueAtTime(isAccent ? 1760 : 880, time);

    gain.gain.setValueAtTime(isAccent ? 0.7 : 0.45, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.06);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(time);
    osc.stop(time + 0.065);
  } else if (soundType === "cowbell") {
    // Sintesi stile 808 Cowbell (due onde quadre detunate)
    const osc2 = ctx.createOscillator();
    osc.type = "square";
    osc2.type = "square";

    const mult = isAccent ? 1.15 : 1.0;
    osc.frequency.setValueAtTime(540 * mult, time);
    osc2.frequency.setValueAtTime(800 * mult, time);

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(750 * mult, time);

    gain.gain.setValueAtTime(isAccent ? 0.65 : 0.45, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.12);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(time);
    osc2.start(time);
    osc.stop(time + 0.13);
    osc2.stop(time + 0.13);
  } else if (soundType === "hihat") {
    // Rumore bianco filtrato passa-alto per simulare Hi-Hat / Click secco
    const bufferSize = ctx.sampleRate * 0.04;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.setValueAtTime(isAccent ? 5000 : 7500, time);

    gain.gain.setValueAtTime(isAccent ? 0.85 : 0.5, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.035);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    noise.start(time);
    noise.stop(time + 0.04);
  }
}

// Algoritmo di autocorrelazione per Accordatore Cromatico
export function autoCorrelate(buffer: Float32Array, sampleRate: number): number {
  let size = buffer.length;
  let rms = 0;

  for (let i = 0; i < size; i++) {
    const val = buffer[i];
    rms += val * val;
  }
  rms = Math.sqrt(rms / size);
  if (rms < 0.015) return -1; // Segnale troppo debole (silenzio)

  let r1 = 0;
  let r2 = size - 1;
  const thres = 0.2;
  for (let i = 0; i < size / 2; i++) {
    if (Math.abs(buffer[i]) < thres) {
      r1 = i;
      break;
    }
  }
  for (let i = 1; i < size / 2; i++) {
    if (Math.abs(buffer[size - i]) < thres) {
      r2 = size - i;
      break;
    }
  }

  const trimmed = buffer.slice(r1, r2);
  size = trimmed.length;

  const c = new Array(size).fill(0);
  for (let i = 0; i < size; i++) {
    for (let j = 0; j < size - i; j++) {
      c[i] = c[i] + trimmed[j] * trimmed[j + i];
    }
  }

  let d = 0;
  while (c[d] > c[d + 1]) d++;
  let maxval = -1;
  let maxpos = -1;
  for (let i = d; i < size; i++) {
    if (c[i] > maxval) {
      maxval = c[i];
      maxpos = i;
    }
  }
  let T0 = maxpos;

  const x1 = c[T0 - 1];
  const x2 = c[T0];
  const x3 = c[T0 + 1];
  const a = (x1 + x3 - 2 * x2) / 2;
  const b = (x3 - x1) / 2;
  if (a) T0 = T0 - b / (2 * a);

  return sampleRate / T0;
}

const NOTE_STRINGS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

export function frequencyToNoteData(frequency: number) {
  const noteNum = 12 * (Math.log(frequency / 440) / Math.log(2));
  const midi = Math.round(noteNum) + 69;
  const noteName = NOTE_STRINGS[midi % 12];
  const octave = Math.floor(midi / 12) - 1;
  const standardFreq = 440 * Math.pow(2, (midi - 69) / 12);
  const cents = Math.floor(1200 * (Math.log(frequency / standardFreq) / Math.log(2)));

  return { noteName, octave, cents, frequency: Math.round(frequency * 10) / 10 };
}

