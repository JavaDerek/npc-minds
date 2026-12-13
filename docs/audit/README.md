# Held-out world audit

Derek audits **6 of the 24** authored held-out worlds by hand before any held-out play (DESIGN, step-1 follow-ups). The six were picked by seed **20261017** (`src/audit/audit.ts`, `pickAuditIds`: CPython-compatible `random.sample` over the held-out id list in `data/macgyver/heldout.json`), never by eye.

Each page shows the problem text beside the world. Its structural flags come from the world's shape only (a goal that names a join, an improvisable length, a property only one item carries, one ruling that reaches the goal, a top tier needing no second opinion); the reviewer notes are a reading for leaked solutions. A flag asks you to look. It is not a verdict.

## The six

- [macgyver-987](macgyver-987.md)
- [macgyver-779](macgyver-779.md)
- [macgyver-1756](macgyver-1756.md)
- [macgyver-1495](macgyver-1495.md)
- [macgyver-2094](macgyver-2094.md)
- [macgyver-720](macgyver-720.md)

## Signing off

Held-out play (`npm run play -- heldout`) is refused until `docs/audit/SIGNOFF.md` exists. Write it when you are content with the six -- what you checked, and anything you want changed first.
