# Held-out world audit (heldout2)

Derek audits **6 of the 24** authored worlds of `heldout2` by hand before any play of it (DESIGN, step-1 follow-ups). The six were picked by seed **20261017** (`src/audit/audit.ts`, `pickAuditIds`: CPython-compatible `random.sample` over the id list in `data/macgyver/heldout2.json`), never by eye.

Each page shows the problem text beside the world. Its structural flags come from the world's shape only (a goal that names a join, an improvisable length, a property only one item carries, one ruling that reaches the goal, a top tier needing no second opinion); the reviewer notes are a reading for leaked solutions. A flag asks you to look. It is not a verdict.

## The six

- [macgyver-1840](macgyver-1840.md)
- [macgyver-1825](macgyver-1825.md)
- [macgyver-1312](macgyver-1312.md)
- [macgyver-1037](macgyver-1037.md)
- [macgyver-1821](macgyver-1821.md)
- [macgyver-1463](macgyver-1463.md)

## Signing off

Play of this set (`npm run play -- heldout2`) is refused until `docs/audit/SIGNOFF.md` has a section headed `## heldout2 sign-off`; an earlier set's sign-off does not count. Write it when you are content with the six -- what you checked, and anything you want changed first.
