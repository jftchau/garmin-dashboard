The weekly goal: a percentage at `stat-xl`, one lit bar on an unlit track, and the raw figures in the walk-closer tier, filled with a spring when the page opens.

The percentage is the component. "32 of 50 km" is a 38px `caption`: if you can read only one thing from the sofa, 64 is more useful than 32 of 50. The two captions keep at least `caption-pair-gap` (24px) between them; the status word for a met goal is "Goal Met" ("Goal Reached" does not fit beside "41 of 40 km" at 38px).

**One lit mark.** The fill is the runner's colour with its `mark-halo`; the track is `mark-unlit`. Lit against unlit measures 4.82:1 for Jeffrey and 3.32:1 for Eugenia, both above 3:1.

**Over 100% the fill caps** at the end of the track, and a dashed `text-1` marker holds the 100% position. Dashed because it means "target, not data". (v1 also needed it dashed because the old cyan collapsed into white for colour-blind viewers; the v2 blue does not.)

**Motion, on open.** Both runners at once, no stagger. The preview's script holds the exact keyframes; copy them.

- Under target: the bar fills past its value by 3 points and eases back onto it, 700ms. The percentage counts up from 0 with ease-out and lands as the bar first arrives (65%); it never overshoots.
- At or over 100%: the bar accelerates into the end of the track, springs back 3.5 points and settles, 800ms. The count lands as the bar first hits the end (55%).
- Goal met, as the bar lands: the dashed marker pulses once; nine 3–5.5px sparks (runner colour, every third `text-1`) burst 16–30px from the end of the bar and fade within 0.75s; "Goal Met" springs to 120%, lights `text-1` with a glow of the runner's colour and settles back to `text-3`, 950ms.
- `prefers-reduced-motion: reduce`: final state, no motion.
- The motion plays by itself, once, when the slide opens. The card has no controls: nothing to tap, no replay.

Needs a `goal_distance_km` column on `users`. The kiosk has no settings UI, so it is set the same way names are: `PATCH /api/users/<id>`.
