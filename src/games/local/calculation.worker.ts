import type { Options } from "./table";
import type { Pool } from "../billiards/engine";
type Request = {
  id: string;
  type: "shot" | "opponent";
  state: unknown;
  options: Options;
  action?: string;
};
self.onmessage = async ({ data }: MessageEvent<Request>) => {
  try {
    if (data.id === "billiards") {
      const { pool } = await import("../billiards/engine");
      const state = data.state as Pool;
      const value =
        data.type === "shot"
          ? pool.move(state, data.action!, data.options)
          : pool.bot!(state, data.options);
      self.postMessage({ value });
    } else if (
      data.id === "checkers" ||
      data.id === "connect-four" ||
      data.id === "reversi"
    ) {
      const { strategy } = await import("./strategy");
      const engine = strategy(data.id);
      self.postMessage({
        value: engine.bot!(
          data.state as ReturnType<typeof engine.start>,
          data.options,
        ),
      });
    }
  } catch {
    self.postMessage({ error: true });
  }
};
