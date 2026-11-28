"use client";
import { LocalTable, type SpecialProps } from "@/components/local/table";
import { pool, type Pool } from "@/games/billiards/engine";
import { createContext, useContext } from "react";
import { PoolField, ShotControls, useAim } from "./field";
const Aim = createContext<ReturnType<typeof useAim> | null>(null);
function Field({ state, act, frame, locked }: SpecialProps<Pool>) {
  const aim = useContext(Aim)!;
  return (
    <PoolField
      state={state}
      balls={state.frames[frame] ?? state.balls}
      angle={aim.angle}
      setAngle={aim.setAngle}
      action={locked ? () => {} : act}
      placement={aim.placement}
    />
  );
}
function Controls({ state, act, locked }: SpecialProps<Pool>) {
  const aim = useContext(Aim)!;
  return locked ? null : <ShotControls state={state} aim={aim} act={act} />;
}
const frames = (s: Pool) => s.frames.length;
export default function Play() {
  const aim = useAim();
  return (
    <Aim.Provider value={aim}>
      <LocalTable
        id="billiards"
        engine={pool}
        Field={Field}
        Controls={Controls}
        frames={frames}
      />
    </Aim.Provider>
  );
}
