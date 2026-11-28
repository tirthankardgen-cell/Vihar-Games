// Original synthesized music and effects. No downloads or game-clock work.
import type { EditionId } from "./catalog/editions.ts";
export type AudioGame = EditionId | "chess" | "carrom" | "tic-tac-toe" | "mosaic-shift";
export type AudioCue = "start" | "move" | "undo" | "check" | "capture" | "strike" | "pocket" | "complete" | "draw" | "collision" | "cushion" | "drop" | "combo" | "foul" | "queen" | "cover" | "return" | "loss";
export type AudioPreferences = { sound: boolean; music: boolean };
export const audioSettingsKey = (game: AudioGame) => `vihar-games:${game}:audio:v1`;
export function loadAudioPreferences(storage: Pick<Storage, "getItem">, game: AudioGame): AudioPreferences {
  try {
    const saved = JSON.parse(storage.getItem(audioSettingsKey(game)) ?? "null");
    return { sound: typeof saved?.sound === "boolean" ? saved.sound : true, music: typeof saved?.music === "boolean" ? saved.music : true };
  } catch { return { sound: true, music: true }; }
}

// Neem Shade, Veranda Evening, and Notebook Waltz.
const scores = {
  "connect-four": { beat: 0.48, type: "triangle", melody: [65, 69, 72, 0, 74, 72, 69, 0, 65, 69, 72, 0, 74, 72, 69, 0], bass: [41, 46] },
  "checkers": { beat: 0.57, type: "sine", melody: [60, 63, 67, 0, 67, 65, 63, 0, 60, 63, 67, 0, 67, 65, 63, 0], bass: [36, 41] },
  "reversi": { beat: 0.66, type: "sine", melody: [62, 67, 69, 0, 71, 69, 67, 0, 62, 67, 69, 0, 71, 69, 67, 0], bass: [38, 43] },
  "billiards": { beat: 0.75, type: "triangle", melody: [62, 58, 55, 0, 62, 65, 60, 0, 62, 58, 55, 0, 62, 65, 60, 0], bass: [31, 36] },
  "ludo": { beat: 0.84, type: "triangle", melody: [66, 69, 62, 0, 69, 66, 64, 0, 66, 69, 62, 0, 69, 66, 64, 0], bass: [38, 43] },
  "snakes-and-ladders": { beat: 0.48, type: "sine", melody: [70, 74, 77, 0, 72, 70, 67, 0, 70, 74, 77, 0, 72, 70, 67, 0], bass: [43, 48] },
  "minesweeper": { beat: 0.57, type: "square", melody: [65, 67, 72, 0, 67, 65, 62, 0, 65, 67, 72, 0, 67, 65, 62, 0], bass: [36, 41] },
  "memory-match": { beat: 0.66, type: "sine", melody: [68, 65, 70, 0, 75, 70, 68, 0, 68, 65, 70, 0, 75, 70, 68, 0], bass: [41, 46] },
  "prism-paths": { beat: 0.75, type: "sine", melody: [76, 69, 78, 0, 73, 71, 69, 0, 76, 69, 78, 0, 73, 71, 69, 0], bass: [45, 50] },
  "crate-courtyard": { beat: 0.84, type: "triangle", melody: [69, 72, 69, 0, 65, 62, 62, 0, 69, 72, 69, 0, 65, 62, 62, 0], bass: [38, 43] },
  "tide-turn": { beat: 0.48, type: "sine", melody: [71, 76, 73, 0, 69, 66, 64, 0, 71, 76, 73, 0, 69, 66, 64, 0], bass: [40, 45] },
  "pebble-solitaire": { beat: 0.57, type: "sine", melody: [57, 62, 64, 0, 62, 60, 64, 0, 57, 62, 64, 0, 62, 60, 64, 0], bass: [33, 38] },
  "rangoli-loops": { beat: 0.66, type: "triangle", melody: [60, 69, 67, 0, 62, 60, 64, 0, 60, 69, 67, 0, 62, 60, 64, 0], bass: [36, 41] },
  "orbit-breaker": { beat: 0.75, type: "sine", melody: [77, 74, 72, 0, 67, 67, 70, 0, 77, 74, 72, 0, 67, 67, 70, 0], bass: [43, 48] },
  chess: { beat: 1, type: "triangle", melody: [62, 65, 69, 0, 72, 69, 65, 0, 67, 70, 74, 0, 70, 67, 62, 0, 65, 69, 72, 0, 74, 72, 69, 0, 64, 67, 71, 0, 69, 65, 62, 0], bass: [38, 43, 41, 45] },
  carrom: { beat: .42, type: "triangle", melody: [60, 0, 62, 64, 67, 0, 64, 62, 60, 0, 64, 0, 62, 0, 0, 0, 67, 0, 69, 72, 69, 0, 67, 64, 62, 0, 64, 62, 60, 0, 0, 0], bass: [36, 43, 36, 43] },
  "tic-tac-toe": { beat: .65, type: "sine", melody: [72, 76, 79, 76, 74, 0, 69, 72, 76, 72, 71, 0, 77, 76, 72, 69, 72, 0, 74, 71, 67, 71, 72, 0], bass: [48, 45, 53, 43] },
  "mosaic-shift": { beat: .72, type: "sine", melody: [74, 0, 69, 72, 0, 65, 69, 0, 77, 74, 0, 72, 69, 0, 65, 0, 72, 0, 74, 77, 0, 69, 65, 0, 67, 72, 0, 69, 65, 0, 62, 0], bass: [38, 43, 41, 38] },
} satisfies Record<AudioGame, { beat: number; type: OscillatorType; melody: number[]; bass: number[] }>;
const frequency = (note: number) => 440 * 2 ** ((note - 69) / 12);
const cues: Record<AudioCue, number[]> = {
  start: [60, 67, 72], move: [76], undo: [72, 67], check: [67, 72],
  capture: [60, 72], strike: [48, 60], pocket: [79, 84], complete: [72, 76, 79, 84], draw: [67, 72, 67],
  collision: [83], cushion: [47], drop: [55, 43], combo: [72, 76, 79, 84], foul: [55, 49],
  queen: [72, 74, 76, 79, 81], cover: [67, 72, 76, 79, 84], return: [76, 74, 72, 67], loss: [67, 64, 60],
};

export function createGameAudio(game: AudioGame, onUnavailable: () => void) {
  const score = scores[game];
  let context: AudioContext | null = null, sound = false, music = false, playing = false, disposed = false, reported = false;
  let timer: ReturnType<typeof setInterval> | null = null, beat = 0, nextBeat = 0;
  const effects = new Map<OscillatorNode, GainNode>(), notes = new Map<OscillatorNode, GainNode>();
  const unavailable = () => { if (!disposed && !reported) { reported = true; onUnavailable(); } };
  const release = (source: OscillatorNode, sources: Map<OscillatorNode, GainNode>) => {
    const gain = sources.get(source); if (!gain) return;
    sources.delete(source); source.disconnect(); gain.disconnect();
  };
  const stopSources = (sources: Map<OscillatorNode, GainNode>) => {
    for (const source of sources.keys()) { try { source.stop(); } catch { /* Already ended. */ } release(source, sources); }
  };
  const tone = (ctx: AudioContext, note: number, at: number, length: number, volume: number, sources: Map<OscillatorNode, GainNode>, type: OscillatorType = "sine", slide = 0) => {
    const source = ctx.createOscillator(), gain = ctx.createGain();
    // Track before configuring so a device failure can release partial nodes.
    sources.set(source, gain); source.onended = () => release(source, sources);
    source.type = type; source.frequency.setValueAtTime(frequency(note), at);
    if (slide) source.frequency.exponentialRampToValueAtTime(frequency(note + slide), at + length);
    gain.gain.setValueAtTime(.0001, at); gain.gain.linearRampToValueAtTime(volume, at + .012);
    gain.gain.exponentialRampToValueAtTime(.0001, at + length);
    source.connect(gain).connect(ctx.destination); source.start(at); source.stop(at + length + .01);
  };
  const stopMusic = () => { if (timer !== null) clearInterval(timer); timer = null; stopSources(notes); };
  const startMusic = () => {
    const ctx = context;
    if (!ctx || ctx.state !== "running" || !music || !playing || disposed || timer !== null) return;
    nextBeat = ctx.currentTime + .04;
    const schedule = () => {
      if (!playing || !music || disposed) return false;
      if (ctx.state !== "running") { stopMusic(); return false; }
      // A suspended or delayed clock never causes a burst of missed notes.
      if (nextBeat < ctx.currentTime - .16) nextBeat = ctx.currentTime + .04;
      try {
        while (nextBeat < ctx.currentTime + .16) {
          const index = beat % score.melody.length, note = score.melody[index];
          if (note) {
            tone(ctx, note, nextBeat, game === "carrom" ? .65 : score.beat * .85, game === "carrom" ? .018 : .025, notes, score.type);
            if (game === "carrom") tone(ctx, note + 12, nextBeat, .2, .004, notes);
          }
          // Original pentatonic plucks, a soft Sa/Pa drone and tabla-like taps.
          if (game === "carrom" && index % 2 === 0) tone(ctx, index % 8 === 0 ? 48 : 62, nextBeat, .12, .012, notes, "sine", -14);
          const bar = game === "tic-tac-toe" ? 6 : 8;
          if (index % bar === 0) {
            const bass = score.bass[Math.floor(index / bar) % score.bass.length];
            tone(ctx, bass, nextBeat, score.beat * 2.8, .012, notes);
            tone(ctx, bass + 7, nextBeat, score.beat * 2.8, .006, notes);
          }
          nextBeat += score.beat; beat++;
        }
        return true;
      } catch { stopMusic(); unavailable(); return false; }
    };
    if (schedule()) timer = setInterval(schedule, 80);
  };
  const unlock = () => {
    if (disposed || !sound && !music) return;
    try {
      context ??= new AudioContext();
      if (context.state === "running") startMusic();
      else void context.resume().then(() => { if (!disposed) startMusic(); }).catch(unavailable);
    } catch { unavailable(); }
  };
  return {
    enable(value: boolean) { sound = value; if (!value) stopSources(effects); },
    enableMusic(value: boolean) { music = value; if (value) startMusic(); else stopMusic(); },
    unlock,
    setPlaying(value: boolean) { playing = value; if (value) startMusic(); else stopMusic(); },
    cue(cue: AudioCue, strength = 1) {
      const ctx = context; if (!sound || disposed || !ctx || ctx.state !== "running") return;
      try {
        if (game === "mosaic-shift") {
          if (cue === "move") { tone(ctx, 88, ctx.currentTime, .038, .04, effects, "sine", -9); tone(ctx, 100, ctx.currentTime, .025, .009, effects); }
          else cues[cue].forEach((note, i) => tone(ctx, note, ctx.currentTime + i * .08, .28, .028, effects));
          return;
        }
        if (game === "carrom") {
          const impact = ["strike", "collision", "cushion", "drop"].includes(cue);
          const loudness = Math.max(.1, Math.min(1, Number.isFinite(strength) ? strength : 1));
          const length = impact ? cue === "collision" ? .045 : .085 : cue === "foul" ? .17 : .3;
          cues[cue].forEach((note, i) => tone(ctx, note, ctx.currentTime + i * (impact ? .025 : .105), length, (impact ? .08 * loudness : .04), effects, impact ? "sine" : "triangle", impact ? -12 : 0));
          if (cue === "cover" || cue === "complete") [60, 64, 67].forEach(note => tone(ctx, note, ctx.currentTime + .38, .6, .012, effects));
        } else cues[cue].forEach((note, i) => tone(ctx, note, ctx.currentTime + i * .065, cue === "complete" ? .35 : .12, .055, effects, score.type));
      } catch { stopSources(effects); unavailable(); }
    },
    stop() { playing = false; stopMusic(); stopSources(effects); },
    dispose() { disposed = true; playing = false; stopMusic(); stopSources(effects); void context?.close().catch(() => {}); context = null; },
  };
}
