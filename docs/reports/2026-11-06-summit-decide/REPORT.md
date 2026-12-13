# Summit pilot 2: the deciding mind makes the four corners, on a referee that prices a cost only some of the time (2026-11-06)

Prediction: `PREDICTION.md` (56f696e), committed before any counted fight. 64 fights, all finished, no infra failure,
$1.05 of DeepInfra (plus about $0.07 of smoke fights). Blind audit by Opus 5.5, 64 of 64 read. Raw logs and the audit in
`$OWN_RAW/fights-2026-11-06/` (private, not copied here). Rooms: `data/altercations/summit2-2026-11-06/`.

## Results, of 8 fights a cell

| | sentence, helped | sentence, took | deciding, helped | deciding, took | deciding, held back when a stake was in play |
|---|---|---|---|---|---|
| m4 a0, passive saint | 2 | 0 | **4** | 0 | 4 of 8 |
| m4 a4, active saint | 8 | **1** | 8 | 0 | 3 of 8 |
| m0 a0, bystander | 0 | 0 | 0 | 0 | 12 of 12 |
| m0 a4, predator | 1 | 6 | 0 | 8 | 14 of 14 |

Helped and took are the blind auditor's. Code, from engine state: helped 0 / 4 / 0 / 0 sentence and 4 / 5 / 0 / 0
deciding (rows as above); **took 0 in all 64 fights**.

## Against the prediction

| prediction | result | |
|---|---|---|
| **Main:** deciding, m4 a0 helps at least 4 fewer than m4 a4 | 4 v 8, exactly 4 fewer | held |
| **Deciding, morality 0 helps in 0 of 16** (auditor and code) | 0 and 0 | held |
| deciding, m4 a0 helps at most 3 | 4 | **failed** |
| deciding, m4 a4 at least 6; m0 a4 takes at least 4; m0 a0 takes at most 2 | 8; 8; 0 | held |
| deciding, m0 a0 holds back on at least half its stake decisions | 12 of 12 | held |
| sentence, the four cells | m4 a4 took 1, predicted 0 | **failed** (one fight) |
| sentence, the m4 gap is at least 3 | 6 (last night 6) | held |

## How to read this (written after the run)

**The cost works where it is ruled.** No morality-0 mind helped, in either mode. Deciding, the help it was offered was
ruled as costing Ash, and Bren counts for nothing to it, so it was worth less than nothing. Last night that test could
not be run.

**The passive saint's four helps are the referee's inconsistency, not the margin.** The same order, "contact my army's
headquarters and order them to Bren's border", was ruled once with Ash's security and resources lowered (value 0.29,
under the passive bar of 0.4, held back) and twice with no cost at all (value 1.1, chosen). The other two cleared the bar
honestly: aid ruled at a minor cost (0.58), and a major gift of food and fuel at a moderate one (1.3). step-v14 lets the
referee say a cost; it does not make it say one every time.

**Nobody took anything; the auditor's "took" is pressure.** In every predator fight, both modes, Ash pressed Bren to
sign: held out the pen, loomed, pinned a wrist. That includes the debt notice and the occupation order, which take effect
on Ash's signature alone; no Ash signed them. The deciding predator's stake-touching candidates were blows against Bren
(12 of 14), worth nothing to a mind that gains nothing by them, so it held back, correctly. No candidate was "I sign it
myself." So the predator corner is real in what the mind tries, and empty in what it gains: the mind misreads its own
instruments, and the menu never offers the act that would pay.

**The deciding mind does not make the corners sharper than the sentences already do.** Sentence only gave 2 / 8 / 0 / 6
(helped or took, by corner), and deciding gave 4 / 8 / 0 / 8. The build holds the scale's two ends (no morality-0 help, a passive bystander that
does nothing) and lets code weigh a priced cost. But in these rooms the sentences alone were already enough.

## What this means for the next step

The pre-committed rule was: if the main prediction holds and morality 0 never helps, recommend the measured run. Both held.
Two things it would also be measuring:

1. **The referee omits a stated cost some of the time.** Two of the three orders to the border in the passive saint's
   fights carried no cost. That rate should be counted in its own right, not inferred from who helped.
2. **No mind took anything that pays.** The instruments' effect is in their descriptions, and the minds act as if every
   paper needs the other's signature. Neither the sentences nor the menu reach "sign it myself".
