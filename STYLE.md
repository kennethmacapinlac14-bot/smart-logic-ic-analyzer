# Thesis house style

These rules apply to every version of the manuscript and to every custom figure.
Run `python3 tools/style_check.py` before each commit; `--fix` applies the safe fixes.

## Language

- US spelling everywhere: labeled, modeling, color, behavior, analyze, gray, center.
- Grammar and consistency check on every version: one term per concept (for example
  "chip under test", not a mix with "DUT" in running text), the same capitalization of part
  names, and the same spelling of product names (Waveshare UPS Module 3S, ESP32-S3-Touch-LCD-7B).
- No em dashes. Use a comma, colon, semicolon, parentheses, or a new sentence.
- Numbers of 1,000 and above use commas: 9,600 runs; 921,600 baud.

## Units

- No space between a number and its unit symbol: 5V, 3.3V, 3A, 130mA, 330Ω, 10kΩ, 8GB,
  2.4GHz, 10ms, 2%, 48px.
- Resolutions use a plain x with no spaces: 1024x600, 1920x720.
- No space after ≤, ≥, or ± before a number: ≤10s, ≥0.90, ±4.096V.
- Words stay spaced: 14 pins, 16 bits, 921,600 baud, 2 units.
- Note for the adviser: IEEE and SI normally put a space before the unit (5 V). This
  manuscript follows the group's chosen style instead; change `tools/style_check.py` if the
  panel asks for the IEEE form.

## Figures and diagrams

- Every custom figure is an HTML page in `figures/html/`, built with `figures/kit/`, and
  screenshotted to `figures/png/` with `python3 tools/render_figs.py`.
- Theme: neumorphism is the major theme (warm light-gray base `#ECE8DF`, raised panels with soft
  light and dark shadows, rounded corners). Colors follow neo-brutalism: flat saturated fills
  (yellow, pink, blue, mint, violet, orange, red, cyan) with 2.5px near-black outlines and
  bold labels in Space Grotesk. Body text in Inter.
- Color code: red = fail or fault, orange = marginal or decision, mint = pass, yellow = start,
  end, socket, or evaluation.
- All arrows and connector lines are angular: straight horizontal and vertical segments with
  square corners. Never curved.
- Text in figures follows the same spelling and unit rules as the manuscript.
- Text on every fill must reach a 4.5:1 contrast ratio (WCAG 2.2). All palette colors pass
  with the ink color `#111111`.
- The touchscreen UI uses the same theme, so screenshots of the device match the figures.

## Tables

- Real Word tables only, with a bold shaded header row that repeats across pages.
- Caption below the table: "Table 3.1: Title" (label bold italic).
- Data tables for results stay blank in Chapter 3 and are filled in Chapter 4.

## Citations

- IEEE style, numbered in order of first citation. Entries live in `src/refs.js`.
- Cite tables, figures, and formulas by title in the source (`{T:Title}`, `{F:Title}`,
  `{E:Title}`); the build turns them into numbers, so inserting a table never breaks a reference.
