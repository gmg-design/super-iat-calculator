# Changelog

All notable changes to **Super IAT Calculator & NTC Matcher** are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.0.0] - 2026-12-17

### Added
- **Modular GitHub Pages architecture**: Split monolithic HTML into semantic [`index.html`](./index.html), [`css/styles.css`](./css/styles.css), pure ES modules ([`js/constants.js`](./js/constants.js), [`js/physics.js`](./js/physics.js), [`js/i18n.js`](./js/i18n.js)), SVG chart renderer ([`js/chart.js`](./js/chart.js)), UI controller ([`js/ui.js`](./js/ui.js)), and entry point ([`js/app.js`](./js/app.js)).
- **Bilingual EN / IT interface**: English as primary language with instant live EN/IT header toggle, persisted in `localStorage` and `?lang=` URL query parameter.
- **GMG Design brand integration**: Embedded GMG Design vector favicon and adaptive dark/light header logos while preserving the clean dark-slate calculator aesthetic, plus an optional Light/Dark theme toggle.
- **Interactive SVG thermal curve (`0°C – 40°C`)**: Displays real Fuel Enrichment (%) vs flat target or Modified vs OEM Resistance (kΩ) with native tooltips and thermal drift summary.
- **Selectable configuration & 6-topology solver**: Added *Internal Replacement — 2 NTCs in Series* and *External Series Module — Single NTC*, plus click/radio row selection updating the chart and multimeter table in real time.
- **Workshop tools**: Shareable setup URLs, Excel-compatible UTF-8 BOM CSV export, A4 print stylesheet (`@media print`), custom Beta input + calculated Ideal Beta preset, and inline feedback for $R_{25}$ derivation.
- **Tests, Docs & CI/CD**: Added zero-dependency Node test suite ([`tests/physics.test.mjs`](./tests/physics.test.mjs)), bilingual [`README.md`](./README.md) & [`README.it.md`](./README.it.md), [`CONTRIBUTING.md`](./CONTRIBUTING.md), [`LICENSE`](./LICENSE), `.nojekyll`, `.gitignore`, and [`.github/workflows/pages.yml`](./.github/workflows/pages.yml).

### Fixed
- Completed standard `E12` resistor catalog (`1.2`, `1.8`, `180` kΩ were previously missing) and added selectable **Commercial**, **Full E12**, and **Extended E24** resistor catalogs.
- Fixed bench test table hardcoding to Option 1 only; now simulates any selected topology accurately, including exact dual-Beta series physics ($R_{\text{oem}}(T, B_{\text{oem}}) + R_{\text{mod}}(T, B_{\text{test}})$).
- Replaced hardcoded topology badge colors with dynamic error severity tiers (`<= 2%` green, `<= 5%` amber, `> 5%` red).
- Standardized all resistance table cells to 2 decimal places (`tabular-nums`).
- Added strict bounds validation preventing `NaN` states from negative/zero inputs and auto-synced OEM preset selector to `Custom` on manual or derived edits.

## [1.0.0]

### Added
- Initial single-file Italian HTML calculator supporting OEM presets, fuel enrichment slider, `deriveOem()`, E12 parallel matching, and `0°C – 40°C` multimeter table.
