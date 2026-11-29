import { useEffect, useRef, useState } from "react";
import { fetchThisWeek } from "../../api.js";
import { useTwoUsers } from "../../useTwoUsers.js";
import { GlassSlide, GlassCard, RunnerHead, GlassStat, Loading, glowRgba } from "../glass.jsx";
import { useSlideRevealed } from "../SlideStage.jsx";
import { RUNNER_COLORS, RUNNER_RGB } from "../../utils.js";

// Days of the week still to come after today (Mon–Sun weeks).
function daysLeft() {
  const idx = (new Date().getDay() + 6) % 7; // 0 = Monday
  return 6 - idx;
}

// --- Motion (design kit: GoalBar, "Motion, on open") ------------------------
// Timings and keyframes are copied from the kit's GoalBar preview. Everything
// plays once, when the slide's content is on screen; nothing loops.
const OVERSHOOT = 3; // points past the value before easing back (under target)
const REBOUND = 3.5; // points a full bar springs back off the end
const DUR_PART = 700;
const DUR_FULL = 800;
const SPARKS = 9;
const TEXT_1 = "#f3f4f6";
const TEXT_3 = "#8f95a3";

const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

function barKeyframes(target) {
  if (target >= 100) {
    // accelerate into the end, bounce off, settle full
    return [
      { width: "0%", easing: "cubic-bezier(.45,0,.85,.6)" },
      { width: "100%", offset: 0.55, easing: "cubic-bezier(.2,.7,.4,1)" },
      { width: `${100 - REBOUND}%`, offset: 0.75, easing: "cubic-bezier(.45,0,.55,1)" },
      { width: "100%" },
    ];
  }
  // fast fill past the value, ease back onto it
  return [
    { width: "0%", easing: "cubic-bezier(.22,.8,.36,1)" },
    { width: `${target + OVERSHOOT}%`, offset: 0.65, easing: "cubic-bezier(.45,0,.55,1)" },
    { width: `${target}%` },
  ];
}

// Nine small sparks from the end of the bar: the runner's colour, every third
// white, gone within 0.75s.
function burstSparks(track, color) {
  for (let k = 0; k < SPARKS; k++) {
    const s = document.createElement("i");
    s.className = "goal-spark";
    const c = k % 3 === 0 ? TEXT_1 : color;
    const size = 3 + Math.random() * 2.5;
    Object.assign(s.style, {
      width: `${size}px`,
      height: `${size}px`,
      margin: `${-size / 2}px 0 0 ${-size / 2}px`,
      background: c,
      boxShadow: `0 0 6px ${c}`,
    });
    track.appendChild(s);
    const ang = ((-170 + (k / (SPARKS - 1)) * 260 + (Math.random() * 16 - 8)) * Math.PI) / 180;
    const dist = 16 + Math.random() * 14;
    const dx = Math.cos(ang) * dist;
    const dy = Math.sin(ang) * dist;
    s.animate(
      [
        { opacity: 0, transform: "translate(0,0) scale(.6)" },
        { opacity: 1, transform: `translate(${dx * 0.35}px,${dy * 0.35}px) scale(1)`, offset: 0.15 },
        { opacity: 0, transform: `translate(${dx}px,${dy + 3}px) scale(.3)` },
      ],
      { duration: 520 + Math.random() * 220, delay: Math.random() * 60, easing: "cubic-bezier(.15,.7,.3,1)" }
    ).onfinish = () => s.remove();
  }
}

/**
 * One runner's weekly goal: the percentage at hero, the lit bar on its unlit
 * track, and the raw figures beneath. On reveal the bar fills with a spring and
 * the number counts up with it; a met goal bounces off the end of the track,
 * pulses the dashed 100% marker, throws sparks and pops "Goal Met".
 */
function GoalCard({ users, i, km, goal, left }) {
  const pct = Math.round((km / goal) * 100);
  const target = Math.min(100, Math.max(0, pct));
  const met = pct >= 100;
  const revealed = useSlideRevealed();
  const reduced = useRef(reducedMotion()).current;

  const [shown, setShown] = useState(reduced ? pct : 0);
  const fillRef = useRef(null);
  const trackRef = useRef(null);
  const markerRef = useRef(null);
  const metRef = useRef(null);

  useEffect(() => {
    const fill = fillRef.current;
    if (!revealed || !fill) return undefined;
    if (reduced) {
      fill.style.width = `${target}%`;
      setShown(pct);
      return undefined;
    }

    const anims = [];
    const timers = [];
    const dur = met ? DUR_FULL : DUR_PART;
    anims.push(fill.animate(barKeyframes(target), { duration: dur, fill: "forwards" }));

    // The number lands as the bar first arrives, and never overshoots.
    let raf;
    const countDur = dur * (met ? 0.55 : 0.65);
    const t0 = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - t0) / countDur);
      setShown(Math.round(easeOutCubic(t) * pct));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    if (met) {
      const land = dur * 0.55;
      const glow = `rgba(${RUNNER_RGB[i]},`;
      if (markerRef.current) {
        anims.push(
          markerRef.current.animate(
            [{ transform: "scaleY(1)" }, { transform: "scaleY(1.35)" }, { transform: "scaleY(1)" }],
            { duration: 360, delay: land, easing: "cubic-bezier(.3,.7,.4,1)" }
          )
        );
      }
      timers.push(setTimeout(() => trackRef.current && burstSparks(trackRef.current, RUNNER_COLORS[i]), land));
      if (metRef.current) {
        anims.push(
          metRef.current.animate(
            [
              { transform: "scale(1)", color: TEXT_3, textShadow: `0 0 0 ${glow}0)` },
              { transform: "scale(1.2)", color: TEXT_1, textShadow: `0 0 18px ${glow}.75)`, offset: 0.2 },
              { transform: "scale(.95)", color: TEXT_1, textShadow: `0 0 14px ${glow}.6)`, offset: 0.38 },
              { transform: "scale(1.05)", color: TEXT_1, textShadow: `0 0 12px ${glow}.5)`, offset: 0.52 },
              { transform: "scale(1)", color: TEXT_1, textShadow: `0 0 10px ${glow}.45)`, offset: 0.66 },
              { transform: "scale(1)", color: TEXT_3, textShadow: `0 0 0 ${glow}0)` },
            ],
            { duration: 950, delay: land, easing: "cubic-bezier(.3,.7,.4,1)" }
          )
        );
      }
    }

    return () => {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      anims.forEach((a) => a.cancel());
    };
  }, [revealed]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <GlassCard runner={i}>
      <RunnerHead users={users} i={i} />
      <GlassStat value={shown} unit="%" size="hero" stepAt={4} />
      <div>
        {/* The lit mark on its unlit track. Past 100% the fill stops at the
            end; the number above says by how much, and the dashed marker
            (target, not data) holds 100%. */}
        <div ref={trackRef} className="relative h-5 rounded-full bg-unlit">
          <div
            ref={fillRef}
            className="h-full rounded-full"
            style={{
              width: reduced ? `${target}%` : 0,
              background: RUNNER_COLORS[i],
              boxShadow: `0 0 22px ${glowRgba(i)}`,
            }}
          />
          {met && (
            <span
              ref={markerRef}
              className="absolute -top-[10px] -bottom-[10px] w-0 border-l-4 border-dashed border-chalk"
              style={{ left: "98%" }}
            />
          )}
        </div>
        {/* Two captions on one row keep caption-pair-gap (24px) between them. */}
        <div className="flex items-baseline justify-between gap-6 mt-4 whitespace-nowrap">
          <span className="t-caption text-soft">
            {/* Whole km: the percentage carries the precision. */}
            {Math.round(km)} of {Math.round(goal)} km
          </span>
          <span ref={metRef} className="t-caption text-muted inline-block origin-[100%_60%]">
            {met ? "Goal Met" : left === 0 ? "last day" : `${left} day${left > 1 ? "s" : ""} left`}
          </span>
        </div>
      </div>
    </GlassCard>
  );
}

/**
 * Weekly goal, head-to-head. The percentage is the number (hero); the bar
 * shows it, and "32 of 50 km" is the walk-closer detail. Goals live on the
 * users table (goal_distance_km, set with PATCH /api/users/<id>); the slide is
 * hidden until at least one runner has one (`requires` in slides.jsx).
 */
export default function GoalSlide({ users }) {
  const weeks = useTwoUsers(fetchThisWeek, users);
  if (!weeks[0] && !weeks[1]) return <Loading what="this week" />;

  const shown = (users || []).slice(0, 2);
  const left = daysLeft();

  return (
    <GlassSlide cols={shown.length || 1}>
      {shown.map((u, i) =>
        u.goal_distance_km ? (
          <GoalCard
            key={u.id}
            users={users}
            i={i}
            km={weeks[i]?.total_distance_km ?? 0}
            goal={u.goal_distance_km}
            left={left}
          />
        ) : (
          <GlassCard key={u.id} runner={i}>
            <RunnerHead users={users} i={i} />
            <p className="t-caption text-muted">No weekly goal set</p>
          </GlassCard>
        )
      )}
    </GlassSlide>
  );
}
