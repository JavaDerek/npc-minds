# Prose baselines, 2026-10-18/19 (DeepInfra google/gemma-4-31B-it, the 10-15 harness, 2 tries each)

Counted as in HO2-PROSE-BASELINE: a problem is a prose solve if either try solves it.

## tuning2 (48): 44 solved (41 both tries, 3 one try), 4 never

| id | solved tries |
|---|---|
| 1870 | 0/2 |
| 351 | 0/2 |
| 422 | 0/2 |
| 865 | 0/2 |
| 1089 | 1/2 |
| 1363 | 1/2 |
| 1887 | 1/2 |
| 1024 | 2/2 |
| 1052 | 2/2 |
| 1120 | 2/2 |
| 1141 | 2/2 |
| 1204 | 2/2 |
| 1257 | 2/2 |
| 1351 | 2/2 |
| 1454 | 2/2 |
| 1493 | 2/2 |
| 1561 | 2/2 |
| 1737 | 2/2 |
| 1834 | 2/2 |
| 1838 | 2/2 |
| 1860 | 2/2 |
| 1961 | 2/2 |
| 1980 | 2/2 |
| 2011 | 2/2 |
| 2049 | 2/2 |
| 2100 | 2/2 |
| 2104 | 2/2 |
| 2168 | 2/2 |
| 312 | 2/2 |
| 314 | 2/2 |
| 317 | 2/2 |
| 333 | 2/2 |
| 486 | 2/2 |
| 535 | 2/2 |
| 541 | 2/2 |
| 551 | 2/2 |
| 668 | 2/2 |
| 670 | 2/2 |
| 706 | 2/2 |
| 739 | 2/2 |
| 800 | 2/2 |
| 819 | 2/2 |
| 839 | 2/2 |
| 843 | 2/2 |
| 846 | 2/2 |
| 858 | 2/2 |
| 883 | 2/2 |
| 919 | 2/2 |

## heldout3 (24): 21 solved (18 both tries, 3 one try), 3 never

Counts only (held-out). 90% bar for the final play: ceil(0.9 x prose solves on the playable worlds); on all 24 that is ceil(18.9) = 19.

Logs: $OWN_RAW/2026-10-15-npc-screens/screen/prose-{tuning2,heldout3}-2026-10-19.log, out-{tuning2,heldout3}-2026-10-19/.

## tuning3 (24), 2026-10-19 morning: 22 solved (21 both tries, 1 one try), 2 never

| id | solved tries |
|---|---|
| 334 | 0/2 |
| 436 | 0/2 |
| 392 | 1/2 |
| 1028 | 2/2 |
| 1076 | 2/2 |
| 1161 | 2/2 |
| 1274 | 2/2 |
| 1488 | 2/2 |
| 1498 | 2/2 |
| 1607 | 2/2 |
| 1622 | 2/2 |
| 1665 | 2/2 |
| 1703 | 2/2 |
| 1719 | 2/2 |
| 1782 | 2/2 |
| 1796 | 2/2 |
| 1943 | 2/2 |
| 412 | 2/2 |
| 544 | 2/2 |
| 795 | 2/2 |
| 824 | 2/2 |
| 914 | 2/2 |
| 916 | 2/2 |
| 975 | 2/2 |

Target (T3-LOOP.md): ceil(0.9 x prose solves on the playable tuning3 worlds); with all 24 playable, ceil(19.8) = **20**.
