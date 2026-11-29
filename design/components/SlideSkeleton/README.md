The loading state between slides: the slide's cards with no content, each card's whole surface the placeholder, crossed by one soft sweep of light. It replaces the "Loading …" text.

**Two skeletons cover every slide.** Each slide declares its layout and that is all the skeleton needs; nothing about the slide's data.

| Layout | Skeleton | For |
| --- | --- | --- |
| `pair` | two glass cards side by side, the `SlideFrame` grid | every Jeffrey / Eugenia slide |
| `full` | one full-width glass card | charts and combined slides |

**Nothing is drawn inside a card.** No runner names, dots, number blocks or caption bars: the card is one placeholder surface. The header stays real (page counter, slide title, sync status), because the title is known before the data, and the room's haze stays.

**The surface.** The card keeps its glass edge, inset highlight and drop shadow; its fill is `glass-fill` plus a white .035 (rgba(255,255,255,.085) in all). The sweep is a 100° band of white at .09, 1024px wide, crossing left to right in 1.26s and resting 0.54s (1.8s loop). It is fixed to the screen, not the card, so on a `pair` slide one band crosses both cards in turn.

**Timing.**

- The old slide fades out as the header changes, at once.
- The skeleton appears only if the data is slower than 250ms; a fast load goes straight to the content.
- Once shown, it stays at least 400ms, so it never flashes.
- Content replaces it with a 240ms crossfade; then the slide's own motion plays (GoalBar fill, count-up, goal met).
- The header's progress rule starts when the content is on screen, so a slow load never shortens a slide's 14s.
- `prefers-reduced-motion: reduce`: the surface, no sweep, no fades.

The preview shows each skeleton at rest; it has no controls, and neither does the kiosk.
