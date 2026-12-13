# Run 19 — 20 tuning problems, final code, stop at the first failure (prediction, committed before the run)

Derek's choice (b): stop at the first failure, skipping the four known plan-quality/authoring losses (1402, 429,
1804, 1641 — Gemma's plans fail and the prose referee agrees, or the world cannot express the move), so a stop means
something new. Code: 839b04c (functionally 83d7797). Order: the tuning list without those four:
652 630 1376 1226 1627 1633 359 344 1902 623 915 1180 1259 2095 1890 1967 1583 1850 1827 1253.
A failure = not solved, or solved but rejected 0/2 by the prose referee.

**Prediction: it stops before the end (~85%).** 1850 (stakes with no length, L9) is near-certain to fail if reached;
before it, likely stops are 1226 (marginal), 1633, 359 (Gemma's prod plan), 1259 (marginal). Most likely stop: 1226.
