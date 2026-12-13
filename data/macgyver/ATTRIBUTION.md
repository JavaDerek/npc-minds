# MacGyver problem text: attribution

The problem text in every list in this folder (`tuning*.json`, `heldout*.json`), and wherever
it is quoted elsewhere in this repository (worlds, authoring prompts, audit pages, reports), comes from the
**MacGyver** dataset, by Tian et al.,
"MacGyver: Are Large Language Models Creative Problem Solvers?" (arXiv:2311.09682,
https://github.com/allenai/MacGyver), licensed under the Apache License 2.0. A copy of that licence is in
`LICENSE` beside this file.

- Source: `data/MacGyver/problem_solution_pair.xlsx` at allenai/MacGyver commit
  `5e3ecc9d1b4b2edca554cc019420b675194709dc`, converted to JSON cell for cell by the 2026-10-15 screen's
  `xlsx2json.py` (the screen's `macgyver.json`, sha256 recorded in each list as `sourceSha256`).
- Modifications: none to any problem's text. These files hold a selection of rows (id and problem text
  only); no solutions or labels are copied.
