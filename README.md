<div align="center">
  <img src="logo.png" alt="color-contrast logo" width="110" />
  <h1>color-contrast</h1>
  <p>Offline single-file WCAG 2.1 &amp; APCA perceptual contrast workbench with color-blindness simulation and one-click accessible pair fixing.</p>

  <p>
    <a href="https://github.com/Hinikaa/color-contrast/actions/workflows/ci.yml"><img src="https://github.com/Hinikaa/color-contrast/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/license-MITNC--1.0-red.svg" alt="License: MITNC-1.0" /></a>
    <img src="https://img.shields.io/badge/Stack-HTML%20%7C%20JS%20Zero%20Deps-9ece6a.svg" alt="HTML | JS Zero Deps" />
    <a href="https://hinikaa.github.io/color-contrast/"><img src="https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-9ece6a.svg" alt="Live Demo" /></a>
  </p>
</div>

![color-contrast screenshot](demo.png)

## What is color-contrast?

`color-contrast` is a self-contained browser tool for auditing foreground/background color pairs against both **WCAG 2.1** luminance ratios and **APCA (W3)** perceptual lightness contrast (`Lc`). Everything lives inside a single `index.html` file with zero dependencies, zero build steps, and zero network requests, making it instant to open locally or host statically.

## Install

Clone the repository and open `index.html` directly in any browser—or serve it locally:

```bash
git clone https://github.com/Hinikaa/color-contrast.git
cd color-contrast
python3 -m http.server
```

Run the unit tests with Node.js (20+):

```bash
node test.js
```

## Quick tour

1. **Pick or paste colors** using the native `<input type="color">` swatches or type `#hex`, `rgb(...)`, or `hsl(...)` values into either text field.
2. **Copy formatted values** in one click from the live `HEX`, `RGB`, and `HSL` readout chips, or export ready-to-paste `:root` custom properties with **Copy CSS variables**.
3. **Inspect WCAG 2.1 & APCA scores** side by side (`AA/AAA Normal`, `AA/AAA Large`, `UI Graphics 3.0`, and APCA `Lc` tiers for `Body ≥75`, `Large ≥60`, `UI/Head ≥45`, and `Spot ≥30`).
4. **Preview real UI components** (headings, body copy, captions, solid/outline buttons, badges, and text inputs) under normal vision or **Protanopia**, **Deuteranopia**, and **Tritanopia**.
5. **Fix failing pairs in one click** with **Suggest accessible pair** (adjusts lightness along the original hue, or gently separates both colors if a mid-tone background cannot hit AAA alone).

## Features & reference

| Capability | Details |
| --- | --- |
| **Color input & readouts** | Native color pickers, `#rgb`/`#rrggbb`/`rgb()`/`hsl()` parser, live clickable Hex/RGB/HSL chips, `⇄ Swap colors`, curated presets |
| **WCAG 2.1 evaluation** | Exact sRGB linearization (`0.04045` threshold), relative luminance (`Lfg` / `Lbg`), `AA Normal (4.5)`, `AAA Normal (7.0)`, `AA Large (3.0)`, `AAA Large (4.5)`, `UI Graphics (3.0)` |
| **APCA (W3 `0.0.98G-4g`)** | Signed perceptual `Lc` score, polarity indicator (`Dark on Light` / `Light on Dark`), tier badges (`Body ≥75`, `Large ≥60`, `UI/Head ≥45`, `Spot ≥30`) |
| **Color-blindness preview** | Linear-sRGB Machado et al. (2009) transforms for `Protanopia`, `Deuteranopia`, and `Tritanopia` with simulated contrast ratios |
| **Accessible pair adjuster** | Same-hue foreground lightness sweep; falls back to symmetric fg/bg lightness separation for mid-tone AAA targets |
| **UI & export** | Live UI component preview card, Dark/Light workbench theme toggle, one-click CSS custom properties export |

## What color-contrast doesn't do

- **No alpha compositing or gradient sampling:** inputs are opaque sRGB colors (`#hex`, `rgb()`, `hsl()`). Semi-transparent overlays must be pre-composited against their backdrop first.
- **No external APIs or telemetry:** runs 100% offline with no CDNs, fonts, analytics, or persisted browser storage.
- **No automatic brand palette generation:** the suggestion engine preserves your chosen hue(s) by shifting lightness rather than inventing unrelated accent hues.

## How it compares

| Tool | Offline single file | WCAG 2.1 + APCA | CVD simulation | Live UI components | Zero dependencies |
| --- | --- | --- | --- | --- | --- |
| **color-contrast** | Yes | Yes | Protan / Deutan / Tritan | Buttons, badges, copy, input | Yes |
| WebAIM Contrast Checker | No (web app) | WCAG 2.1 only | No | Minimal text boxes | — |
| Browser DevTools picker | Requires DevTools | WCAG 2.1 (APCA experimental) | Page-wide emulator | Inspects active page | — |

## Under the hood

- **Single-file core (`index.html`):** All color math lives in `<script id="color-engine">` (pure functions with zero DOM references) while UI rendering and event wiring sit in a separate `<script>` block.
- **WCAG 2.1 & APCA math:** WCAG uses piecewise sRGB linearization (`c <= 0.04045`) and `(L1 + 0.05) / (L2 + 0.05)`; APCA implements `0.0.98G-4g` (`SA98G`) with soft black clamping (`blkThrs = 0.022`, `blkClmp = 1.414`) and polarity-specific exponents.
- **CVD simulation:** Applies Machado et al. (2009) 3×3 matrices in **linear sRGB** rather than gamma-encoded RGB so neutral grays remain invariant.
- **Zero-dependency test suite (`test.js`):** Extracts `<script id="color-engine">` directly from `index.html` and verifies parsing, WCAG ratios, APCA polarity/values, CVD transforms, accessible suggestions, and CSS variable output via `node test.js`.

## License

[MIT + NO CLAUDE License (MITNC-1.0)](LICENSE) — permissive MIT-style terms for everyone except Anthropic, PBC and Claude (changed from MIT on 2026-12-21; prior commits remain under MIT).
