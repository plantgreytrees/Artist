---
slug: investigate-not-isolated-criti
goal: every create round either gets an isolated critic score or records exactly why it did not, and the two causes found in Gleam and Loost-Gallery are warned about before round 1 (no allowlist at the project's git root) or no longer occur (rubric outside the project under a unit scope)
level: feature
parent: docs/plans/artist-ui-plugin.md
children: []
priority: P1
classification: in-scope (defect in the merged create loop; source docs/ideas/create-craft-ceiling.md recommendation 0, on branch worktree-idea-create-craft-ceiling, not edited here). ARCH-PLUGIN-10/11/12 and ARCH-VERIFY-17 are refined, not broken. ARCH-DIRECTIONS-01 IS a decided rule this fix must change: its check says "the Loop and Stop condition sections are unchanged" and scripts/directions.test.mjs:984-994 pins the Loop by sha256. It is amended through /architect before /orchestrate (Precondition 0.1); nothing here plans around it.
tracker_rows: [investigate-not-isolated-criti#critic-prep-script, investigate-not-isolated-criti#review-isolation-badge, investigate-not-isolated-criti#create-critic-prose]
guards:
  blast_radius: done
  completeness_sweep: done
  blind_rederivation: Explore (raw request only; diff recorded in Verification background)
coverage:
  contract:      2.2, 3.4, 3.5 (rounds.json gains optional isolationReason; its only parser is scripts/review-html.mjs:166-170; critic-prep.mjs JSON is read by SKILL.md prose)
  data:          N/A(no database; critic-prep writes one derived copy, <project>/.artist/rubric.md, byte-identical to skills/create/references/rubric.md)
  config:        1.4, 3.7 (reads the target project's craftsman.config.json / craftsman.project.json read-only, never writes them; README says where the allowlist must live)
  security:      1.1, 1.2, 1.4 (path containment of the copy, git run by execFile with no shell, untrusted project JSON parsed defensively and failing to unknown, never to dispatchable)
  tests:         1.1, 1.3, 2.1, 3.1, 3.8 (failing-first tests in scripts/critic-prep.test.mjs, scripts/review-html.test.mjs, scripts/critic-prep-wiring.test.mjs; the Loop pin at directions.test.mjs:984-994 re-pinned)
  observability: 1.4, 2.2, 3.4 (the defect was invisible: rounds.json now says why a round was not isolated and review.html shows it)
  interface:     1.2, 1.4 (CLI JSON), 2.2 (badge text), 3.2-3.6 (skill and agent steps)
  docs:          3.7 (README), 3.9 (CHANGELOG); rules and human docs via /architect (0.1) and /sync-docs --all (4.1)
  rollback:      revert the merge; isolationReason is additive and optional; a staged .artist/rubric.md is inert
units:
  - id: 1
    scope_id: critic-prep-script
    project: "."
    depends_on: []
    module: scripts/critic-prep.mjs (rubric staging + dispatch preflight)
    language: javascript (node ESM)
    security: high
    scope:
      read: [skills/create/references/rubric.md, scripts/review-html.test.mjs, scripts/fixtures/report.sample.json]
      docs: [docs/architecture/verify.rules.md, docs/architecture/plugin.rules.md]
      write: [scripts/critic-prep.mjs, scripts/critic-prep.test.mjs]
    arch: [ARCH-VERIFY-11, ARCH-VERIFY-29, ARCH-PLUGIN-03, ARCH-PLUGIN-43, ARCH-PLUGIN-12]
    tooling: { implementer: implementer, gates: [security-auditor], skills: [test-driven-development], guards: [secrets-scan], mcp: [] }
  - id: 2
    scope_id: review-isolation-badge
    project: "."
    depends_on: []
    module: scripts/review-html.mjs (rubric badge, round pass-through)
    language: javascript (node ESM)
    security: normal
    scope:
      read: [scripts/review-html.mjs, scripts/review-html.test.mjs, scripts/fixtures/report.sample.json]
      docs: [docs/architecture/verify.rules.md]
      write: [scripts/review-html.mjs, scripts/review-html.test.mjs]
    arch: [ARCH-VERIFY-10, ARCH-VERIFY-11, ARCH-VERIFY-28]
    tooling: { implementer: implementer, gates: [], skills: [test-driven-development], guards: [secrets-scan], mcp: [] }
  - id: 3
    scope_id: create-critic-prose
    project: "."
    depends_on: [critic-prep-script, review-isolation-badge]
    module: skills/create/SKILL.md + agents/design-critic.md + README.md (+ Loop pin)
    language: markdown (+ node test)
    security: normal
    scope:
      read: [skills/create/SKILL.md, agents/design-critic.md, README.md, CHANGELOG.md, scripts/critic-prep.mjs, scripts/directions.test.mjs, skills/create/references/rubric.md]
      docs: [docs/architecture/plugin.rules.md, docs/architecture/directions.rules.md, docs/architecture/verify.rules.md]
      write: [skills/create/SKILL.md, agents/design-critic.md, README.md, CHANGELOG.md, scripts/critic-prep-wiring.test.mjs, scripts/directions.test.mjs]
    arch: [ARCH-PLUGIN-08, ARCH-PLUGIN-09, ARCH-PLUGIN-12, ARCH-PLUGIN-17, ARCH-PLUGIN-24, ARCH-PLUGIN-42, ARCH-PLUGIN-43, ARCH-DIRECTIONS-16, ARCH-DIRECTIONS-13, ARCH-VERIFY-11]
    tooling: { implementer: implementer, gates: [], skills: [test-driven-development], guards: [secrets-scan], mcp: [] }
---

# Plan: investigate — why critic rounds run NOT ISOLATED

## Outcome
Every `create` round either gets a score from the isolated `artist:design-critic` or records exactly why it did not: a project whose git root has no craftsman allowlist is told so before round 1, and the critic no longer needs a file outside the project.

## Decisions
Taken in an autonomous run under the owner's standing preference (take the recommended option on rule amend-or-fix questions, state it, keep going). Each is listed again in /auto Phase C for the owner to affirm or change.
- **D1 — a new script stages the rubric and runs the preflight.** `scripts/critic-prep.mjs --project <dir>` copies `skills/create/references/rubric.md` to `<project>/.artist/rubric.md` and prints one JSON object. The copy is project-level, not per run dir: the builder reads the rubric at Setup step 3 (`skills/create/SKILL.md:24`) before any run dir exists, and the critic and the in-session fallback read it every round. It is the path Loost's own workaround used and craftsman allowed (Read `.artist/rubric.md`, 2026-11-01T20:35:47Z, 53 s after the denial). Rejected: `verify.mjs` copying it into every run dir (shared by the verify and optimise skills; no run dir at Setup; the preflight would have no testable home); docs only (RC2 would have no regression test).
- **D2 — the preflight warns, never blocks.** It exits 0 for a non-dispatchable result and the skill shows `message` once; rounds then run NOT ISOLATED with the reason. ARCH-PLUGIN-10 already requires the in-session fallback and ARCH-PLUGIN-03 requires skills to work without craftsman config; a hard stop would amend both.
- **D3 — `isolationReason` is a closed vocabulary that the renderer does not enforce.** `ISOLATION_REASONS` (exported by critic-prep.mjs, listed in SKILL.md step 7): `allowlist-missing`, `no-config-at-root`, `config-unreadable`, `scope-blocked`, `unreadable-input`, `malformed-reply`, `dispatch-failed`. `review-html.mjs` escapes and shows any string, so old and future files render.
- **D4 — conventional, the repo settles it.** kebab-case reason codes as `directions.mjs` exit reasons; new script beside its tests (ARCH-VERIFY-11); no new skill or agent file (`directions.test.mjs:999-1000` pins exactly four skills and one agent).

## Precondition — routed to /architect before /orchestrate
- [x] 0.1 DONE 2026-11-05 (`/architect --update`, autonomous: recommended options): ARCH-DIRECTIONS-01 → **-16**, ARCH-PLUGIN-10 → **-42**, -11 → **-43**, ARCH-VERIFY-17 → **-28**, new **ARCH-VERIFY-29** (critic-prep), ARCH-PLUGIN-40 check and the "unchanged" wording in ARCH-DIRECTIONS-03/-10 fixed in place; `arch-check.mjs lint` PASS (88 rules); units' `arch:` updated to these ids. Original scope — `/architect investigate-not-isolated-criti` (also publishes the interactive visual artifact of all changes). Amend, as decided rules with new or revised ids: **ARCH-DIRECTIONS-01** check (the Loop and Stop condition are pinned by sha256 and re-pinned by a plan that deliberately changes the loop; the directions step itself changes neither), and the "unchanged" wording in -03 and -10; **ARCH-PLUGIN-10** (one dispatch attempt in every round, never parallel; the round records `isolationReason`); **ARCH-PLUGIN-11** (the rubric in the brief is the project's staged copy); **ARCH-PLUGIN-40** check ("critic brief unchanged" becomes "the brief gains no uniformity ratio"); **ARCH-VERIFY-17** (the badge shows the reason; a scored round without `isolated: true` is badged); add a verify rule for `critic-prep.mjs` (byte-identical staged copy, contained in the project, warns and exits 0, silent outside craftsman projects, never writes craftsman config). → accept: `arch-check.mjs lint` PASS; then add the new ids to each unit's `arch:` and re-run `arch-check.mjs scope`.

## Scope Steps (executable core)

### Step 1 — critic-prep-script (., javascript, high)
Tooling: implementer implementer · gates security-auditor · skills test-driven-development · guards secrets-scan
Depends on: none
- [ ] 1.1 [RC2 · regression test first] New `scripts/critic-prep.test.mjs`. In a temp project (`mkdtemp` under `os.tmpdir()`), run the CLI `--project <dir>` and assert: stdout is one JSON object with `schema: 1`; `rubric` is `<dir>/.artist/rubric.md`; the file exists and its bytes equal `skills/create/references/rubric.md` (ARCH-PLUGIN-12); a second run after the staged copy is hand-edited restores it; the realpath of `rubric` is inside the realpath of `<dir>`. Assert exit 2 and nothing written when `--project` is absent, is not a directory, or when `<dir>/.artist` is a symlink leaving the project → accept: fails before 1.2 (module not found), passes after
- [ ] 1.2 [RC2 · ROOT CAUSE · ARCH-PLUGIN-12] Create `scripts/critic-prep.mjs` (Node ESM, no dependencies). Resolve the source rubric from the script's own location (`../skills/create/references/rubric.md`). `stageRubric(project)`: `lstat` `.artist` and the target (refuse a symlink), create `.artist/` if absent, check the realpath stays inside the project, copy only when missing or different, write through a uniquely named temp file (pid) in `.artist/` and rename, removing the temp file if the copy fails, so two concurrent runs cannot leave a torn rubric. CLI `--project <dir>`; print the JSON object; exit 2 with a stderr message on a bad argument → accept: 1.1 green
- [ ] 1.3 [RC1 · regression test first] In `scripts/critic-prep.test.mjs`, build temp git repos with `execFileSync("git", ["init", "-q"])` and assert `{dispatchable, reason}` for: (a) plain repo with no craftsman marker → `null`, `not-craftsman`; (b) `.craftsman/` present, no config at the root → `false`, `no-config-at-root`, `message` contains the absolute `configPath` and `artist:design-critic`; (c) `craftsman.config.json` whose `execution.builtinAgents` lacks the critic → `false`, `allowlist-missing`; (d) with `"artist:design-critic"` in it → `true`, `allowlisted`; (e) `execution.agentMode: "subagents"` → `true`, `agent-mode-subagents`; (f) allowlist only in `craftsman.project.json` (loaded after `craftsman.config.json`, as craftsman's `loadConfig` does) → `true`; (g) malformed JSON → `null`, `config-unreadable`, exit 0; (h) a nested repo (inner `git init` under an outer repo that holds the allowlist config) with `.craftsman/` and no inner config → `false`, `no-config-at-root`, `message` says the parent's config is not read; (i) with `CLAUDE_PROJECT_DIR` passed in the spawned process `env` to a different repo, the judged `root` is that repo's git toplevel and `rootSource` is `project-dir`; (j) no craftsman file is created or changed in any case, and every case above exits 0 → accept: fails before 1.4, passes after
- [ ] 1.4 [RC1 · ROOT CAUSE · D2 · ARCH-PLUGIN-03] Add `preflight({project, env})` to `critic-prep.mjs` and merge it into the JSON as `dispatchable`, `reason`, `root`, `rootSource`, `configPath`, `message`. Judge the git toplevel of `$CLAUDE_PROJECT_DIR` when set (craftsman's own rule, `scripts/lib/core.mjs:65-67`), else of `--project`, else `--project` itself outside git. A craftsman project has a `.craftsman/` directory or a `craftsman.config.json` / `craftsman.project.json` at that root. Read the two files in that order, deep-merging `execution` (`core.mjs:569-586`). Allowed when `execution.agentMode === "subagents"` or `execution.builtinAgents` includes the exact string `artist:design-critic` (`agent-mode-guard.mjs:101-102`). Keep one table `REASONS = {allowlisted: true, "agent-mode-subagents": true, "allowlist-missing": false, "no-config-at-root": false, "config-unreadable": null, "not-craftsman": null}` and derive `dispatchable` from the chosen reason, so the two can never disagree; export it and `ISOLATION_REASONS` (D3). A parse error or anything unclear is `null`, never `true`. Walk up at most 8 parents testing only for a `craftsman.config.json` to name in the message. Never write anything but the staged rubric → accept: 1.3 green; `node --test scripts/critic-prep.test.mjs` exit 0
- [ ] 1.5 Run the CLI once against a fresh temp dir and read its JSON → accept: exit 0, `rubric` staged, `reason` `not-craftsman`

### Step 2 — review-isolation-badge (., javascript, normal)
Tooling: implementer implementer · gates none · skills test-driven-development · guards secrets-scan
Depends on: none
- [ ] 2.1 [F5 · F4 · regression test first] In `scripts/review-html.test.mjs`: (a) a `--rounds` round with scores and no `isolated` renders the badge; (b) `isolated: true` renders none; (c) the one-run-dir CLI form (`:237`) renders none; (d) `isolationReason: "no-config-at-root"` renders inside the badge, and a hostile reason such as `<img src=x onerror=1>` is escaped; (e) no reason renders the badge as today; (f) the `--rounds` CLI form carries `isolationReason` from `rounds.json` into the page. Keep the `/NOT ISOLATED/` assertion at `:63` → accept: (a), (d) and (f) fail on main, the rest pass
- [ ] 2.2 [F4 · F5 · CONTRIBUTING + LATENT · ARCH-VERIFY-10, -17] `scripts/review-html.mjs` `rubric()` (`:51-57`): badge when `r.scores` exists and `r.isolated !== true` (a round without scores, and the one-run-dir form, never badge); text `NOT ISOLATED` plus `: <esc(reason)>` when `r.isolationReason` is a non-empty string. In `main` (`:170`) pass `isolationReason: r.isolationReason` to `loadRound`; the field is otherwise dropped. No network reference may appear → accept: 2.1 green; `node --test scripts/review-html.test.mjs` exit 0

### Step 3 — create-critic-prose (., markdown + node test, normal)
Tooling: implementer implementer · gates none · skills test-driven-development · guards secrets-scan
Depends on: critic-prep-script, review-isolation-badge (and Precondition 0.1)
- [ ] 3.1 [wiring test first] New `scripts/critic-prep-wiring.test.mjs` reading `skills/create/SKILL.md`, `agents/design-critic.md`, `README.md`. Assert: (a) SKILL.md names `critic-prep.mjs` in Setup and the Loop's dispatch step passes the staged `rubric` path; no line in `## Loop` contains `${CLAUDE_PLUGIN_ROOT}/skills/create/references/rubric.md`; (b) the Loop says the dispatch is attempted once in every round and no longer says "never retried" or "Do not retry the dispatch" without that scope; (c) step 7 and the rounds.json example contain `isolationReason`, and every value of `ISOLATION_REASONS` (imported from `critic-prep.mjs`) appears in SKILL.md; (d) `design-critic.md` keeps `tools: Read, Glob`, the untrusted-data sentence, names the given path before any plugin path, and contains the reply `UNREADABLE:`; (e) README "Craftsman setup" mentions the git root, submodules and `.artist/**` → accept: fails on current text, passes after 3.2-3.7
- [ ] 3.2 [RC2 · F1] `skills/create/SKILL.md` Setup step 3 (`:24`): run `node "${CLAUDE_PLUGIN_ROOT}/scripts/critic-prep.mjs" --project <dir>`, Read the `rubric` path it prints (not the plugin copy), and when `dispatchable` is `false` tell the user `message` once and continue → accept: step 3 names the script and the staged path
- [ ] 3.3 [RC2 · F1 · F3 · ARCH-PLUGIN-10, -11] Loop step 4 (`:54`): the brief's rubric path is the staged `rubric`; the brief still holds only the four inputs; dispatch once in every round, never in parallel, and a block or failure in an earlier round does not skip the attempt → accept: 3.1 (a), (b) green
- [ ] 3.4 [F4 · F6] Loop steps 5-7 (`:55-57`): an `UNREADABLE: <path>` reply or a malformed reply is a failed dispatch; the in-session fallback reads the staged rubric; step 7 records `isolationReason` whenever `isolated` is false, chosen from the vocabulary: the preflight reason when it was `allowlist-missing`, `no-config-at-root` or `config-unreadable`; `scope-blocked` for a Read denied outside the unit scope; `unreadable-input`; `malformed-reply`; otherwise `dispatch-failed` → accept: 3.1 (c) green
- [ ] 3.5 [F4] Finish: the rounds.json example (`:74-78`) shows `isolationReason`; the report line (`:84`) lists each NOT ISOLATED round with its reason → accept: both mention `isolationReason`
- [ ] 3.6 [F6 · ARCH-PLUGIN-09, -17] `agents/design-critic.md`: Brief step 1 reads the rubric at the path given, falling back to the plugin path only when none is given; add a step: if any input cannot be read, reply with the single line `UNREADABLE: <path>` and nothing else. Keep `tools: Read, Glob` and the untrusted-data sentence → accept: 3.1 (d) green
- [ ] 3.7 [RC1 · F2] `README.md` "Craftsman setup" (`:47-50`): the allowlist must be in `craftsman.config.json` at the git root of the session (a submodule or nested repo needs its own file; craftsman does not read a parent's), `execution.agentMode: "subagents"` also works, an `/orchestrate` unit must list `.artist/**` and `docs/design/DESIGN.md` in `scope.read`, and what NOT ISOLATED and its reason mean in `review.html` → accept: 3.1 (e) green
- [ ] 3.8 [Loop pin · ARCH-DIRECTIONS-16] In `scripts/directions.test.mjs:984-994` replace the `## Loop (max 3 rounds)` sha256 with the value the test reports for the final Loop text and retitle the test so it says the Loop and Stop condition match their pinned text (re-pin on a deliberate loop change). Leave the Stop condition pin `326d65b9…` and every other assertion as is. Run `node --test scripts/*.test.mjs` and `wc -l skills/create/SKILL.md` → accept: only the Loop pin and the title changed; suite exit 0; SKILL.md under 500 lines (ARCH-PLUGIN-08)
- [ ] 3.9 [CHANGELOG, last] One new `## [Unreleased]` bullet beside the existing ones (no existing bullet covers the critic loop): the critic gets a staged in-project rubric, a preflight warns when craftsman would block it, rounds record why they were not isolated; Rollback sentence in the file's style → accept: one new bullet, mentions `isolationReason`

### Not a unit — routed to /sync-docs --all investigate-not-isolated-criti
- [ ] 4.1 After merge: reconcile the human and generated docs the change makes stale — `docs/architecture/plugin.md` (`:54,89,98-99,103`, diagram `:77`), `docs/architecture/verify.md:45`, `docs/architecture/directions.md` (`:44,66,92`), `docs/visual/artist-architecture.html` (`:388,389,434,491,560,581`), and the stale cite `SKILL.md:52` in ARCH-PLUGIN-11 → accept: `arch-check.mjs lint` PASS; no doc says the Loop is "unchanged" without the re-pin caveat

## Sequencing
Precondition 0.1 first (a decided rule's check must change before a diff breaks it). Then step 1 and step 2 are independent and run in either order; step 3 follows both: its wiring test imports `ISOLATION_REASONS` from step 1 and the prose names the field step 2 renders. Within step 3 the test (3.1) comes first, the Loop text (3.3-3.4) before the pin (3.8), CHANGELOG last. Tests first in every step.

## Follow-ups (flagged, not driven; none is a PENDING row)
- **User action:** add `craftsman.config.json` with `{"execution":{"builtinAgents":["Explore","artist:design-critic"]}}` at `Gleam/src/UI/ui_marketing` (its own git root; 6 of the 8 not-isolated rounds). Another project, not edited here.
- **Craftsman repo:** the scope guard's plugin-read exemption (`scope.mjs:69`, `pre-guard.mjs:1510,1869`) covers only craftsman's own root, and a nested git root does not inherit its parent's config (`core.mjs:92-94`, ARCH-STATE-01). Both are Craftsman design calls.
- **`docs/ideas/create-craft-ceiling.md`:** recommendation 0 can be marked answered and "6 of 9" corrected to "8 of 11" when that idea proceeds (the file is on another branch).
- **Unverified, not observed:** the builder's other Setup Reads from the plugin root (`references/web.md`, `mobile.md`, `directions.md`) are not denied in any recorded log, so they are not staged; if a unit scope denies them the same fix applies. Whether `$CLAUDE_PROJECT_DIR` is visible to a Bash-run script is not verified (1.4 falls back to the build target's root and reports which root it judged).
- An isolation criterion in `evals/create/graders` (evals never dispatch the critic, `evals/create/prompt.md`); `critic-prep.mjs --run` printing the brief's screenshot paths from `report.json`.

## Verification background
- Observable: 8 of 11 recorded create rounds in Gleam and Loost-Gallery are `isolated:false` (the idea's 6 of 9 omitted `Gleam/src/UI/ui_marketing/.artist/proposals/enhancements/rounds.json`, 2 rounds); the 3 isolated rounds are all Loost.
- RC1 (6 rounds): `ui_marketing` is its own git root with a `.craftsman/` dir and no config file; its `events.jsonl` has `agent_mode_blocked` for `artist:design-critic` at 2026-11-01T22:11:26Z, 2026-11-03T21:16:41Z (same session as the enhancements rounds, 24 min earlier: consistent, not proven) and 2026-11-04T13:26:02Z (the polish critique says "blocked by craftsman root-only mode"). Gleam's root `events.jsonl` has none. craftsman roots at the git toplevel of `CLAUDE_PROJECT_DIR` (`core.mjs:65-90`), reads config only there (`core.mjs:569-586`), defaults `agentMode: root-only`, `builtinAgents: ["Explore"]` (`craftsman.config.json:3-5`), and matches the raw `subagent_type` (`agent-mode-guard.mjs:101-102`). Three block events for five rounds: rounds after the first block did not retry, which SKILL.md step 6 "Do not retry the dispatch" invites (F3).
- RC2 (2 rounds): `scope_blocked` Read of `.../artist-marketplace/artist/0.1.0/skills/create/references/rubric.md`: Loost-Gallery unit "7" at 2026-11-01T20:34:54Z, then Read `.artist/rubric.md` allowed 53 s later and two later isolated rounds; Gleam unit "artist-review" at 2026-11-04T09:01:24Z and 09:01:40Z (overview-home critique: "could not read the rubric (craftsman scope guard)"). `pre-guard.mjs` `scopeVerdict` step 2 denies reads outside the project root; the only plugin exemption covers craftsman's own root.
- Refuted: misspelled allowlist (exact string, raw match); unregistered agent (guard saw the exact type; Loost has isolated rounds); malformed critic replies (none recorded). The counterfactual run of the guard was blocked by pre-guard (it forbids setting `CLAUDE_PROJECT_DIR`), so RC1 rests on the real events and the source.
- Not read: the Loost memory `design-critic-rubric-in-project.md` (only its filename appears in an event log); owner approval covered run data.
- Strategist: Option A (two independent script units feeding one prose unit, then docs). Rejected B (one slice per root cause: three units all write SKILL.md steps 4-7, overlapping allow-lists) and C (one unit: buries the security-high script review in a prose diff, loses parallel units).
- Blind re-derivation (Explore, raw request only) added to the plan: the `## Loop` sha256 pin `directions.test.mjs:984-994` and ARCH-DIRECTIONS-01/-03/-10 (0.1, 3.8); `review-html.mjs:170` drops unknown fields (2.2); the one-run-dir form `:174` would be badged by a naive `!== true` (2.1c, 2.2); the builder's own Setup rubric Read `SKILL.md:24` (3.2, D1); `design-critic.md:12` makes the plugin path the default (3.6); ARCH-PLUGIN-40's "critic brief unchanged" check (0.1); ARCH-PLUGIN-03 (D2); `verify.test.mjs:204-206,235-237` asserts nothing under `.artist` outside `runs/` after `verify.mjs`, which confirms D1 (staging must not live in verify.mjs); stale docs (4.1). Recorded out of scope: `docs/plans/*` and `docs/ideas/artist-ui-plugin.md` (history), `evals/` (never dispatch the critic), `.claude-plugin/*` (no version change).

CONSUMERS:
- `rounds.json` `{rounds:[{runDir, scores, critique, isolated, isolationReason?}], tokenDiff}`: producer is `skills/create/SKILL.md` Finish step 1 (`:74-78`), written by the model; sole parser `scripts/review-html.mjs` `main` (`:166-170`, whitelists `scores`, `critique`, `isolated`); `isolated` is read only at `:52`; accepts a bare array (`:167`); the one-run-dir form (`:174`) passes none; no schema or validator exists.
- Staged `<project>/.artist/rubric.md`: producer `critic-prep.mjs`; readers SKILL.md Setup 3, Loop 4 (brief), Loop 6 (fallback), `design-critic.md` Brief 1.
- `critic-prep.mjs` JSON and `ISOLATION_REASONS`: read by SKILL.md prose and `scripts/critic-prep-wiring.test.mjs`.
- `## Loop (max 3 rounds)` text: sha256-pinned at `scripts/directions.test.mjs:984-994`; claimed unchanged by `docs/architecture/directions.rules.md` (`:11,13,20`), `directions.md` (`:44,66,92`), `plugin.rules.md:50` (ARCH-PLUGIN-40 check).
- Exactly four skills and the single agent `design-critic.md`: `directions.test.mjs:999-1000` (no new skill or agent file is added).

## Risk & rollback
- A scored round with no `isolated` flag is now badged: an old hand-written `rounds.json` that omitted the flag shows NOT ISOLATED. That is the intended fix to a fail-open display; the one-run-dir form is exempt.
- The preflight can misjudge the root if craftsman's lookup changes (external code). It only warns, reports the root it judged, and treats anything unclear as unknown.
- Reads outside the project are wider than the rubric; see the unverified follow-up. The README states the unit-scope boundary.
- Rollback: revert the merge. Existing `rounds.json` files stay valid; a leftover `.artist/rubric.md` is inert.

## Out of scope
Changing craftsman (its guard, its config lookup); creating config in other projects; evals changes; the quality-eval and craft-pack parts of create-craft-ceiling; editing `docs/ideas/create-craft-ceiling.md`; a `--run` brief printer.
