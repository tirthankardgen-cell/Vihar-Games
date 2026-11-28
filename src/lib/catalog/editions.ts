export const editions = {
  "connect-four": {
    theme: "Retro Toybox",
    presets: ["Easy", "Medium", "Hard"],
    palette: ["#f7ecd7", "#203849", "#245779", "#ca674e"],
  },
  checkers: {
    theme: "Block-print Cloth",
    presets: ["Easy", "Medium", "Hard"],
    palette: ["#f0e7d3", "#343646", "#413f60", "#ae684e"],
  },
  reversi: {
    theme: "Quiet Garden",
    presets: ["Easy", "Medium", "Hard"],
    palette: ["#eff0e3", "#263f35", "#536f59", "#a7804b"],
  },
  billiards: {
    theme: "Vintage Pool Club",
    presets: ["Easy", "Medium", "Hard"],
    palette: ["#efe8d7", "#213e33", "#245b48", "#af8951"],
  },
  ludo: {
    theme: "Cotton Courtyard",
    presets: ["Easy", "Medium", "Hard"],
    palette: ["#f4ead5", "#3f4635", "#47624a", "#ab603d"],
  },
  "snakes-and-ladders": {
    theme: "Folk Art Journey",
    presets: ["Classic"],
    palette: ["#f6ebd3", "#483c31", "#805338", "#587751"],
  },
  minesweeper: {
    theme: "Retro Desktop",
    presets: ["Beginner", "Intermediate", "Expert"],
    palette: ["#e4e8e6", "#263a3c", "#355b5c", "#98663d"],
  },
  "memory-match": {
    theme: "Illustrated Keepsakes",
    presets: ["Easy", "Medium", "Hard"],
    palette: ["#f6edde", "#4e4140", "#815655", "#647d69"],
  },
  "prism-paths": {
    theme: "Optical Print Room",
    presets: ["First light", "Study", "Spectrum"],
    palette: ["#efece4", "#283f47", "#376073", "#9d7333"],
  },
  "crate-courtyard": {
    theme: "Morning Market",
    presets: ["Delivery", "Market", "Courtyard"],
    palette: ["#f0e7d4", "#344a69", "#344a69", "#a86c4e"],
  },
  "tide-turn": {
    theme: "Brass Water Study",
    presets: ["First measure", "Balance", "Water study"],
    palette: ["#f5eddc", "#493d2f", "#625236", "#5b959a"],
  },
  "pebble-solitaire": {
    theme: "Riverstone Tray",
    presets: ["First stones", "River study", "Classic cross"],
    palette: ["#eaefe7", "#344a4c", "#455e5b", "#9d8356"],
  },
  "rangoli-loops": {
    theme: "Chalk Threshold",
    presets: ["Doorstep", "Courtyard line", "Festival pattern"],
    palette: ["#f0e9d9", "#493d4e", "#60485f", "#ab7771"],
  },
  "orbit-breaker": {
    theme: "Celestial Instrument",
    presets: ["Standard", "Practice"],
    palette: ["#ede7d6", "#243b50", "#314b62", "#aa8849"],
  },
} as const;
export type EditionId = keyof typeof editions;
export const isEdition = (id: string): id is EditionId =>
  Object.hasOwn(editions, id);
export function localModes(id: EditionId) {
  if (id === "billiards") return ["computer", "practice", "pass-and-play"];
  if (id === "memory-match") return ["solo", "pass-and-play"];
  if (
    [
      "ludo",
      "snakes-and-ladders",
      "checkers",
      "connect-four",
      "reversi",
    ].includes(id)
  )
    return ["computer", "pass-and-play"];
  return ["solo"];
}
