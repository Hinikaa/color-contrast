# color-contrast

[Live demo](https://hinikaa.github.io/color-contrast/)

WCAG contrast ratio checker with an accessible-pair suggestion.

## Overview

One HTML file, no network calls. Native `<input type="color">` pickers
plus hex text inputs, a live preview, and pass/fail badges for AA/AAA at
normal and large text sizes. When a pair fails AA for normal text, it
suggests an adjusted text color (same hue, shifted lightness) that clears
the threshold.

Contrast math verified against WebAIM's published reference values during
development: black on white computes to exactly 21:1, and `#767676` on
white computes to 4.54:1, the well-known minimum-AA-passing gray.

## Usage

Open `index.html` in a browser, or serve it: `python3 -m http.server`.

## Notes

- The suggestion algorithm only adjusts lightness along the original hue.
  Some background colors have no same-hue foreground that reaches AAA;
  the tool says so rather than pretending a solution always exists.
- Ratios follow the WCAG 2 formula exactly: relative luminance per
  channel, `(lighter + 0.05) / (darker + 0.05)`.
- No build step, no dependencies, no CDN scripts.

## License

MIT, see `LICENSE`.
