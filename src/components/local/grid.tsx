import { useRef, useState, type CSSProperties } from "react";
import type { Table, View } from "@/games/local/table";
import { JourneyArt, Keepsake } from "./board-art";
import styles from "./edition.module.css";
export function BoardGrid<S>({
  view,
  act,
  zoom,
  engine,
  selection,
  id,
  onFocusCell,
  highlight,
}: {
  onFocusCell: (action: string) => void;
  highlight: number[];
  view: View;
  act: (s: string) => void;
  zoom: boolean;
  engine: Table<S>;
  selection: string;
  id: string;
}) {
  const grid = useRef<HTMLDivElement>(null),
    { cols, cells } = view,
    rows = Math.ceil(cells.length / cols);
  const drag = useRef<{
    value: number;
    ids: Set<number>;
    pointer: number;
  } | null>(null);
  const skipClick = useRef(false),
    [preview, setPreview] = useState<number[]>([]);
  const addAt = (el: Element | null) => {
    const index = el?.closest<HTMLElement>("[data-index]")?.dataset.index;
    if (index === undefined || !drag.current) return;
    const a = cells[Number(index)].action;
    if (!a) return;
    const edge = Number(a.split(":")[0]);
    onFocusCell(a);
    if (!drag.current.ids.has(edge)) {
      drag.current.ids.add(edge);
      setPreview([...drag.current.ids]);
    }
  };
  return (
    <div
      ref={grid}
      onPointerDown={(e) => {
        if (
          id !== "rangoli-loops" ||
          !["line", "cross", "erase"].includes(selection) ||
          e.button !== 0 ||
          zoom
        )
          return;
        const target = e.target as Element;
        if (!target.closest("button[data-index]")) return;
        e.preventDefault();
        drag.current = {
          value: selection === "line" ? 1 : selection === "cross" ? 2 : 0,
          ids: new Set(),
          pointer: e.pointerId,
        };
        e.currentTarget.setPointerCapture(e.pointerId);
        addAt(target);
      }}
      onPointerMove={(e) => {
        if (drag.current?.pointer === e.pointerId)
          addAt(document.elementFromPoint(e.clientX, e.clientY));
      }}
      onPointerUp={(e) => {
        const data = drag.current;
        if (data?.pointer !== e.pointerId) return;
        drag.current = null;
        setPreview([]);
        skipClick.current = true;
        setTimeout(() => {
          skipClick.current = false;
        }, 0);
        if (data.ids.size)
          act("paint:" + data.value + ":" + [...data.ids].join(","));
      }}
      onPointerCancel={() => {
        drag.current = null;
        setPreview([]);
      }}
      role="group"
      aria-label="Game board"
      className={styles.grid}
      data-zoom={zoom}
      style={
        {
          touchAction:
            id === "rangoli-loops" &&
            ["line", "cross", "erase"].includes(selection) &&
            !zoom
              ? "none"
              : undefined,
          "--cols": cols,
          "--rows": rows,
          "--ratio": id === "tide-turn" ? 1.6 : cols / rows,
        } as CSSProperties
      }
      onKeyDown={(e) => {
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        if (engine.key?.(e.key, selection)) return;
        const el = e.target as HTMLElement,
          i = Number(el.dataset.index);
        if (id === "rangoli-loops" && ["l", "x", "Delete"].includes(e.key)) {
          const edge = cells[i]?.action?.split(":")[0];
          if (edge) {
            e.preventDefault();
            act(edge + ":" + { l: 1, x: 2, Delete: 0 }[e.key]);
          }
          return;
        }
        const delta = (
          {
            ArrowLeft: -1,
            ArrowRight: 1,
            ArrowUp: -cols,
            ArrowDown: cols,
          } as Record<string, number>
        )[e.key];
        if (!delta || !Number.isInteger(i)) return;
        e.preventDefault();
        for (let j = i + delta; j >= 0 && j < cells.length; j += delta) {
          if (
            Math.abs(delta) === 1 &&
            Math.floor(j / cols) !== Math.floor(i / cols)
          )
            break;
          const target = grid.current?.querySelector<HTMLButtonElement>(
            `button[data-index="${j}"]`,
          );
          if (target) {
            target.focus();
            break;
          }
        }
      }}
    >
      {cells.map((cell, index) => {
        const props = {
          className: styles.cell + " " + (cell.kind ?? ""),
          "aria-label": cell.label,
          "data-index": index,
          "data-hint": highlight.includes(index) || undefined,
          "data-preview":
            preview.includes(Number(cell.action?.split(":")[0])) || undefined,
          style:
            "level" in cell
              ? ({ "--water": Number(cell.level) * 100 + "%" } as CSSProperties)
              : undefined,
        };
        if (cell.controls)
          return (
            <div key={index} className={styles.vesselStudy}>
              <button {...props} onClick={() => act(cell.action!)}>
                {cell.text}
              </button>
              <div>
                {cell.controls.map((control) => (
                  <button
                    key={control.action}
                    disabled={control.disabled}
                    onClick={() => act(control.action)}
                  >
                    {control.label}
                  </button>
                ))}
              </div>
            </div>
          );
        const face = id === "memory-match" && cell.kind === "face";
        const disc =
          ["checkers", "connect-four", "reversi"].includes(id) &&
          (cell.kind?.includes("side0") || cell.kind?.includes("side2"));
        const content = face ? (
          <Keepsake name={cell.label.split(", ")[1]} />
        ) : disc ? (
          <span aria-hidden="true" className={styles.disc}>
            {cell.text === "♛" ? "♛" : ""}
          </span>
        ) : (
          cell.text
        );
        if (cell.action === undefined)
          return (
            <span key={index} {...props}>
              {content}
            </span>
          );
        return (
          <button
            key={index}
            {...props}
            onFocus={() => onFocusCell(cell.action!)}
            onClick={() => {
              if (!skipClick.current) {
                onFocusCell(cell.action!);
                act(cell.action!);
              }
            }}
            onContextMenu={
              id === "minesweeper"
                ? (e) => {
                    e.preventDefault();
                    act("flag:" + index);
                  }
                : undefined
            }
          >
            {content}
          </button>
        );
      })}
      {id === "snakes-and-ladders" && <JourneyArt />}
    </div>
  );
}
