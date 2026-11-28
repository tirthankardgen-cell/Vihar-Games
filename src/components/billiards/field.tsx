import { useState, type CSSProperties, type PointerEvent } from "react";
import { pockets, type Pool, type Ball } from "@/games/billiards/engine";
import styles from "../local/edition.module.css";
const colours = [
  "#fcf4df",
  "#dfb343",
  "#547e92",
  "#b15d4a",
  "#776285",
  "#ca854c",
  "#527c63",
  "#9c6452",
  "#292d30",
];
export function PoolField({
  state,
  balls,
  angle,
  setAngle,
  action,
  placement,
}: {
  state: Pool;
  balls: Ball[];
  angle: number;
  setAngle: (n: number) => void;
  action: (s: string) => void;
  placement: boolean;
}) {
  function point(e: PointerEvent<SVGSVGElement>) {
    const svg = e.currentTarget,
      b = svg.getBoundingClientRect(),
      x = ((e.clientX - b.left) * 630) / b.width - 15,
      y = ((e.clientY - b.top) * 330) / b.height - 15;
    if (placement) {
      action("place:" + Math.round(x) + ":" + Math.round(y));
      return;
    }
    const cue = state.balls.find((b) => !b.id);
    if (cue) setAngle(Math.atan2(y - cue.y, x - cue.x));
  }
  const cue = balls.find((b) => b.id === 0);
  return (
    <svg
      viewBox="-15 -15 630 330"
      className={styles.field}
      style={{ "--ratio": 630 / 330 } as CSSProperties}
      role="img"
      aria-label="Pool table. Tap the felt to aim or use the angle control."
      onPointerDown={point}
    >
      <rect x="-15" y="-15" width="630" height="330" rx="10" fill="#453b30" />
      <rect width="600" height="300" fill="#35634f" />
      <path
        d="M150 0v300"
        stroke="#b1b6a0"
        strokeDasharray="4 5"
        opacity=".5"
      />
      {pockets.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="13" fill="#182c24" />
      ))}
      {cue && (
        <path
          d={`M${cue.x} ${cue.y}l${95 * Math.cos(angle)} ${95 * Math.sin(angle)}`}
          stroke="#e7d9ab"
          strokeDasharray="5 4"
        />
      )}
      {balls.map((b) => (
        <g key={b.id}>
          <circle
            cx={b.x}
            cy={b.y}
            r="7"
            fill={b.id > 8 ? "#f5efda" : colours[b.id]}
          />
          {b.id > 8 && (
            <path
              d={`M${b.x - 6.5} ${b.y}h13`}
              stroke={colours[b.id - 8]}
              strokeWidth="5"
            />
          )}
          {b.id > 0 && (
            <>
              <circle cx={b.x} cy={b.y} r="4.5" fill="#f5efda" />
              <text
                x={b.x}
                y={b.y + 2.5}
                textAnchor="middle"
                fontSize="7.2"
                fill="#19342b"
              >
                {b.id}
              </text>
            </>
          )}
        </g>
      ))}
    </svg>
  );
}
export function useAim() {
  const [angle, setAngle] = useState(0),
    [power, setPower] = useState(850),
    [pocket, setPocket] = useState(-1),
    [placement, setPlacement] = useState(false);
  return {
    angle,
    setAngle,
    power,
    setPower,
    pocket,
    setPocket,
    placement,
    setPlacement,
  };
}
export function ShotControls({
  state,
  aim,
  act,
}: {
  state: Pool;
  aim: ReturnType<typeof useAim>;
  act: (s: string) => void;
}) {
  if (state.choice) return null;
  return (
    <div className={styles.boardControls}>
      <label>
        Aim °
        <input
          type="range"
          min="-180"
          max="180"
          value={Math.round((aim.angle * 180) / Math.PI)}
          onChange={(e) => aim.setAngle((+e.target.value * Math.PI) / 180)}
        />
      </label>
      <label>
        Power
        <input
          type="range"
          min="100"
          max="1000"
          value={aim.power}
          onChange={(e) => aim.setPower(+e.target.value)}
        />
      </label>
      <label>
        Called pocket
        <select
          value={aim.pocket}
          onChange={(e) => aim.setPocket(+e.target.value)}
        >
          <option value="-1">Choose pocket</option>
          {[
            "Top left",
            "Top centre",
            "Top right",
            "Bottom left",
            "Bottom centre",
            "Bottom right",
          ].map((p, i) => (
            <option key={p} value={i}>
              {p}
            </option>
          ))}
        </select>
      </label>
      {state.hand && (
        <button
          aria-pressed={aim.placement}
          onClick={() => aim.setPlacement(!aim.placement)}
        >
          {aim.placement ? "Tap to place" : "Place cue ball"}
        </button>
      )}
      <button
        className={styles.primary}
        onClick={() => {
          aim.setPlacement(false);
          act(["shoot", aim.angle, aim.power, aim.pocket].join(":"));
        }}
      >
        Take shot
      </button>
    </div>
  );
}
