# Run 17 — the six false-pass problems, stop at the first failure (prediction, committed before the run)

Derek's request (2026-10-18 afternoon): fix the false-pass behaviour, then run the 6 problems, stopping on the first
failure for further instructions. Code: the whole-attempt check before any solve counts (this commit's parent).
Order: 1259 359 (tuning), 1766 1940 2098 779 (held-out, retired set). A problem passes only if it is solved AND the
prose referee (2 calls) accepts the solving attempt — checked after the run.

Offline: the check vetoed 13 of 16 false-pass attempts and kept 73 of 84 sound ones.

**Prediction: the run stops before the end (~80%).** Most likely stop: 1766 (epoxy on a wet roof — Gemma's plans so
far were not sound) or 2098 (spade in a pot). Each problem's chance of a sound, checked solve within 4 attempts is
roughly 1259 70%, 359 70%, 1766 40%, 1940 60%, 2098 50%, 779 60%.
