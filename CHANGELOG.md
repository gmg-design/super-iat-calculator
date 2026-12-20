# Changelog

All notable changes to **Super IAT Calculator & NTC Matcher** are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.2.2] - 2026-12-20

### Added
- **Cookieless visit analytics (GoatCounter)**: Added the lightweight, privacy-friendly GoatCounter script (`mgabriele.goatcounter.com` via `https://gc.zgo.at/count.js`) to `index.html`.

### Changed
- **Updated EU/GDPR Cookie & Privacy Notice**: Updated footer note, `#privacy_modal` (EN/IT) with a dedicated **Cookieless Visit Statistics (GoatCounter)** section (zero cookies, no IP/PII stored, Art. 6(1)(f) GDPR & EU ePrivacy Art. 5(3)), and README privacy badges/copy.

## [2.2.1] - 2026-12-19

### Changed
- **License switched from MIT to GNU AGPLv3 (`AGPL-3.0-or-later`)**: Replaced `LICENSE` with the official GNU Affero General Public License v3.0 text, updated badges and docs in `README.md` / `README.it.md`, and added a `License: AGPLv3` link in the app footer alongside the source repository link.
- **Default landing view set to Guided Wizard**: Visitors without a shared setup URL (`?r=...`) now land directly in the 3-step `E6` **Guided Wizard**; shared setup links continue opening directly in **Advanced** mode so shared parameters remain immediately visible.

### Added
- **Browser language auto-detection**: Added `detectBrowserLang()` so first-time visitors with Italian as their primary browser language automatically see IT, while all other languages default to EN (explicit `?lang=` URL overrides and manual `EN/IT` header selections saved in `localStorage` still take precedence). Fixed `loadStoredLang()` to return `null` when no explicit preference is saved.
- **EU/GDPR Cookie & Privacy Notice**: Added a concise footer notice (`No tracking or profiling cookies`) and an accessible bilingual **`Cookie & Privacy`** modal detailing zero cookies/trackers, strictly necessary technical `localStorage` keys (`super-iat-lang`, `super-iat-theme`), GitHub Pages server log hosting transparency, and data-subject rights under the EU ePrivacy Directive & GDPR.
- **No default IAT preselection**: Both the **Guided Wizard** (Step 1 `Next` disabled until a card is tapped) and **Advanced** mode (`#preset` placeholder, calm `#select_sensor_prompt` banner, results hidden until selected) now explicitly require choosing a motorcycle/sensor preset or calibrating a Custom sensor. Shared setup URLs (`?r=...&b=...`) continue loading directly into Advanced mode.
- **Streamlined 2-point calibration (`Ambient + 0°C`)**: Replaced the `1-pt / 2-pt` toggle in Card 1 with a single 2-point multimeter flow (Reading 1 at ambient temp + Reading 2 in a fixed `0°C` ice-water bath) for accurate `R25` + `Beta` derivation.
- **Dedicated `0°C` ice-bath info tooltip (`i`)**: Added an accessible info button next to the fixed `0°C` reference row (clickable even before unlocking Custom) explaining how to prepare an accurate `0.0°C` crushed ice-water slurry while keeping sensor pins dry.
- **Interactive section info popovers (`i`)**: Added accessible circular info buttons (`aria-expanded`, `aria-controls`, `Escape`/outside-click dismissal, print-hidden) with concise bilingual EN/IT explanations across all sections of both **Advanced** mode (Sections 1–5 + simulation bar) and the 3-step **Guided Wizard**.
- **Bilingual legal disclaimer & road-legality notice**: Added a prominent inline legal notice box inside the Wizard (`legalNoticeTitle` / `legalNoticeBody`) and expanded the EN/IT footer disclaimer (`footerDisclaimer`) covering "as is" no-warranty terms, full limitation of liability for vehicle modifications/damages/injuries, potential emissions/homologation/road-worthiness impact, and obligation to comply with applicable local and national laws.

## [2.2.0] - 2026-12-19

### Added
- **Segmented mode switcher (`[ Wizard | Advanced ]`)**: Replaced single header toggle button with a clear dual-option mode pill (`#mode_btn_wizard` / `#mode_btn_advanced`) starting in Advanced by default.
- **Inline SVG icon system (`createUiIcon()`)**: Added crisp zero-dependency vector line icons (`document.createElementNS`, zero `innerHTML`) for Share, Reset, Sun/Moon theme toggle, Copy parts, CSV, Print, Checkmarks, Back/Next arrows, and Jump-to-table.
- **Mobile sticky bottom summary bar**: Added `#mobile_sticky_bar` (`<= 720px`, Advanced view only, safe-area aware) showing active NTC components, precision badge, active Beta, and a quick `Table ↓` scroll button.
- **Quick `Copy parts` button & catalog badge**: Added `#btn_copy_parts` inside Section 3 toolbar and `#active_catalog_badge` inside the shared simulation bar (`E6` / `Commercial` / `E12` / `E24`).
- **Custom `#gain` slider & detent marks**: Styled cross-browser circular slider thumb (`22px` desktop / `28px` touch) with exact-position magnetic detent tick marks (`5.0%`, `6.5%`, `7.2%`, `8.5%`) highlighting the active preset.
- **Wizard Result polish**: Added LCD-style `20°C / 25°C` multimeter readout cards, direct `Print Sheet` button, check icons on completed stepper pills, and subtle step fade-in transition.

### Fixed
- **WCAG AA contrast compliance**: Raised dark-mode `--red` from `#ef4444` (`3.89:1`) to `#f87171` (`~5.3:1`), light-mode `--accent` from `#0284c7` (`4.10:1`) to `#0369a1` (`~5.9:1`), and introduced semantic `--on-accent` (`#0b1324` dark / `#ffffff` light) for text over accent fills.
- **Mobile header & touch targets**: Collapsed utility button labels into crisp `44×44 px` icon buttons on mobile, enlarged coarse-pointer targets (`step-btn`, segmented controls, Wizard buttons), added `text-wrap: balance` on headings, and added `@media (prefers-reduced-motion: reduce)`.

## [2.1.0] - 2026-12-19

### Added
- **2-point OEM calibration (`R25 + Beta`)**: Added `1-pt` / `2-pt` toggle in Card 1 using `deriveOemFromTwoPoints()` to derive both Beta constant and nominal $R_{25}$ from two multimeter readings.
- **Owned-parts custom NTC simulator**: Added collapsible panel beneath Table 3 to test arbitrary `R1` / `R2` internal replacement combinations (`replace_parallel`, `replace_series`, `replace_single`) with URL sharing (`?cs=1&cm=...&cr1=...&cr2=...`).
- **Interactive touch/mouse chart & tolerance band**: Added HTML/CSS legend, spaced `5°C` markers, pointer/touch crosshair with floating tooltip, and optional `±1% / ±5%` tolerance envelope across both chart modes and bench table/CSV columns.
- **Magnetic preset detents & fine controls**: Added `snapGainToPreset()` tactile detent snapping on `#gain` (`5.0%`, `6.5%`, `7.2%`, `8.5%`) with `<datalist>` ticks, haptic pulse on touch, free `0.1%` `− / +` stepper + numeric input, and header **Reset** button.
- **Dynamic safety warnings**: Added non-blocking amber banner warning when enrichment exceeds `+10%` or simulated ECU temperature drops below `-20°C`.
- **Workshop UX polish**: Moved active setup & Beta selector into a shared simulation bar above the thermal curve, made the temperature column sticky on mobile in `#test_table`, switched CSV delimiter to `;` in Italian locale, and added a compact A4 print summary header.
- **Expanded OEM sensor database (`P3.14`)**: Organized `#preset` into 3 localized `<optgroup>` sections (*European / BMW / Marelli / Bosch*, *Japanese / Triumph / Denso / Keihin*, *Aftermarket / Industrial / Custom*) and added `Marelli ATS04/05`, `Bosch 0 280 130 039`, `Bosch 0 280 130 085`, `Denso / Keihin 2.0 kΩ`, `GM / Delphi 25036751`, and `NTC 10 kΩ / B3435`.
- **Guided Wizard (`js/wizard.js`) & Standard E6 catalog**: Added `SERIES_CATALOG.e6` (most widely stocked NTC values, e.g., `15 // 100 kΩ` for BMW `+7.2%`) and an optional 3-step touch-friendly assistant launched from the header (starts in Advanced mode by default). Uses `e6` automatically, implements `recommendBetaForSensor()` and `buildSimpleRecommendation()` (always using the simplest viable solution) with a `±2.0%` single-vs-parallel threshold, balanced-pair filter (`r2 / r1 ≤ 10`) guarded by a safe error fallback (`usedUnbalancedFallback`), optimal-vs-`3950 K` Beta drift comparison, `20°C / 25°C` bench check, shopping list copy, and one-click transfer into Advanced mode (`seriesKey = 'e6'`).

### Changed
- **Focused internal-replacement UI**: Simplified Section 3 *Best Commercial NTC Combinations* to the 4 internal replacement options (`1–4`), removed leftover external-series UI callouts and simulator modes for consistency, and removed the unused `rSeries` parameter from `findBestCombinations()`.

### Fixed
- Added LAN HTTP clipboard fallback (`textarea` + `execCommand('copy')` + `history.replaceState`) while keeping native `navigator.clipboard.writeText` on HTTPS/GitHub Pages.
- Updated Table 3 rows in-place to preserve keyboard focus on radio navigation and slider drags.
- Stored structured `deriveFeedbackState` so derived `R25`/`Beta` messages reflect the real matched preset and re-translate on live `EN ↔ IT` switch.
- Removed redundant boot calls in `js/app.js` and synced `<meta name="theme-color">` with Dark/Light mode.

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
