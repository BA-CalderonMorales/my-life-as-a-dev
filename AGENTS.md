# AGENTS.md - My Life as a Dev

## Current Shape

- Zensical (MkDocs Material) site: `docs/` is published content (one typed
  page plus a 404), `docs-archive/` holds retired long-form documentation,
  and `config/zensical/*.toml` is the modular config merged into
  `zensical.toml`.
- `scripts/` holds local automation: `scripts/python/` for config merge and
  versioned deploy, `scripts/rust/` for checks like nav validation;
  `doc-cli` (via `doc-cli.sh`) is the interactive front door.
- `e2e/` holds the Playwright suite (viewport, quality, accessibility) run
  through `uv`; `tests/` holds unit coverage.
- `.github/skills/` is the procedure library agents execute from
  (`add-documentation-page`, `browser-automation`, `site-fix-tdd-bdd`,
  `git-workflow`, ...).
- Deploy: GitHub Pages via `make build` -> `gh-pages` branch.
- Pre-slate experiments (living tree, hand-drawn layers, three.js) are
  pruned; use Git history for legacy reference.

## Key Sections

| To understand... | Read |
|---|---|
| Site generation and build workflow | `README.md`, Makefile targets |
| Navigation and page metadata | `config/zensical/03-navigation.toml` |
| Adding or editing pages | `.github/skills/add-documentation-page/SKILL.md` |
| Browser automation (Playwright via uv) | `.github/skills/browser-automation/SKILL.md`, `e2e/` |
| Site fixes with TDD/BDD coverage | `.github/skills/site-fix-tdd-bdd/SKILL.md` |
| Git flow, commits, and PRs | `.github/skills/git-workflow/SKILL.md`, `CONTRIBUTING.md` |
| Build and validate every change | `.github/skills/build-and-test/SKILL.md` |
| Everything else | `CHANGELOG.md`, then this file again |

Lost in the woods? Start with `README.md` for *why*, then
`.github/skills/build-and-test/SKILL.md` for *how* a change lands.

## Run

```bash
make setup              # uv-based install
make serve              # Zensical dev server on :8001
make build              # build the site
make viewport-check     # Playwright layout checks
make screenshots        # viewport captures
make accessibility-check # axe-backed checks
doc-cli                 # interactive doc tooling
```

## Branch Strategy

- `develop`: default base for PRs; experimentation and fast iteration.
- `main`: tagged releases only - `develop` fast-forwards into `main` at
  release time.
- `gh-pages` is the deploy target only; never open PRs against it.
- Feature branches branch from `develop` and PR against `develop`.

## CI

- `github_pages.yml` builds and deploys the site; `security-scan.yml` gates
  pushes and PRs. Both skip docs-adjacent paths or support
  `workflow_dispatch` when a run is needed.

## Rules

- ALWAYS use `uv` for Python - never `pip`; keep `uv.lock` in sync.
- Browser automation ONLY through repo Playwright tests via `uv` - never
  Playwright MCP; never use `agent-browser` unless explicitly requested.
- No emojis in commits, docs, or comments.
- Conventional commits: `feat:`, `fix:`, `docs:`, `chore:`.
- Verify before committing: `make build`; fix every "not included in nav"
  warning.
- New pages must be registered in `config/zensical/03-navigation.toml`
  (via `config/zensical/` modular files), not `.nav.yml`.
- One change per commit; stop and explain before major architectural
  changes; never bundle unrelated work.

## Design Principles

- **SRP** - one page = one topic; one skill = one procedure.
- **OCP** - extend by adding a page or skill, never by widening an existing
  one.
- **DRY** - one authoritative home per piece of knowledge: modular TOML
  sources merge into `zensical.toml`; nav lives in one config, not scattered.
- **KISS** - boring beats novel; delete before adding.
- **POLA** - behavior must not astonish: builds fail loudly on nav drift;
  screenshots regenerate from the same Playwright suite.
- **CQS** - `make serve` preview is read-only; `make build` writes `site/`;
  deploys happen only through `github_pages.yml`.

### Extended North Stars

Beyond the six working principles above, these classic guides apply when
the situation calls for them:

- **LSP** - a variant of a component (page, skill, script) must be
  swappable for the original without breaking callers; same contract,
  same expectations.
- **ISP** - keep interfaces narrow: a skill or Make target should expose
  only what its caller needs, not one mega-entrypoint.
- **DIP** - depend on abstractions (config vars, CSS custom properties,
  Make targets), not concrete implementations; swap Zensical internals
  without touching every page.
- **CRP / composition over inheritance** - compose pages from partials,
  skills from steps, styles from layered sheets; do not deepen chains.
- **Law of Demeter** - talk to your neighbors: a page touches its nav
  entry and its assets, not another page's internals.
- **Design by contract** - scripts and skills state preconditions
  (`site/` built), postconditions (`nav valid`), and fail loudly when
  they cannot honor them.
- **Encapsulation** - each config module owns its slice; nothing reaches
  into another module's keys.
- **Linguistic modular units** - modules map to real files and targets:
  one TOML source, one skill directory, one test file.
- **Self-documentation** - a skill's SKILL.md carries everything about
  the skill; a script's `--help` carries everything about the script.
- **Uniform access** - whether a value is computed or stored (merged
  config vs static file), you reach it the same way.
- **Single choice** - exactly one home lists the exhaustive set: nav in
  `03-navigation.toml`, skills in `.github/skills/`, targets in the
  Makefile.
- **Persistence closure** - storing an artifact means storing its
  dependents: committed screenshots ship with the suite that regenerates
  them; the ledger ships with the gate runner that reads it.

## Change Impact and Pre-commit Review

- Before editing a function, class, or method, identify its direct callers and affected execution paths using code search and available code intelligence. Share high-risk impact findings with the user before proceeding.
- Before committing, review the changed files and affected behavior against the intended scope, and run the relevant checks. Report any unverified areas.
- Do not perform blind text replacements for symbol renames; use a refactoring tool that understands the code relationships when available.
- For security review, trace untrusted inputs through to sensitive operations and report the source, sink, and path.
