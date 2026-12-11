# Stage 9 – README, CI and GitHub

## README
The first thing a recruiter sees. Leads with results (numbers + charts), then how to run, then design decisions:
the "why" is what separates a portfolio project from a tutorial copy.

## GitHub Actions CI (`.github/workflows/ci.yml`)
- **CI = Continuous Integration:** every push is automatically tested on a clean GitHub-hosted Linux machine.
- **Workflow → jobs → steps.** `test` installs deps and runs pytest; `docker` (`needs: test`) builds the image,
  starts it and polls `/health` until it answers (a **smoke test**).
- Proves the project works on a machine that isn't yours, from a fresh clone.
- `cache: pip` reuses downloads between runs. The README badge shows pass/fail live.
