# Picture judge: inputs and results

A trial of whether a vision model can catch, in review pictures, the faults maintainers caught by eye. The report is [`../picture-judge.md`](../picture-judge.md). This folder holds what it was made from.

- `targets.json`: 122 pictures to take, from 86 commits of real pull requests. `kind` is `faulty` (42, a fault a maintainer named), `fine` (45) or `after` (35, the same fault after its fix). `fault` uses the names in `rubric.md`, and `pr` and `note` say where it came from.
- `rubric.md`: the blind judge's prompt, with ten named faults and a JSON answer.
- `blind.py`: copies the downloaded pictures to random names, writes `key.json`, and makes batches of 20.
- `shoot.mjs.txt` and `picture-judge.yml.txt`: copies of the picture job in andyszy/opencities-runner-lab (`picture-judge/shoot.mjs`, `.github/workflows/picture-judge.yml`). It checks out each exact commit, keeps only that place, and takes framed views on Linux with SwiftShader. These pictures come from the lab's framing harness, not from `site/scripts/shots.mjs` or the review pictures in `pull-request.mjs`.

- `pictures.json`: every reading of every picture, by model, under its original name. `results.json`: the same, gathered by target.
- `score.py`: prints every table in the report from these files (`python3 score.py`).
- `visibility.json`: which of 26 faulty targets show their fault in the picture, from one person's look.
- `caught.jpg`, `missed.jpg`: the two pictures shown in the report.

What was done: each picture was run blind through two models (one GPT-class, one Claude-class), three readings each. Then each fault was scored by catches on `faulty`, false alarms on `fine` and `after`, and disagreement between readings, to say which faults a picture judge can carry.
