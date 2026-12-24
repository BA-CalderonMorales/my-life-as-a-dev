---
title: Zensical Pipeline
description: Modular TOML configuration, template overrides, and static asset strategy behind the Zensical build.
---

# Zensical Pipeline

[Zensical](https://zensical.org/) compiles Markdown and TOML configuration into a fast static site with Material-compatible theme primitives. Instead of maintaining one sprawling configuration file, this repository splits configuration into numbered domain modules.

## Modular Configuration

Files under `config/zensical/` are merged alphabetically into the generated root `zensical.toml` before serving or building:

| Module | Responsibility |
|---|---|
| `01-site.toml` | Site identity, author metadata, canonical URL, repository links |
| `02-assets.toml` | Ordered custom stylesheets and progressive-enhancement scripts |
| `03-navigation.toml` | Single source of truth for site navigation structure |
| `04-theme.toml` | Palette toggles (`default` / `slate`), fonts, icons, and Zensical features |
| `05-markdown.toml` | Python-Markdown and PyMdown extensions (admonitions, tabs, Mermaid, code copy) |
| `06-plugins.toml` | Git authorship and revision-date metadata |
| `07-development.toml` | Watch paths monitored during local hot-reload development |

=== "Merge Flow"

    ```bash
    make config   # Merge config/zensical/*.toml -> zensical.toml
    make build    # Auto-merge if needed, then build site/
    make serve    # Auto-merge if needed, then serve locally with hot reload
    ```

=== "Theme Features"

    ```toml
    [project.theme]
    custom_dir = "overrides"
    language = "en"

    features = [
        "content.code.annotate",
        "content.code.copy",
        "navigation.footer",
        "navigation.instant",
        "navigation.top",
    ]
    ```

=== "Markdown Extensions"

    ```toml
    [project.markdown_extensions.pymdownx.superfences]
    custom_fences = [
        { name = "mermaid", class = "mermaid" }
    ]

    [project.markdown_extensions.pymdownx.tabbed]
    alternate_style = true
    ```

## Template Overrides

Only two minimal template overrides live under `overrides/`, keeping upgrades to Zensical straightforward:

1. **`overrides/main.html`** -- Preloads the local Latin WOFF2 font weights and, only when a page sets `studio: true` in frontmatter, adds the initial arrival-gate class and responsive WebP preview preloads.
2. **`overrides/partials/source.html`** -- Hides the repository header badge on the studio landing page while keeping it visible on documentation pages.

!!! tip "Scoping studio styling away from documentation"
    The studio landing page wraps its layout in `.studio-home` and uses CSS `:has(.studio-home)` selectors for notebook overrides. Standard documentation pages like this one stay untouched and inherit Zensical's full sidebar, table of contents, and typography grid automatically.

## Front-Door Automation

A small Rust CLI (`scripts/rust/`, invoked via `./doc-cli.sh`) wraps common maintenance tasks such as building, serving, validating config, checking navigation coverage, and managing local dev servers without requiring manual flags.
