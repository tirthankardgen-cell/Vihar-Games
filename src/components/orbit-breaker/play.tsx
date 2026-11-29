"use client";
import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import Link from "next/link";
import {
  startOrbit,
  launch,
  tick,
  tileRect,
  validOrbit,
  type Orbit,
} from "@/games/orbit-breaker/engine";
import { Frame, Plate } from "@/components/local/frame";
import { formatTime, sessionKey } from "@/components/local/session";
import { GameAudioControls } from "@/components/game-audio-controls";
import { useGameAudio } from "@/lib/use-game-audio";
import { useViharPlay } from "@/lib/use-vihar-play";
import styles from "@/components/local/edition.module.css";
const id = "orbit-breaker",
  key = sessionKey(id);
type Screen =
  | "setup"
  | "active"
  | "paused"
  | "countdown"
  | "restart"
  | "result";
export default function OrbitPlay() {
  const [game, setGame] = useState<Orbit>(() => startOrbit(false)),
    [practice, setPractice] = useState(false),
    [screen, setScreen] = useState<Screen>("setup"),
    [count, setCount] = useState(3),
    [seconds, setSeconds] = useState(0),
    [notice, setNotice] = useState(""),
    [best, setBest] = useState(0);
  const runtime = useRef({ state: game, elapsed: 0 }),
    input = useRef({ left: false, right: false, target: 400 });
  const host = useViharPlay(
    id,
    screen !== "setup" && screen !== "result",
    screen === "active" && game.phase === "flight",
  );
  const audio = useGameAudio(
    id,
    screen === "active" && game.phase === "flight",
    screen !== "active" || host.paused,
  );
  function store() {
    const { state, elapsed } = runtime.current;
    try {
      localStorage.setItem(key, JSON.stringify({ version: 1, state, elapsed }));
    } catch {
      setNotice("Progress lasts for this visit.");
    }
  }
  function record(g: Orbit, update = false) {
    try {
      const k = "vihar-games:" + id + ":records:v1",
        all = JSON.parse(localStorage.getItem(k) || "{}") || {},
        mode = g.practice ? "practice" : "standard";
      const score = Math.max(Number(all[mode]) || 0, update ? g.score : 0);
      setBest(score);
      if (update)
        localStorage.setItem(k, JSON.stringify({ ...all, [mode]: score }));
    } catch {
      /* Optional records. */
    }
  }
  useEffect(() => {
    let live = true;
    queueMicrotask(() => {
      if (!live) return;
      try {
        const raw = localStorage.getItem(key);
        if (!raw) return;
        const s = JSON.parse(raw);
        if (
          s.version !== 1 ||
          !validOrbit(s.state) ||
          !Number.isFinite(s.elapsed) ||
          s.elapsed < 0
        )
          throw Error();
        runtime.current = { state: s.state, elapsed: s.elapsed };
        setGame(s.state);
        setPractice(s.state.practice);
        setSeconds(Math.floor(s.elapsed));
        input.current.target = s.state.paddle;
        record(s.state);
        setScreen(
          ["won", "lost"].includes(s.state.phase) ? "result" : "paused",
        );
      } catch {
        setNotice("Your chart could not be restored. Start a fresh chart.");
      }
    });
    return () => {
      live = false;
    };
  }, []);
  function start() {
    const state = startOrbit(practice);
    runtime.current = { state, elapsed: 0 };
    input.current = { left: false, right: false, target: 400 };
    setGame(state);
    setSeconds(0);
    setNotice("");
    record(state);
    setScreen("active");
    store();
  }
  function fire() {
    if (
      screen !== "active" ||
      host.paused ||
      runtime.current.state.phase !== "ready"
    )
      return;
    const next = launch(runtime.current.state);
    runtime.current.state = next;
    setGame(next);
    audio.cue("start");
    store();
  }
  function pause() {
    if (screen !== "active" && screen !== "countdown") return;
    input.current = {
      left: false,
      right: false,
      target: runtime.current.state.paddle,
    };
    audio.stop();
    store();
    setScreen("paused");
  }
  const interrupt = useEffectEvent(pause);
  useEffect(() => {
    const blur = () => interrupt(),
      visibility = () => {
        if (document.hidden) interrupt();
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
    if (host.paused) queueMicrotask(interrupt);
  }, [host.paused]);
  useEffect(() => {
    if (screen !== "countdown") return;
    let step = 3;
    const timer = setInterval(() => {
      if (--step === 0) {
        clearInterval(timer);
        setScreen("active");
      } else setCount(step);
    }, 1000);
    return () => clearInterval(timer);
  }, [screen]);
  const keys = useEffectEvent((e: KeyboardEvent, down: boolean) => {
    if (screen !== "active" || host.paused) return;
    if (e.key === "Escape" && down) {
      pause();
      return;
    }
    if (e.code === "Space" && !(e.target instanceof HTMLButtonElement)) {
      e.preventDefault();
      if (down && !e.repeat) fire();
    }
    if (["ArrowLeft", "KeyA", "ArrowRight", "KeyD"].includes(e.code)) {
      e.preventDefault();
      input.current[
        e.code === "ArrowLeft" || e.code === "KeyA" ? "left" : "right"
      ] = down;
      input.current.target = runtime.current.state.paddle;
    }
  });
  useEffect(() => {
    const kd = (e: KeyboardEvent) => keys(e, true),
      ku = (e: KeyboardEvent) => keys(e, false);
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);
    return () => {
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
    };
  }, []);
  const simulate = useEffectEvent((dt: number) => {
    const r = runtime.current,
      before = r.state,
      inputState = input.current;
    const direction = Number(inputState.right) - Number(inputState.left);
    if (direction) inputState.target = r.state.paddle + direction * 10;
    r.state = tick(before, inputState.target, dt);
    if (before.phase === "flight") r.elapsed += dt;
    if (before.score !== r.state.score)
      audio.cue(r.state.phase === "flight" ? "move" : "complete");
    else if (r.state.lives < before.lives) audio.cue("loss");
    else if (
      Math.sign(before.vy) !== Math.sign(r.state.vy) ||
      Math.sign(before.vx) !== Math.sign(r.state.vx)
    )
      audio.cue("cushion");
    if (r.state.phase === "won" || r.state.phase === "lost") {
      record(r.state, true);
      store();
      setScreen("result");
      return false;
    }
    if (before.phase !== r.state.phase) store();
    return true;
  });
  useEffect(() => {
    if (screen !== "active" || host.paused) return;
    let frame = 0,
      last = performance.now(),
      debt = 0,
      saved = last;
    function loop(now: number) {
      debt += Math.min(0.06, Math.max(0, (now - last) / 1000));
      last = now;
      let live = true;
      while (debt >= 1 / 120 && live) {
        live = simulate(1 / 120);
        debt -= 1 / 120;
      }
      setGame(runtime.current.state);
      setSeconds(Math.floor(runtime.current.elapsed));
      if (now - saved > 750) {
        store();
        saved = now;
      }
      if (live) frame = requestAnimationFrame(loop);
    }
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [screen, host.paused]);
  const startResume = () => {
    setCount(3);
    setScreen("countdown");
  };
  return (
    <Frame
      id={id}
      embedded={host.embedded}
      actions={
        <>
          {host.embedded && <button onClick={host.exit}>Exit</button>}
          {screen === "active" && <button onClick={pause}>Pause</button>}
          <GameAudioControls audio={audio} />
        </>
      }
    >
      {screen === "setup" ? (
        <section className={styles.spread}>
          <div className={styles.copy}>
            <p className={styles.kicker}>{host.playerLabel ?? "Celestial Instrument"}</p>
            <h1>Orbit Breaker</h1>
            <label>
              Chart{" "}
              <select
                value={practice ? "practice" : "standard"}
                onChange={(e) => setPractice(e.target.value === "practice")}
              >
                <option value="standard">Standard</option>
                <option value="practice">Practice</option>
              </select>
            </label>
            <div className={styles.actions}>
              <button className={styles.primary} onClick={start}>
                Start game →
              </button>
              <Link className={styles.link} href="/orbit-breaker/how-to-play" target={host.embedded ? "_blank" : undefined} rel={host.embedded ? "noopener noreferrer" : undefined}>
                How to play
              </Link>
            </div>
            {notice && <p role="status">{notice}</p>}
          </div>
          <Plate id={id} />
        </section>
      ) : screen === "active" ? (
        <section className={styles.match}>
          <div className={styles.stage}>
            <svg
              className={styles.field}
              role="img"
              aria-label="Comet, chart tiles and gold paddle"
              style={{ "--ratio": 4 / 3 } as CSSProperties}
              viewBox="0 0 800 600"
            >
              <rect width="800" height="600" fill="#243b50" />
              <path d="M20 598V40h760v558" stroke="#a5b2ad" fill="none" />
              {game.tiles.map((v, i) => {
                if (!v) return null;
                const r = tileRect(i);
                return (
                  <g key={i}>
                    <rect
                      {...{ x: r.x, y: r.y, width: r.w, height: r.h }}
                      fill={v === 2 ? "#72a1a4" : "#ba985a"}
                    />
                    <path
                      d={`M${r.x + 14} ${r.y + 12}l6 -4 7 4`}
                      stroke="#394854"
                      fill="none"
                    />
                    <circle
                      cx={r.x + 44}
                      cy={r.y + 11}
                      r="2.6"
                      fill="#253c50"
                    />
                    {v === 2 && (
                      <circle
                        cx={r.x + 53}
                        cy={r.y + 11}
                        r="2.6"
                        fill="#253c50"
                      />
                    )}
                  </g>
                );
              })}
              <rect
                x={game.paddle - 48}
                y="554"
                width="96"
                height="12"
                fill="#ba985a"
              />
              <circle cx={game.x} cy={game.y} r="8" fill="#f6eedc" />
            </svg>
          </div>
          <aside className={styles.sidebar}>
            <h1>
              {game.phase === "ready"
                ? "Ready to launch"
                : "Chart " + game.stage}
            </h1>
            <p>
              Stage {game.stage} / 5 · {game.lives} lives · {game.score} points
            </p>
            <p className={styles.stats}>
              {formatTime(seconds)} · {practice ? "Practice" : "Standard"}
            </p>
            <div
              className={styles.band}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                const r = e.currentTarget.getBoundingClientRect();
                input.current.target = ((e.clientX - r.left) / r.width) * 800;
              }}
              onPointerMove={(e) => {
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  const r = e.currentTarget.getBoundingClientRect();
                  input.current.target = ((e.clientX - r.left) / r.width) * 800;
                }
              }}
            >
              Drag to steer · ← → or A / D
            </div>
            <button
              className={styles.primary}
              disabled={game.phase !== "ready"}
              onClick={fire}
              onKeyDown={(e) => {
                if (e.repeat && e.code === "Space") e.preventDefault();
              }}
            >
              Launch comet
            </button>
          </aside>
        </section>
      ) : (
        <section className={styles.pauseBox}>
          <p className={styles.kicker}>{host.playerLabel ?? "Orbit Breaker"}</p>
          <h1>
            {screen === "result"
              ? game.phase === "won"
                ? "Chart complete"
                : "Comet lost"
              : screen === "countdown"
                ? "Resuming in " + count
                : screen === "restart"
                  ? "Restart this chart?"
                  : "Game paused"}
          </h1>
          <p>
            Stage {game.stage} · {game.score} points · {game.lives} lives ·{" "}
            {formatTime(seconds)}
          </p>
          {screen === "result" && <p>Personal best · {best} points</p>}
          <div className={styles.actions}>
            {screen === "paused" && (
              <>
                <button
                  className={styles.primary}
                  disabled={host.paused}
                  onClick={startResume}
                >
                  Resume game
                </button>
                <button onClick={() => setScreen("restart")}>Restart</button>
              </>
            )}
            {screen === "restart" && (
              <>
                <button onClick={() => setScreen("paused")}>Keep chart</button>
                <button onClick={start}>Restart chart</button>
                <button onClick={() => setScreen("setup")}>Change setup</button>
              </>
            )}
            {screen === "result" && (
              <>
                <button onClick={start}>Play again</button>
                <button onClick={() => setScreen("setup")}>Change setup</button>
              </>
            )}
          </div>
        </section>
      )}
    </Frame>
  );
}
