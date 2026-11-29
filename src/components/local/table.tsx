"use client";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type ComponentType,
} from "react";
import { editions, localModes, type EditionId } from "@/lib/catalog/editions";
import { modeLabels, type PlayMode } from "@/lib/catalog/registry";
import type { Table, Options } from "@/games/local/table";
import { GameAudioControls } from "@/components/game-audio-controls";
import { useGameAudio } from "@/lib/use-game-audio";
import { useViharPlay } from "@/lib/use-vihar-play";
import { Frame, titleOf } from "./frame";
import { BoardGrid } from "./grid";
import {
  createRun,
  formatTime,
  replay,
  restore,
  save,
  sessionKey,
  type Run,
} from "./session";
import styles from "./edition.module.css";

type Screen =
  | "setup"
  | "playing"
  | "paused"
  | "handover"
  | "restart"
  | "replace"
  | "result";
export type SpecialProps<S> = {
  state: S;
  act: (s: string) => void;
  frame: number;
  locked: boolean;
};
type Props<S> = {
  id: EditionId;
  engine: Table<S>;
  Field?: ComponentType<SpecialProps<S>>;
  Controls?: ComponentType<SpecialProps<S>>;
  frames?: (s: S) => number;
};
export function LocalTable<S>({
  id,
  engine,
  Field,
  Controls,
  frames,
}: Props<S>) {
  const modes = localModes(id),
    presets = editions[id].presets;
  const [mode, setMode] = useState(modes[0]),
    [preset, setPreset] = useState(id === "rangoli-loops" ? 1 : 0),
    [seats, setSeats] = useState(2),
    [human, setHuman] = useState(0),
    [names, setNames] = useState(["", "", "", ""]);
  const [run, setRun] = useState<Run<S> | null>(null),
    [screen, setScreen] = useState<Screen>("setup"),
    [selection, setSelection] = useState(""),
    [zoom, setZoom] = useState(false),
    [notice, setNotice] = useState("");
  const focused = useRef(-1),
    [highlight, setHighlight] = useState<number[]>([]);
  const [frame, setFrame] = useState(-1),
    [shotState, setShotState] = useState<S | null>(null),
    [back, setBack] = useState<Screen>("paused");
  const worker = useRef<Worker | null>(null);
  const [computing, setComputing] = useState(false);
  const latest = useRef(run);
  const storageFailed = useRef(false);
  const animation = useRef<{ next: Run<S>; previous: number } | null>(null);
  const observer = useRef({ start: 0, delay: 0 });

  const inRound = !!run && !["setup", "result"].includes(screen),
    play = useViharPlay(id, inRound, screen === "playing");
  const active = screen === "playing" && !play.paused,
    audio = useGameAudio(
      id,
      active,
      play.paused || (screen !== "setup" && !active),
    );
  const view = run ? engine.view(run.state, run.options, selection) : null;
  const actor = view?.actor ?? 0,
    bot = run?.options.mode === "computer" && actor !== run.options.human;
  const player = (seat: number) => {
    const fallback = "Player " + (seat + 1);
    const name = run?.names[seat] || fallback;
    if (play.playerHandle && seat === run?.options.human && name === fallback) return "@" + play.playerHandle;
    return name;
  };
  const personalize = (text: string) =>
    text.replace(/Player ([1-4])/g, (_, n) => player(+n - 1));
  function commit(next: Run<S>) {
    latest.current = next;
    setRun(next);
    try {
      save(id, next);
    } catch {
      if (!storageFailed.current) {
        storageFailed.current = true;
        setNotice("Storage is unavailable. Progress lasts for this visit.");
      }
    }
  }
  useEffect(() => {
    let live = true;
    queueMicrotask(() => {
      if (!live) return;
      try {
        const raw = localStorage.getItem(sessionKey(id));
        if (!raw) return;
        const restored = restore(id, engine, raw);
        latest.current = restored;
        setRun(restored);
        setMode(restored.options.mode);
        setPreset(restored.options.preset);
        setSeats(Math.max(2, restored.options.seats));
        setHuman(restored.options.human);
        setNames([...restored.names, "", "", "", ""].slice(0, 4));
        setScreen(
          engine.view(restored.state, restored.options, "").result
            ? "result"
            : "paused",
        );
      } catch {
        setNotice("Your save could not be restored. Start a fresh game.");
      }
    });
    return () => {
      live = false;
    };
  }, [id, engine]);
  function start(freshOptions?: Options) {
    const total = mode === "solo" || mode === "practice" ? 1 : usedSeats;
    const opts = freshOptions ?? {
      mode,
      preset,
      seats: total,
      human: human < total ? human : 0,
      seed: crypto.getRandomValues(new Uint32Array(1))[0],
    };
    const next = createRun(
      engine,
      opts,
      freshOptions && run
        ? opts.human !== run.options.human && opts.seats === 2
          ? [...run.names].reverse()
          : run.names
        : Array.from({ length: total }, (_, i) =>
            mode === "computer"
              ? i === opts.human
                ? "You"
                : "Computer " + (i + 1)
              : names[
                  mode === "pass-and-play" &&
                  id === "connect-four" &&
                  human === 1
                    ? 1 - i
                    : i
                ]?.trim() ||
                "Player " +
                  ((mode === "pass-and-play" &&
                  id === "connect-four" &&
                  human === 1
                    ? 1 - i
                    : i) +
                    1),
          ),
    );
    if (freshOptions && run) {
      next.tally =
        opts.human !== run.options.human
          ? [run.tally[1], run.tally[0], run.tally[2]]
          : [...run.tally];
    }
    animation.current = null;
    setFrame(-1);
    setSelection("");
    setHighlight([]);
    focused.current = -1;
    setZoom(false);
    setNotice("");
    commit(next);
    setScreen("playing");
  }
  function finish(next: Run<S>, previous: number) {
    const v = engine.view(next.state, next.options, "");
    if (v.result) {
      if (next.options.mode === "solo") {
        const key = "vihar-games:" + id + ":records:v1",
          group = [
            next.options.preset,
            next.hints ? "assisted" : "unassisted",
            id === "minesweeper" && next.actions.includes("replay")
              ? "replay"
              : "first",
          ].join("/");
        if (v.result !== "Mine revealed")
          try {
            const raw = JSON.parse(localStorage.getItem(key) || "{}") ?? {},
              score = engine.pushCount
                ? [next.pushes, next.count, next.seconds]
                : id === "minesweeper"
                  ? [next.seconds]
                  : [
                      id === "memory-match"
                        ? (next.state as { attempts: number }).attempts
                        : next.count,
                      next.seconds,
                    ];
            const old = raw[group],
              better =
                !Array.isArray(old) ||
                !old.every(Number.isFinite) ||
                score.some(
                  (v, i) =>
                    score.slice(0, i).every((n, j) => old[j] === n) &&
                    v < old[i],
                );
            next.best = better ? score : old;
            if (better)
              localStorage.setItem(
                key,
                JSON.stringify({ ...raw, [group]: score }),
              );
          } catch {
            /* Records are optional. */
          }
      }
      if (["checkers", "reversi", "connect-four"].includes(id)) {
        const winner = /^Player ([12])/.exec(v.result),
          tally = [...next.tally];
        const index = winner ? Number(winner[1]) - 1 : 2;
        tally[index]++;
        next.tally = tally;
      }
      commit(next);
      audio.cue(/mine revealed/i.test(v.result) ? "loss" : "complete");
      setScreen("result");
      return;
    }
    commit(next);
    if (next.options.mode === "pass-and-play" && previous !== (v.actor ?? 0))
      setScreen("handover");
  }
  function act(
    a: string,
    automatic = false,
    assistance?: { message: string; cells?: number[] },
    resolved?: S,
  ) {
    const current = latest.current;
    if (
      !current ||
      !active ||
      animation.current ||
      worker.current ||
      (!automatic && bot)
    )
      return;
    if (a.startsWith("@")) {
      setSelection(a.slice(1));
      setNotice("");
      return;
    }
    if (
      id === "billiards" &&
      a.startsWith("shoot:") &&
      resolved === undefined
    ) {
      const request = new Worker(
        new URL("../../games/local/calculation.worker.ts", import.meta.url),
        { type: "module" },
      );
      worker.current = request;
      setComputing(true);
      const finishRequest = () => {
        request.terminate();
        worker.current = null;
        setComputing(false);
      };
      request.onmessage = ({ data }) => {
        finishRequest();
        if (data.value) act(a, automatic, assistance, data.value);
        else
          setNotice(
            "Choose a legal shot and call the pocket when on the 8-ball.",
          );
      };
      request.onerror = () => {
        finishRequest();
        setNotice("The shot could not settle. Please try again.");
      };
      request.postMessage({
        type: "shot",
        id,
        state: { ...current.state, frames: [] },
        options: current.options,
        action: a,
      });
      return;
    }
    const state = resolved ?? engine.move(current.state, a, current.options);
    if (state === null) {
      if (id === "billiards")
        setNotice("Choose a legal cue position or call the 8-ball pocket.");
      return;
    }
    const next = {
      ...current,
      state,
      actions: [...current.actions.slice(0, current.cursor), a],
      cursor: current.cursor + 1,
      hints: current.hints + (assistance ? 1 : 0),
      count:
        current.count +
        (engine.edits
          ? engine.edits(current.state, state)
          : automatic && a === "hide"
            ? 0
            : 1),
      wait: engine.automatic?.(state)?.delay ?? 0,
      pushes:
        current.pushes +
        (engine.pushCount
          ? engine.pushCount(state) - engine.pushCount(current.state)
          : 0),
    };
    if (id === "pebble-solitaire") setSelection(a.split(":")[1] ?? "");
    else if (!["tide-turn", "minesweeper", "rangoli-loops"].includes(id))
      setSelection("");
    setNotice(assistance?.message ?? "");
    setHighlight(assistance?.cells ?? []);
    if (a !== "hide") audio.cue(a.startsWith("shoot:") ? "strike" : "move");
    if (frames && a.startsWith("shoot:") && frames(state) > 0) {
      animation.current = { next, previous: actor };
      setShotState(state);
      setFrame(0);
    } else finish(next, actor);
  }
  const finishMotion = useEffectEvent(() => {
    const shot = animation.current;
    if (!shot) return;
    animation.current = null;
    setFrame(-1);
    finish(
      { ...shot.next, seconds: latest.current?.seconds ?? shot.next.seconds },
      shot.previous,
    );
  });
  useEffect(() => {
    if (!active) queueMicrotask(() => setComputing(false));
    return () => {
      worker.current?.terminate();
      worker.current = null;
    };
  }, [active]);
  const animating = frame >= 0;
  const resumeFrame = useEffectEvent(() => Math.max(0, frame));
  useEffect(() => {
    if (!active || !animating || !frames || !animation.current) return;
    const count = frames(animation.current.next.state);
    let i = resumeFrame();
    const clock = setInterval(() => {
      if (++i >= count) {
        clearInterval(clock);
        finishMotion();
      } else setFrame(i);
    }, 25);
    return () => clearInterval(clock);
  }, [active, animating, frames]);
  const pause = useEffectEvent(() => {
    if (screen !== "playing") return;
    const r = latest.current;
    if (r) {
      const remaining = observer.current.start
        ? Math.max(
            1,
            Math.ceil(
              observer.current.delay -
                performance.now() +
                observer.current.start,
            ),
          )
        : r.wait;
      commit({ ...r, wait: remaining });
    }
    audio.stop();
    setScreen("paused");
  });
  useEffect(() => {
    const blur = () => pause(),
      visibility = () => {
        if (document.hidden) pause();
      };
    window.addEventListener("blur", blur);
    window.addEventListener("pagehide", blur);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.removeEventListener("blur", blur);
      window.removeEventListener("pagehide", blur);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);
  useEffect(() => {
    if (play.paused) pause();
  }, [play.paused]);
  const automatic = useEffectEvent((a: string) => act(a, true));
  const position = run?.state,
    options = run?.options;
  useEffect(() => {
    if (!active || !position || !options || animating) return;
    const pending = engine.automatic?.(position);
    if (!pending && (!bot || !engine.bot)) return;
    const delay = pending ? latest.current?.wait || pending.delay : 420;
    if (pending) observer.current = { start: performance.now(), delay };
    const timer = setTimeout(() => {
      observer.current.start = 0;
      if (
        !pending &&
        ["checkers", "reversi", "connect-four", "billiards"].includes(id)
      ) {
        const request = new Worker(
          new URL("../../games/local/calculation.worker.ts", import.meta.url),
          { type: "module" },
        );
        worker.current = request;
        const finishRequest = () => {
          request.terminate();
          worker.current = null;
        };
        request.onmessage = ({ data }) => {
          finishRequest();
          if (typeof data.value === "string") automatic(data.value);
          else {
            setNotice("Computer move interrupted. Resume to try again.");
            setScreen("paused");
          }
        };
        request.onerror = () => {
          finishRequest();
          setNotice("Computer move interrupted. Resume to try again.");
          setScreen("paused");
        };
        request.postMessage({ type: "opponent", id, state: position, options });
        return;
      }
      automatic(pending?.action ?? engine.bot!(position, options));
    }, delay);
    return () => {
      clearTimeout(timer);
      observer.current.start = 0;
    };
  }, [active, bot, position, options, engine, animating, id]);
  const elapsed = useEffectEvent(() => {
    const r = latest.current;
    if (r) commit({ ...r, seconds: r.seconds + 1 });
  });
  const clockActive =
    active &&
    (id !== "minesweeper" ||
      (position as { first: number } | undefined)?.first !== -1);
  useEffect(() => {
    if (!clockActive) return;
    const timer = setInterval(() => {
      if (!document.hidden) elapsed();
    }, 1000);
    return () => clearInterval(timer);
  }, [clockActive]);
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (!active || e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
    if (e.key === "Escape") {
      e.preventDefault();
      if (id === "pebble-solitaire" && selection) setSelection("");
      else pause();
      return;
    }
    const a = engine.key?.(e.key, selection);
    if (a && !(e.target instanceof HTMLInputElement)) {
      e.preventDefault();
      act(a);
    }
  });
  useEffect(() => {
    const key = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const clearSelection = useCallback(() => {
    setNotice("");
    setSelection("");
    setHighlight([]);
    focused.current = -1;
  }, []);
  function offerHint() {
    if (!run || !engine.hint || !active) return;
    const help = engine.assist?.(run.state, focused.current);
    if (
      help?.action &&
      engine.move(run.state, help.action, run.options) !== null
    ) {
      act(help.action, false, help);
      return;
    }
    const message = help?.message ?? engine.hint(run.state, selection);
    let cells = help?.cells ?? [];
    if (id === "pebble-solitaire")
      cells = [...message.matchAll(/([A-G])([1-7])/g)].map(
        (m) => m[1].charCodeAt(0) - 65 + (+m[2] - 1) * 7,
      );
    setHighlight(cells);
    setNotice(message);
    commit({ ...run, hints: run.hints + 1 });
  }
  function history(offset: number) {
    if (!run || !active) return;
    const cursor = run.cursor + offset;
    if (cursor < 0 || cursor > run.actions.length) return;
    commit({
      ...run,
      cursor,
      state: replay(engine, run.options, run.actions, cursor),
    });
    clearSelection();
    audio.cue("undo");
  }
  const prompt = (to: Screen) => {
    setBack(screen);
    setScreen(to);
  };
  const triggerPause = () => {
    const current = latest.current;
    if (current && observer.current.start)
      commit({
        ...current,
        wait: Math.max(
          1,
          Math.ceil(
            observer.current.delay - performance.now() + observer.current.start,
          ),
        ),
      });
    audio.stop();
    setScreen("paused");
  };
  const roundActions = (
    <>
      {play.embedded && <button onClick={play.exit}>Exit</button>}
      {screen === "playing" && (
        <button aria-label="Pause game" onClick={triggerPause}>
          Pause
        </button>
      )}
      <GameAudioControls audio={audio} />
    </>
  );
  const showSeats =
    ["ludo", "snakes-and-ladders", "memory-match"].includes(id) &&
    !["solo", "practice"].includes(mode);
  const usedSeats = showSeats ? seats : 2;
  const panel = (heading: string, content: React.ReactNode) => (
    <div className={styles.pauseBox}>
      <p className={styles.kicker}>{play.playerLabel ?? titleOf(id)}</p>
      <h1>{heading}</h1>
      {content}
    </div>
  );
  const sameMinefield = () => {
    if (!run) return;
    const state = engine.move(run.state, "replay", run.options);
    if (!state) return;
    commit({
      ...run,
      state,
      actions: [...run.actions.slice(0, run.cursor), "replay"],
      cursor: run.cursor + 1,
      seconds: 0,
      count: 0,
      best: null,
    });
    clearSelection();
    setScreen("playing");
  };
  const setup = () => {
    setScreen("setup");
    setNotice("");
  };
  const displayedState = animating && shotState ? shotState : run?.state;
  return (
    <Frame id={id} actions={roundActions} embedded={play.embedded}>
      {screen === "setup" ? (
        <section className={styles.setup}>
          <div className={styles.setupInner}>
            <p className={styles.kicker}>{play.playerLabel ?? editions[id].theme}</p>
            <h1>Play {titleOf(id)}</h1>
            <div className={styles.fields}>
              {modes.length > 1 && (
                <label>
                  Mode
                  <select
                    value={mode}
                    onChange={(e) => {
                      setMode(e.target.value);
                      setHuman(0);
                    }}
                  >
                    {modes.map((m) => (
                      <option key={m} value={m}>
                        {modeLabels[m as PlayMode]}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {presets.length > 1 &&
                (modes[0] !== "computer" || mode === "computer") && (
                  <label>
                    {mode === "computer"
                      ? "Computer difficulty"
                      : "Choose a study"}
                    <select
                      value={preset}
                      onChange={(e) => setPreset(+e.target.value)}
                    >
                      {presets.map((p, i) => (
                        <option key={p} value={i}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              {showSeats && (
                <label>
                  Players
                  <select
                    value={seats}
                    onChange={(e) => {
                      setSeats(+e.target.value);
                      setHuman(0);
                    }}
                  >
                    {[2, 3, 4].map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                  </select>
                </label>
              )}
              {mode === "pass-and-play" && id === "connect-four" && (
                <label>
                  Opening player
                  <select
                    value={human}
                    onChange={(e) => setHuman(+e.target.value)}
                  >
                    <option value={0}>Player 1</option>
                    <option value={1}>Player 2</option>
                  </select>
                </label>
              )}
              {mode === "computer" && (
                <label>
                  Your seat
                  <select
                    value={human}
                    onChange={(e) => setHuman(+e.target.value)}
                  >
                    {Array.from({ length: usedSeats }, (_, i) => (
                      <option value={i} key={i}>
                        {i === 0 ? "First" : "Seat " + (i + 1)}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {mode === "pass-and-play" &&
                Array.from({ length: usedSeats }, (_, i) => (
                  <label key={i}>
                    Player {i + 1}
                    <input
                      placeholder="Optional name"
                      maxLength={24}
                      value={names[i] ?? ""}
                      onChange={(e) =>
                        setNames(
                          names.map((n, j) => (i === j ? e.target.value : n)),
                        )
                      }
                    />
                  </label>
                ))}
            </div>
            <div className={styles.actions}>
              <button
                className={styles.primary}
                onClick={() =>
                  run && !engine.view(run.state, run.options, "").result
                    ? prompt("replace")
                    : start()
                }
              >
                Start game →
              </button>
              <Link className={styles.link} href={`/${id}/how-to-play`} target={play.embedded ? "_blank" : undefined} rel={play.embedded ? "noopener noreferrer" : undefined}>
                How to play
              </Link>
              {run && !view?.result && (
                <button onClick={() => setScreen("paused")}>Saved game</button>
              )}
            </div>
            {modes.includes("pass-and-play") && (
              <p className={styles.roomNote}>Private rooms · Coming soon</p>
            )}
            {notice && <p role="status">{notice}</p>}
          </div>
        </section>
      ) : screen === "playing" && run && view ? (
        <section className={styles.match}>
          <div className={styles.stage}>
            {Field ? (
              <Field
                state={displayedState!}
                frame={frame}
                act={act}
                locked={!!bot || animating || computing}
              />
            ) : (
              <BoardGrid
                view={view}
                engine={engine}
                act={act}
                selection={selection}
                zoom={zoom}
                id={id}
                highlight={highlight}
                onFocusCell={(a) => {
                  focused.current = Number(a.split(":")[0]);
                }}
              />
            )}
          </div>
          <aside className={styles.sidebar}>
            <div>
              <h1>
                {computing
                  ? "Preparing shot"
                  : animating
                    ? "Shot in motion"
                    : view.actor !== undefined && run.options.seats > 1
                      ? player(actor) + (bot ? " is thinking" : " to play")
                      : presets[run.options.preset]}
              </h1>
              <p role="status">{personalize(view.status)}</p>
            </div>
            <p className={styles.stats}>
              {formatTime(run.seconds)}
              {engine.undo
                ? " · " +
                  run.count +
                  (id === "pebble-solitaire" ? " jumps" : " moves")
                : ""}
              {engine.pushCount ? " · " + run.pushes + " pushes" : ""}
            </p>
            {Controls && (
              <Controls
                state={displayedState!}
                frame={frame}
                act={act}
                locked={!!bot || animating || computing}
              />
            )}
            <div className={styles.tools}>
              {view.tools?.map((c) => (
                <button
                  key={c.action}
                  disabled={c.disabled || bot || animating}
                  onClick={() => act(c.action)}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <div className={styles.toolRow}>
              {engine.undo && (
                <>
                  <button disabled={!run.cursor} onClick={() => history(-1)}>
                    Undo
                  </button>
                  <button
                    disabled={run.cursor === run.actions.length}
                    onClick={() => history(1)}
                  >
                    Redo
                  </button>
                </>
              )}
              {engine.hint && <button onClick={offerHint}>Hint</button>}
              {view.cols >= 7 && (
                <button aria-pressed={zoom} onClick={() => setZoom(!zoom)}>
                  {zoom ? "Fit board" : "Zoom"}
                </button>
              )}
            </div>
            {notice && <p role="status">{notice}</p>}
          </aside>
        </section>
      ) : screen === "handover" ? (
        panel(
          "Pass to " + player(actor),
          <button
            className={styles.primary}
            onClick={() => setScreen("playing")}
          >
            Take turn →
          </button>,
        )
      ) : screen === "restart" || screen === "replace" ? (
        panel(
          "Replace this game?",
          <>
            <p>Your current round will end.</p>
            <div className={styles.actions}>
              <button onClick={() => setScreen(back)}>Keep game</button>
              <>
                {id === "minesweeper" &&
                  run &&
                  (run.state as { first: number }).first >= 0 && (
                    <button onClick={sameMinefield}>Restart same board</button>
                  )}
              </>
              <button
                className={styles.primary}
                onClick={() =>
                  start(
                    screen === "restart" && run
                      ? {
                          ...run.options,
                          seed:
                            id === "memory-match" || id === "minesweeper"
                              ? crypto.getRandomValues(new Uint32Array(1))[0]
                              : run.options.seed,
                        }
                      : undefined,
                  )
                }
              >
                Start fresh
              </button>
            </div>
          </>,
        )
      ) : screen === "result" && run ? (
        panel(
          personalize(view?.result || "Round complete"),
          <>
            <p>
              {personalize(view?.status ?? "")} · {formatTime(run.seconds)}
            </p>
            {engine.undo && (
              <p>
                {run.count} moves · {run.hints} hints ·{" "}
                {run.hints ? "Assisted" : "Unassisted"}
              </p>
            )}
            {["reversi", "checkers", "connect-four"].includes(id) && (
              <p>
                {run.names[0]} {run.tally[0]} · {run.names[1]} {run.tally[1]} ·
                Draws {run.tally[2]}
              </p>
            )}
            {run.best && (
              <p>
                Personal best · {run.best.slice(0, -1).map((v) => v + " / ")}
                {formatTime(run.best.at(-1)!)}
              </p>
            )}
            <div className={styles.actions}>
              <button
                className={styles.primary}
                onClick={() =>
                  start({
                    ...run.options,
                    seed: crypto.getRandomValues(new Uint32Array(1))[0],
                    human:
                      run.options.seats === 2
                        ? 1 - run.options.human
                        : run.options.human,
                  })
                }
              >
                Play again
              </button>
              <button onClick={setup}>Change setup</button>
              {id === "minesweeper" && (
                <button
                  onClick={() => {
                    const s = engine.move(run.state, "replay", run.options);
                    if (s) {
                      commit({
                        ...run,
                        state: s,
                        actions: [
                          ...run.actions.slice(0, run.cursor),
                          "replay",
                        ],
                        cursor: run.cursor + 1,
                        seconds: 0,
                        count: 0,
                        best: null,
                      });
                      setScreen("playing");
                    }
                  }}
                >
                  Restart same board
                </button>
              )}
            </div>
          </>,
        )
      ) : (
        panel(
          "Game paused",
          <>
            <p>
              {run
                ? presets[run.options.preset] + " · " + formatTime(run.seconds)
                : null}
            </p>
            <div className={styles.actions}>
              <button
                className={styles.primary}
                disabled={play.paused}
                onClick={() => setScreen("playing")}
              >
                Resume game
              </button>
              <button onClick={() => prompt("restart")}>Restart</button>
              <button onClick={setup}>Change setup</button>
              <Link className={styles.link} href={`/${id}/how-to-play`} target={play.embedded ? "_blank" : undefined} rel={play.embedded ? "noopener noreferrer" : undefined}>
                Rules
              </Link>
            </div>
          </>,
        )
      )}
    </Frame>
  );
}
