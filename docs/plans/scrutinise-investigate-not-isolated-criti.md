---
slug: scrutinise-investigate-not-isolated-criti
goal: the rubric stager cannot be tricked into writing outside the project, and the create skill tells the model what to do when the preflight fails, warns on every unknown preflight result and no longer misstates when the critic is blocked
level: feature
parent: docs/plans/investigate-not-isolated-criti.md
children: []
priority: P1
classification: in-scope (fix round on merged code from an isolated /scrutinise of 719fb8e, beb403a and 753e9a7; reviewer found 0 Architecture findings, so no decided rule is broken: ARCH-VERIFY-29, ARCH-PLUGIN-42/43, ARCH-DIRECTIONS-16 checks hold). Owner decisions D1-D4 of docs/plans/investigate-not-isolated-criti.md stand.
tracker_rows: [scrutinise-investigate-not-isolated-criti#scrutinise-critic-prep, scrutinise-investigate-not-isolated-criti#scrutinise-create-prose, scrutinise-investigate-not-isolated-criti#scrutinise-round2]
guards:
  blast_radius: done
  completeness_sweep: done
  blind_rederivation: skipped(scrutinise hand-off: every finding comes from an isolated reviewer with file:line and a reproduction; the earlier investigate plan took the same route)
coverage:
  contract:      1.2, 2.3 (no shared contract changes: critic-prep's JSON fields and ISOLATION_REASONS are unchanged; only the config-unreadable `message` text names the file)
  data:          N/A(no persistence; stageRubric still writes only <project>/.artist/rubric.md)
  config:        1.4 (message says which craftsman config file is malformed and that craftsman ignores it)
  security:      1.1, 1.2, 1.3 (temp file opened with O_EXCL and a random name; directory re-checked before the rename)
  tests:         1.1, 1.4, 2.1 (failing-first tests in scripts/critic-prep.test.mjs and scripts/critic-prep-wiring.test.mjs; Loop pin re-pinned at 2.5)
  observability: 2.2 (a malformed or missing config now reaches the user instead of being silent)
  interface:     2.2, 2.3 (SKILL.md Setup step 3 and Loop step 6 wording)
  docs:          2.4 (CHANGELOG existing bullet)
  rollback:      revert the merge; no contract or data change
units:
  - id: 1
    scope_id: scrutinise-critic-prep
    project: "."
    depends_on: []
    module: scripts/critic-prep.mjs (stageRubric temp file, config-unreadable message) + tests
    language: javascript (node ESM)
    security: high
    scope:
      read: [scripts/critic-prep.mjs, scripts/critic-prep.test.mjs, skills/create/references/rubric.md]
      docs: [docs/architecture/verify.rules.md, docs/architecture/plugin.rules.md]
      write: [scripts/critic-prep.mjs, scripts/critic-prep.test.mjs]
    arch: [ARCH-VERIFY-11, ARCH-VERIFY-29, ARCH-PLUGIN-03, ARCH-PLUGIN-43]
    tooling: { implementer: implementer, gates: [security-auditor], skills: [test-driven-development], guards: [secrets-scan], mcp: [] }
  - id: 2
    scope_id: scrutinise-create-prose
    project: "."
    depends_on: []
    module: skills/create/SKILL.md (Setup step 3, Loop step 6) + CHANGELOG + wiring test + Loop pin
    language: markdown (+ node test)
    security: normal
    scope:
      read: [skills/create/SKILL.md, CHANGELOG.md, README.md, scripts/critic-prep.mjs, scripts/critic-prep-wiring.test.mjs, scripts/directions.test.mjs]
      docs: [docs/architecture/plugin.rules.md, docs/architecture/directions.rules.md, docs/architecture/verify.rules.md]
      write: [skills/create/SKILL.md, CHANGELOG.md, scripts/critic-prep-wiring.test.mjs, scripts/directions.test.mjs]
    arch: [ARCH-PLUGIN-08, ARCH-PLUGIN-42, ARCH-PLUGIN-43, ARCH-DIRECTIONS-13, ARCH-DIRECTIONS-16, ARCH-VERIFY-11]
    tooling: { implementer: implementer, gates: [], skills: [test-driven-development], guards: [secrets-scan], mcp: [] }
  - id: 3
    scope_id: scrutinise-round2
    project: "."
    depends_on: []
    module: skills/create/SKILL.md Loop step 6 + critic-prep.mjs hardening + tests + Loop pin (round-2 review findings)
    language: javascript (node ESM) + markdown
    security: high
    scope:
      read: [skills/create/SKILL.md, scripts/critic-prep.mjs, scripts/critic-prep.test.mjs, scripts/critic-prep-wiring.test.mjs, scripts/directions.test.mjs]
      docs: [docs/architecture/plugin.rules.md, docs/architecture/verify.rules.md, docs/architecture/directions.rules.md]
      write: [skills/create/SKILL.md, scripts/critic-prep.mjs, scripts/critic-prep.test.mjs, scripts/critic-prep-wiring.test.mjs, scripts/directions.test.mjs]
    arch: [ARCH-PLUGIN-03, ARCH-PLUGIN-08, ARCH-PLUGIN-42, ARCH-VERIFY-11, ARCH-VERIFY-29, ARCH-DIRECTIONS-13, ARCH-DIRECTIONS-16]
    tooling: { implementer: implementer, gates: [security-auditor], skills: [test-driven-development], guards: [secrets-scan], mcp: [] }
---

# Plan: scrutinise — critic isolation fix round

## Outcome
`critic-prep.mjs` can no longer be made to write outside the project through a planted symlink, and `create` tells the model what to do when the preflight fails, when the config is unreadable, and when the critic is blocked.

## Decisions
No open decisions. The reviewer's fixes are mechanical and each follows a rule the repo already settles (ARCH-VERIFY-29: a uniquely named temp file, nothing written outside the project; craftsman's own `core.mjs:60` writes temp files with `wx`).

## Scope Steps (executable core)

### Step 1 — scrutinise-critic-prep (., javascript, high)
Tooling: implementer implementer · gates security-auditor · skills test-driven-development · guards secrets-scan
Depends on: none
- [ ] 1.1 [F1 · ROOT CAUSE · regression test first] In `scripts/critic-prep.test.mjs`, call the exported `stageRubric(project)` in-process on a temp project after planting `<project>/.artist/.rubric.md.${process.pid}.tmp` as a symlink to a file outside the project; assert the outside file's bytes are unchanged, `<project>/.artist/rubric.md` is a regular file (not a symlink) whose bytes equal `skills/create/references/rubric.md`, and no `.rubric.md.*.tmp` is left. Add a CLI case with `<project>/.artist` as a regular file: exit 2, stdout empty, the file unchanged → accept: the symlink case fails on 753e9a7 (the outside file is overwritten), the regular-file case passes
- [ ] 1.2 [F1 · ARCH-VERIFY-29] `scripts/critic-prep.mjs:115-118`: name the temp file `.rubric.md.${process.pid}.${randomBytes(6).toString("hex")}.tmp` (import `randomBytes` from `node:crypto`) and open it with `flag: "wx"` so any existing entry, a symlink included, is refused; keep the rmSync of the temp file on failure → accept: 1.1 green
- [ ] 1.3 [F2 · LATENT · ARCH-VERIFY-29] After the write and before `renameSync`, `lstat` `dir` again and refuse (remove the temp file, throw `ToolError`) if it is no longer a plain directory or its realpath left the project → accept: `node --test scripts/critic-prep.test.mjs` exit 0; the check is in `stageRubric` between the write and the rename
- [ ] 1.4 [F8 · F9 · regression test first] In `scripts/critic-prep.test.mjs`: a malformed `craftsman.config.json` beside a valid `craftsman.project.json` gives `config-unreadable`, `dispatchable: null`, and a `message` containing the malformed file's name and that craftsman ignores it; then change the `config-unreadable` message in `readConfigs`/`preflight` (`:176-199`, `:226-230`) to name the file and say so (the verdict stays unknown) → accept: the message assertion fails before the change, passes after; the 28 existing cases stay green
- [ ] 1.5 Run `node --test scripts/critic-prep.test.mjs` and `node --test scripts/*.test.mjs` → accept: exit 0 (the 5 `browser integration` tests need Playwright and may fail only in a sandbox: print their names)

### Step 2 — scrutinise-create-prose (., markdown + node test, normal)
Tooling: implementer implementer · gates none · skills test-driven-development · guards secrets-scan
Depends on: none
- [ ] 2.1 [F3 · F4 · F5 · F6 · F7 · F10 · wiring test first] In `scripts/critic-prep-wiring.test.mjs` assert: (a) Setup step 3 tells the model what to do on exit 2 (show stderr to the user and stop); (b) it says to tell the user `message` once and continue when `dispatchable` is not `true` and `reason` is not `not-craftsman`; (c) it says a successful dispatch is still isolated; (d) Loop step 6 no longer says the critic is blocked "unless `"artist:design-critic"` is in `craftsman.config.json`" and refers to the preflight's `dispatchable: true`; (e) the CHANGELOG bullet says older `rounds.json` files that omit `isolated` now show NOT ISOLATED and no longer says "render unchanged" → accept: each fails on the current text
- [ ] 2.2 [F3 · F4 · F5] `skills/create/SKILL.md` Setup step 3 (`:24`): add "Exit 2: show the user stderr and stop"; replace "When `dispatchable` is `false`" with "When `dispatchable` is not `true` and `reason` is not `not-craftsman`"; replace "the rounds then run NOT ISOLATED" with "the rounds will likely run NOT ISOLATED; a successful dispatch is still isolated" → accept: 2.1 (a)-(c) green
- [ ] 2.3 [F6 · inside the pinned Loop] Loop step 6 (`:56`): replace the parenthetical with "(blocked unless the critic-prep preflight said `dispatchable: true`)" → accept: 2.1 (d) green
- [ ] 2.4 [F7 · CHANGELOG] Edit the existing critic-loop bullet (`CHANGELOG.md:9`): older `rounds.json` files that omit `isolated` now show NOT ISOLATED; files with `isolated: true` render unchanged. No new bullet → accept: 2.1 (e) green; one bullet for this feature
- [ ] 2.5 [Loop pin · ARCH-DIRECTIONS-16] Replace only the `## Loop (max 3 rounds)` sha256 at `scripts/directions.test.mjs:992-995` with the value the test reports for the final Loop text; touch nothing else, leave the Stop condition pin → accept: only that hash changed in the diff; `node --test scripts/directions.test.mjs` green
- [ ] 2.6 Run `node --test scripts/*.test.mjs` and `wc -l skills/create/SKILL.md` → accept: exit 0 apart from the sandbox-only browser tests; SKILL.md under 500 lines (ARCH-PLUGIN-08)

### Step 3 — scrutinise-round2 (., javascript + markdown, high) — added after the second isolated review of steps 1-2
Tooling: implementer implementer · gates security-auditor · skills test-driven-development · guards secrets-scan
Depends on: none (steps 1 and 2 are merged)
Findings (isolated reviewer, verified by root at the cited lines): R1 [Warning · Cross-unit] `skills/create/SKILL.md:56` Loop step 6 reads "(blocked unless the critic-prep preflight said `dispatchable: true`)", wrong when the project is not a craftsman project (`dispatchable: null`, message "the critic dispatch is not gated", `critic-prep.mjs:248`) or the config is unreadable; step 6 contradicts Setup step 3 and ARCH-PLUGIN-03, and `scripts/critic-prep-wiring.test.mjs:110` pins the defect. R2 [Suggestion · Correctness] `critic-prep.mjs:98` `realpathSync(dir)` and the cleanup `rmSync` at `:130` can throw a non-ToolError (exit 1 and a stack trace instead of exit 2). R3 [Suggestion · Correctness] `critic-prep.mjs:250-254` the unreadable-config message says craftsman ignores the file yet "cannot tell" the verdict. R4 [Suggestion · Test-coverage] `critic-prep.test.mjs:167-180` passes without `wx` and nothing covers the pre-rename re-check. R5 [Suggestion · Security] the residual race windows (`:98` to `:119`, `:125` to `:128`) are bounded by `wx` and random names; document the bound.
- [ ] 3.1 [R1 · R4 · tests first] In `scripts/critic-prep-wiring.test.mjs` (`:110`) assert Loop step 6 limits the block to a craftsman project: it contains "in a craftsman project" and "unless the critic-prep preflight said `dispatchable: true`" and does not claim the dispatch is blocked in general. In `scripts/critic-prep.test.mjs` give `stageRubric(project, opts)` an optional second argument `{suffix, beforeRename}` (test seam, default behaviour unchanged) and add: (a) with `suffix: "fixed"` and a symlink planted at `.artist/.rubric.md.<pid>.fixed.tmp` pointing outside, `stageRubric` throws `ToolError`, the outside file is unchanged and `.artist/rubric.md` is not created (proves `wx`); (b) a `beforeRename` hook that replaces `.artist` with a symlink to an outside directory makes `stageRubric` throw `ToolError`, leaves no temp file, and the outside directory empty (proves the re-check) → accept: each new assertion fails on c00ea76
- [ ] 3.2 [R1 · inside the pinned Loop] `skills/create/SKILL.md:56`: replace the parenthetical with "(in a craftsman project it is blocked unless the critic-prep preflight said `dispatchable: true`; elsewhere nothing gates it)" → accept: 3.1 wiring assertion green
- [ ] 3.3 [R2 · R3 · R5] `scripts/critic-prep.mjs`: wrap the `realpathSync(dir)` at `:98` so a failure throws `ToolError`, wrap the cleanup `rmSync(tmp, {force: true})` in its own try/catch, add the `{suffix, beforeRename}` seam from 3.1 (suffix replaces the random part, `beforeRename(dir, tmp)` runs after the write and before the re-check), change the unreadable-config message to "…could not be read or parsed, so craftsman ignores it; the preflight does not guess the verdict", and add a comment at the write that the remaining window is bounded by `wx` and the random name → accept: 3.1 green; the existing message test still passes
- [ ] 3.4 [Loop pin · ARCH-DIRECTIONS-16] Replace only the `## Loop (max 3 rounds)` sha256 in `scripts/directions.test.mjs` (`:992-995`) with the value the test reports; touch nothing else → accept: only that hash changed; `node --test scripts/directions.test.mjs` green
- [ ] 3.5 Run `node --test scripts/*.test.mjs` and `wc -l skills/create/SKILL.md` → accept: exit 0 apart from sandbox-only browser tests; SKILL.md under 500 lines

Follow-ups, not driven: craftsman's `configRoots` can merge a workspace root's config (`core.mjs:581-584`) while critic-prep reads only the judged root; a dangling-symlink config is `config-unreadable` here but skipped by craftsman (`existsSync`).

## Sequencing
Steps 1 and 2 are merged. Step 3 stands alone: tests first (3.1), then the script (3.3) and the Loop text (3.2), the Loop pin last (3.4). The two original steps write disjoint files and run in either order. Tests first inside each step; finding 1 and its tests come first in step 1; the Loop pin is re-pinned last in step 2, after every Loop edit.

## Follow-ups (flagged, not driven)
- The preflight judges `$CLAUDE_PROJECT_DIR`'s root when the variable is visible to the script, else `--project`'s git toplevel; craftsman may use a session pin or the cwd instead, so the two can judge different roots (unverified whether a Bash-run script sees the variable).
- `not-craftsman` (null, no message) is only right if craftsman has already created `.craftsman/` at that root.
- The prose behaviour (recording the right `isolationReason`, attempting the dispatch every round) is only pattern-tested; it depends on the model following the text.
- The concurrent-run test uses distinct pids, so a same-pid collision is not exercised beyond finding 9.

## Verification background
- Finding 1 reproduced by the reviewer on main: a symlink at `proj/.artist/.rubric.md.<pid>.tmp` made `stageRubric` write 3092 bytes to the outside file and leave `rubric.md` a symlink to it; read independently at `scripts/critic-prep.mjs:114-118` (`flag: "w"`, name from `process.pid` only). craftsman's `scripts/lib/core.mjs:60` opens its temp files with `wx`.
- Finding 3 read at `skills/create/SKILL.md:24`: no instruction for the script's documented exit 2 (`scripts/critic-prep.mjs` ToolError path, exit code 2).
- Rules checked by the reviewer, all holding: ARCH-VERIFY-28/29, ARCH-PLUGIN-03/12/42/43, ARCH-DIRECTIONS-16 (the Loop pin re-pin touches only the Loop hash and the test title).
- Strategist and blind re-derivation skipped: the decomposition and file lists come from the reviewer's findings, which cite file:line.

CONSUMERS:
- `stageRubric` / `preflight` / `ISOLATION_REASONS` (exports of `scripts/critic-prep.mjs`): `scripts/critic-prep.test.mjs`, `scripts/critic-prep-wiring.test.mjs` (imports `ISOLATION_REASONS`); read as a CLI by `skills/create/SKILL.md` Setup step 3. No JSON field or reason changes.
- `## Loop (max 3 rounds)` text: sha256-pinned at `scripts/directions.test.mjs:992-995` (ARCH-DIRECTIONS-16).

## Risk & rollback
A random temp name changes nothing observable except that a stale `.rubric.md.<pid>.tmp` from a crash is no longer reused (it is left behind, harmless). The message change is text only. Rollback: revert the merge.

## Out of scope
Changing craftsman; the follow-ups above; any rule amendment.
