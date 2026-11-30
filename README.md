# vanessafu.github.io

Personal academic site — *Organic Computational Aesthetics*.
Plain Jekyll, built natively by GitHub Pages (no Actions needed). All content lives in YAML.

## Editing content

| File | What it controls |
| --- | --- |
| `_data/profile.yml` | Name, tagline, location, email, CV link, About text, "at a glance" facts, **section order** |
| `_data/socials.yml` | Links shown in the hero and Contact (delete what you don't use) |
| `_data/news.yml` | "Recent" updates in About (first 5 shown) |
| `_data/experience.yml` | Timeline — `type: education / research / industry / teaching` sets the leaf colour |
| `_data/research.yml` | The four research-theme cards |
| `_data/publications.yml` | Papers — your `author_name` is highlighted; `abstract` / `bibtex` become toggles |
| `_data/projects.yml` | Project cards — `colors` picks the plate gradient, `featured: true` spans full width |
| `_data/interests.yml` | Research interests + "beyond it" cards |

Palette names usable anywhere a `color` is asked for:
`blue sage olive mauve plum brick rose butter apricot`.
Generative motifs (`glyph`): `weave curve field wave branch contour`.

To hide a section, delete it from `sections:` in `profile.yml`; reorder the list to reorder the page.
For a CV, drop a PDF in `assets/pdf/` and set `cv: /assets/pdf/cv.pdf`.

## Local preview

```sh
bundle install
bundle exec jekyll serve   # → http://localhost:4000
```

(Needs Ruby ≥ 3.0 — e.g. `brew install ruby`; the macOS system Ruby is too old.)

## Structure

```text
_layouts/default.html        page shell, fonts, meta
_includes/hero.html          name, tagline, generative specimen
_includes/sections/*.html    one file per section
assets/css/main.css          design tokens + all styles
assets/js/main.js            specimen, glyphs, nav, reveal, toggles
```
