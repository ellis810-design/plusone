"use client";

// Tiny context that lets a page-scoped engine (ProfilePhysics) tell the
// global ambient SparksCanvas to pause itself, so we don't run two
// engines in parallel. Provided in the (app) layout; consumed by both
// SparksCanvas and ProfilePhysics.

import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";

interface AmbientCtx {
  paused: boolean;
  acquire: () => () => void; // returns release-fn
}

const Ctx = createContext<AmbientCtx>({
  paused: false,
  acquire: () => () => {},
});

export function useAmbient() {
  return useContext(Ctx);
}

export function AmbientProvider({ children }: { children: ReactNode }) {
  const [paused, setPaused] = useState(false);
  const refCount = useRef(0);

  const acquire = useCallback(() => {
    refCount.current += 1;
    if (refCount.current === 1) setPaused(true);
    return () => {
      refCount.current = Math.max(0, refCount.current - 1);
      if (refCount.current === 0) setPaused(false);
    };
  }, []);

  return <Ctx.Provider value={{ paused, acquire }}>{children}</Ctx.Provider>;
}
