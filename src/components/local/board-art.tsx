import { journeys } from "@/games/local/race";
import { keepsakes } from "@/games/memory-match/engine";
const drawings = [
  "M5 12h17v5a8 8 0 0 1-16 0zm17 1h3q4 3-1 6h-3M4 26h21M11 9q-3-3 0-5m5 5q-3-3 0-5",
  "M14 15l-8 9v3h4v-3h4v-4l4-4m-4-1a7 7 0 1 1 4 1m1-7h1",
  "M5 26q-2-16 21-20-1 22-17 18m-5 4L22 10m-8 10 1-7m2 4h5",
  "M6 23q-9-11 0-13 1-6 7-5 5-4 8 1 7-1 7 6 5 4-2 11l-9 4zM7 12l9 12m-4-16 4 16m3-17-2 16m7-12-6 12",
  "M5 23q5-4 5-12a6 6 0 0 1 12 0q0 8 5 12zm9 3q2 3 4 0M16 3V1",
  "M5 16q10-15 20 0-10 15-20 0zm20 0 5-5v10zM17 11q-4 5 0 10m-7-6h1",
  "M15 14q-10-17-13-5-1 5 10 7-16 2-9 9 5 4 12-6-1 16 7 9 4-4-4-11 16 1 11-8-4-5-12 5 3-16-5-12-5 2 3 12z",
  "M3 17a13 13 0 0 1 26 0q-3-4-7 0-3-4-6 0-4-4-7 0-3-4-6 0zm13 0v8q-2 6-6 1M16 5V2",
  "M17 3 29 14 15 25 4 13zm0 0-2 22M4 13l25 1M15 25q0 5-6 4",
  "M5 20h23q-5 9-12 8-9-1-11-8zm12-2q-7-6 2-15 0 6 3 7 2 5-5 8z",
  "M3 6q7-2 13 2 7-4 13-2v20q-8-2-13 2-6-4-13-2zm13 2v20M6 11l6 1m8 1 6-2",
  "M15 8q-5 0-6 6-9 9-1 14 9 5 17-2 4-6-4-13-1-5-6-5zm0 0q0-6 5-7m-4 6q6-7 12-4-6 5-12 4z",
  "M4 29 23 8m-12 14q-4-8 0-14 8-8 17-6-1 16-17 20zm4-8v-5m2 3h5",
  "M3 21h26l-6 7H9zm12-2V3L4 19zm3-13 8 13h-8z",
  "M24 5a12 12 0 1 0 3 18A13 13 0 0 1 24 5z",
];
export function Keepsake({ name }: { name: string }) {
  const i = keepsakes.indexOf(name);
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" width="76%" height="76%">
      <path
        d={drawings[i]}
        fill="none"
        stroke={["#714c40", "#536f64", "#696081"][i % 3]}
        strokeWidth="1.6"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}
function centre(n: number) {
  const row = Math.floor((n - 1) / 10),
    col = (n - 1) % 10;
  return [(row % 2 ? 9 - col : col) * 10 + 5, (9 - row) * 10 + 5];
}
export function JourneyArt() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
      }}
    >
      {Object.entries(journeys).map(([key, to]) => {
        const from = +key,
          [x, y] = centre(from),
          [a, b] = centre(to),
          dx = a - x,
          dy = b - y,
          length = Math.hypot(dx, dy);
        if (to > from)
          return (
            <g
              key={from}
              transform={`translate(${x} ${y}) rotate(${(Math.atan2(dy, dx) * 180) / Math.PI})`}
              stroke="#8c692d"
              strokeWidth=".45"
              opacity=".85"
            >
              <path d={`M2 -1h${length - 4}M2 1h${length - 4}`} />
              {Array.from(
                { length: Math.max(1, Math.floor((length - 4) / 3)) },
                (_, i) => (
                  <path key={i} d={`M${3 + i * 3} -1v2`} />
                ),
              )}
            </g>
          );
        return (
          <g key={from} fill="#516b53">
            <path
              d={`M${x + 2} ${y + 2}c${dx * 0.25 + 6} ${dy * 0.25 - 6} ${dx * 0.65 - 5} ${dy * 0.65 + 5} ${dx} ${dy}`}
              stroke="#63826b"
              strokeWidth="1.1"
              fill="none"
            />
            <ellipse cx={x + 2} cy={y + 2} rx="1.35" ry="1.05" />
            <circle cx={x + 2.5} cy={y + 1.6} r=".27" fill="#fff6dc" />
          </g>
        );
      })}
    </svg>
  );
}
