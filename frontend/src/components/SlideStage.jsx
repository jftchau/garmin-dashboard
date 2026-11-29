import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

// The loading state between slides (design kit: SlideSkeleton).
//
// A slide renders <Loading /> while its data is in flight. Loading draws
// nothing itself: it tells the stage, and the stage decides what the screen
// shows, so the timing rules live in one place instead of in every slide:
//
//   - a load faster than SHOW_AFTER goes straight to the content;
//   - otherwise the slide's cards show as blank glass with one sweep of light,
//     held for at least MIN_SHOWN so it never flashes;
//   - content replaces it with a CROSSFADE, and only then is the slide
//     "revealed": its own motion plays and the 14s dwell starts (App.jsx).

const SHOW_AFTER = 250;
const MIN_SHOWN = 400;
const CROSSFADE = 240;

const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

const LoadCtx = createContext(null);
const RevealCtx = createContext(true);

// True once the slide's content is fully on screen. Slide motion (GoalBar)
// waits for it, so it never plays behind a skeleton or mid-crossfade.
export const useSlideRevealed = () => useContext(RevealCtx);

export function Loading() {
  const ctx = useContext(LoadCtx);
  useLayoutEffect(() => {
    if (!ctx) return undefined;
    ctx.start();
    return ctx.end;
  }, [ctx]);
  return null;
}

// One blank glass surface per card: two side by side for a runner slide
// (`pair`), one full-width card otherwise (`full`). Same grid as GlassSlide.
function Skeleton({ cards }) {
  return (
    <div
      className="flex-1 min-h-0 grid gap-5 px-10 pt-[18px] pb-7"
      style={{ gridTemplateColumns: `repeat(${cards}, minmax(0, 1fr))` }}
    >
      {Array.from({ length: cards }, (_, k) => (
        <div key={k} className="skeleton-card" />
      ))}
    </div>
  );
}

/**
 * Wraps one slide. Re-mount it per slide (key by slide id) so each slide
 * starts from "waiting". `cards` is the skeleton's card count; `onReveal`
 * fires once the content is fully on screen.
 */
export function SlideStage({ cards = 2, onReveal, children }) {
  const reduced = useMemo(reducedMotion, []);
  const fade = reduced ? 0 : CROSSFADE;

  const count = useRef(0);
  const [loading, setLoading] = useState(true);
  const ctx = useMemo(
    () => ({
      start() {
        count.current += 1;
        setLoading(true);
      },
      end() {
        count.current = Math.max(0, count.current - 1);
        if (count.current === 0) setLoading(false);
      },
    }),
    []
  );
  // Children's layout effects run first, so by now any <Loading /> has
  // registered; a slide that never rendered one is ready already.
  useLayoutEffect(() => {
    if (count.current === 0) setLoading(false);
  }, []);

  // wait → (skeleton →) content → revealed
  const [phase, setPhase] = useState("wait");
  const [skeletonSeen, setSkeletonSeen] = useState(false);
  const shownAt = useRef(0);

  useEffect(() => {
    if (phase !== "wait") return undefined;
    if (!loading) {
      setPhase("content");
      return undefined;
    }
    const t = setTimeout(() => {
      shownAt.current = performance.now();
      setSkeletonSeen(true);
      setPhase("skeleton");
    }, SHOW_AFTER);
    return () => clearTimeout(t);
  }, [phase, loading]);

  useEffect(() => {
    if (phase !== "skeleton" || loading) return undefined;
    const left = Math.max(0, MIN_SHOWN - (performance.now() - shownAt.current));
    const t = setTimeout(() => setPhase("content"), left);
    return () => clearTimeout(t);
  }, [phase, loading]);

  useEffect(() => {
    if (phase !== "content") return undefined;
    const t = setTimeout(() => setPhase("revealed"), fade);
    return () => clearTimeout(t);
  }, [phase, fade]);

  useEffect(() => {
    if (phase === "revealed") onReveal?.();
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  const showContent = phase === "content" || phase === "revealed";
  const showSkeleton = phase === "skeleton" || (skeletonSeen && phase === "content");
  const transition = fade ? `opacity ${fade}ms ease` : "none";

  return (
    <LoadCtx.Provider value={ctx}>
      <RevealCtx.Provider value={phase === "revealed"}>
        <div className="flex-1 min-h-0 relative flex flex-col">
          <div className="flex-1 min-h-0 flex flex-col" style={{ opacity: showContent ? 1 : 0, transition }}>
            {children}
          </div>
          {showSkeleton && (
            <div
              className={`absolute inset-0 flex flex-col pointer-events-none ${reduced ? "" : "skeleton-sweep"}`}
              style={{ opacity: phase === "skeleton" ? 1 : 0, transition }}
            >
              <Skeleton cards={cards} />
            </div>
          )}
        </div>
      </RevealCtx.Provider>
    </LoadCtx.Provider>
  );
}
