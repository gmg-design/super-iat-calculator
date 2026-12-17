# Contributing to Super IAT Calculator

Thank you for helping improve **Super IAT Calculator & NTC Matcher**! Contributions in English or Italian are welcome.

## Submitting Verified OEM IAT Sensor Data

If you would like to add a new motorcycle or ECU preset to [`js/constants.js`](./js/constants.js):

1. Open an issue or Pull Request with:
   - Motorcycle brand, model, model years, and ECU family (if known).
   - Nominal **$R_{25}$ resistance at $25\,^\circ\text{C}$** (in `kΩ`) and **Beta constant ($B_{25/85}$)** from the service manual or thermistor datasheet.
   - Or, if derived via multimeter, provide at least **two resistance/temperature pairs** (e.g., room temperature ~`20°C` and warmed/cooled ~`5°C` or `35°C`) so $B$ can be verified accurately.

## Engineering & Code Guidelines

- **Zero runtime dependencies**: Keep the application 100% static with native ES Modules (`<script type="module">`) and no build step required.
- **GitHub Pages subpath compatibility**: Always use relative paths starting with `./` (never root-absolute `/...` asset paths) in HTML, CSS, JS, and Markdown.
- **XSS-safe DOM & SVG updates**: Never use `innerHTML`, `outerHTML`, or `document.write`. Build DOM/SVG nodes with `document.createElement`, `document.createElementNS`, `textContent`, and `replaceChildren`.
- **Pure calculation core**: Keep [`js/physics.js`](./js/physics.js), [`js/constants.js`](./js/constants.js), and [`js/i18n.js`](./js/i18n.js) strictly free of DOM globals (`document`, `window`, `localStorage`).
- **100% Bilingual Parity (EN + IT)**: Any new UI label, error message, preset, or chart caption added to [`js/i18n.js`](./js/i18n.js) must include matching keys in both `en` and `it`.

## Pull Request Checklist

1. Run the unit test suite locally and verify all tests pass:
   ```bash
   node --test tests/physics.test.mjs
   ```
2. Serve locally and test in a browser (EN & IT languages, Dark & Light themes, print preview):
   ```bash
   python3 -m http.server 8000
   ```
3. Update [`CHANGELOG.md`](./CHANGELOG.md) and documentation (`README.md` / `README.it.md`) when adding user-facing features or presets.
