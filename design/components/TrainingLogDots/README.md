One dot per activity on a Monday-start week grid, area proportional to distance, beside the month's count at `hero`.

**Every run is filled in the runner's colour** (`runner-a` / `runner-b`), with no halo, and the latest run is not singled out (changed 2026-11-29). The month reads as a pattern of that runner's colour against the faint rest days, which is the point of the slide. This is a deliberate exception to the v2 rule "one lit mark per chart": here every dot is the data, not a reference. Not yet reviewed on the Pi.

Dot diameter runs from 22px (a short run) to 64px (the longest in the window); area, not diameter, tracks distance: diameter = `base * sqrt(km / max_km)`. At 2.25 m a dot's size survives where a cell's shade does not, which is why this replaces the calendar heatmap.

**Cross-training is a 22px ring** in `text-3`: told apart from runs by shape, not hue, so it stays distinct from the coloured run dots. Rest days are a faint 10px dot, so a sparse week still reads as a calendar.

**Weeks start Monday**, matching the streak slide. Confirm the backend agrees before building on it.
