<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/gmg-logo-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="./assets/gmg-logo.svg">
    <img alt="GMG Design" src="./assets/gmg-logo.svg" width="140">
  </picture>
</p>

<h1 align="center">Super IAT Calculator &amp; NTC Matcher</h1>

<p align="center">
  🇬🇧 <strong>English</strong> | 🇮🇹 <a href="./README.it.md">Italiano</a>
</p>

<p align="center">
  <a href="https://gmg-design.github.io/super-iat-calculator/"><img src="https://img.shields.io/badge/GitHub%20Pages-Live%20Demo-38bdf8?style=flat-square" alt="GitHub Pages"></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-AGPLv3-22c55e?style=flat-square" alt="GNU AGPLv3 License"></a>
  <img src="https://img.shields.io/badge/Dependencies-Zero-0ea5e9?style=flat-square" alt="Zero Dependencies">
  <img src="https://img.shields.io/badge/Modules-Native%20ESM-f59e0b?style=flat-square" alt="Native ES Modules">
</p>

Universal, zero-dependency web calculator for **Intake Air Temperature (IAT)** sensor tuning on fuel-injected motorcycles using commercial **NTC thermistors**. Designed for workshop bench matching, thermal stability analysis, and GitHub Pages hosting.

Live app URL (once GitHub Pages is enabled): **`https://gmg-design.github.io/super-iat-calculator/`**

---

## Features (v2.2)

- **OEM Sensor Presets & 1-pt / 2-pt Multimeter Calibration**: Built-in presets for major motorcycle ECUs (`BMW`, `Ducati/KTM/Guzzi/Aprilia`, `Honda/Yamaha/Kawasaki`, `Suzuki/Triumph`, `10 kΩ Custom`), plus **1-point** ($R_{25}$ derivation) and **2-point** (exact $R_{25}$ + $B_{\text{oem}}$ derivation) multimeter calibration.
- **Target Enrichment Solver & Safety Warnings**: Slider with **magnetic preset detents** (`5.0%`, `6.5%`, `7.2%`, `8.5%`) for touch dragging, fine `− / +` `0.1%` stepper and numeric input, quick `Reset`, KPIs ($R_{25}$ target, $\Delta T$, AFR, $B_{\text{ideal}}$), and dynamic non-blocking warnings for extreme enrichment (`> +10%`) or cold ECU readings (`< -20°C`).
- **4-Option Commercial NTC Matcher + Owned Parts Simulator**: Searches selectable **Standard E6**, **Commercial**, **Full E12**, and **Extended E24** resistor catalogs for direct internal replacement:
  1. Internal Replacement — 2 NTCs in Parallel (Top Precision)
  2. Internal Replacement — 2 NTCs in Parallel (Alternative)
  3. Internal Replacement — 2 NTCs in Series
  4. Internal Replacement — Single NTC
  - Optional collapsible **Simulate owned NTC parts** panel to test custom `R1` / `R2` values directly in the chart and bench table.
- **Interactive SVG Thermal Behavior Curve (`0°C – 40°C`)**: Shared simulation bar (`Beta` + `Tolerance ±1% / ±5%`) above the chart, HTML/CSS legend, mouse & touch **crosshair + floating tooltip**, thermal drift readout (`Min`, `Max`, `Spread`), and shaded tolerance envelope.
- **Bench Test Table (`0°C – 40°C`)**: Dynamic columns for the selected option, sticky temperature column on mobile, optional tolerance range column (`min–max kΩ`), consistent `0.01 kΩ` formatting, locale-aware **CSV export** (`,` in EN, `;` in IT with UTF-8 BOM), and clean 1-page **A4 print stylesheet** with summary header.
- **Bilingual EN / IT & Workshop Utilities**: English primary with instant **EN / IT** switcher, shareable configuration URLs (`?lang=...&r=...&b=...&g=...&tol=...`) with HTTPS + LAN HTTP clipboard fallback, and **Dark / Light** theme toggle with synced `theme-color`.
- **Guided Wizard (`Wizard Guidato`)**: Default landing view — 3-step touch-friendly assistant (shared setup URLs open directly in Advanced mode). Uses the widely stocked **E6** catalog (e.g., `15 // 100 kΩ` for BMW `+7.2%`), always recommends the simplest viable internal replacement (`1x Single` within `±2.0%` error, or balanced `2x Parallel` with `r2 / r1 ≤ 10` and safe accuracy fallback), compares optimal commercial Beta vs easy-to-find `3950 K`, displays quick `20°C / 25°C` multimeter checks, copies a ready-to-buy shopping list, transfers straight into Advanced mode (`E6`), and displays a clear legal liability & road-legality disclaimer.

---

## Supported OEM Sensor Presets

| Group | Manufacturer / Sensor | Nominal $R_{25}$ | Beta ($B$) | Notes |
| :--- | :--- | :---: | :---: | :--- |
| European | **BMW Motorrad** (`F800GS`, `R1200`, `K1200/1300`) | `5.0 kΩ` | `3960 K` | Standard BMW airbox NTC |
| European | **Ducati / KTM / Moto Guzzi / Aprilia** (`Marelli/Bosch`) | `2.2 kΩ` | `3900 K` | Common European EFI platforms |
| European | **Magneti Marelli `ATS04 / ATS05`** | `3.0 kΩ` | `4040 K` | Derived from `20°C ≈ 3.78 kΩ`, `25°C = 3.0 kΩ` |
| European | **Bosch `0 280 130 039`** (`NTC M12-L`) | `2.04 kΩ` | `3450 K` | `0°C–40°C` fit on Bosch Motorsport table |
| European | **Bosch `0 280 130 085`** (`Open-Element`) | `1.98 kΩ` | `3370 K` | Fast-response airbox sensor |
| Japanese | **Honda / Yamaha / Kawasaki** (`Denso/Keihin`) | `2.5 kΩ` | `3950 K` | Typical Japanese airbox sensor |
| Japanese | **Suzuki / Triumph** | `3.3 kΩ` | `3950 K` | Standard `3.3 kΩ` airbox IAT |
| Japanese | **Denso / Keihin Standard `2.0 kΩ`** | `2.0 kΩ` | `3950 K` | Universal `2.0 kΩ` EFI probe |
| Aftermarket | **GM / Delphi `25036751`** | `2.75 kΩ` | `3975 K` | Standalone ECU / MegaSquirt (`0°C–40°C` fit) |
| Aftermarket | **Industrial / Custom** | `10.0 kΩ` | `3950 K` | Generic aftermarket / industrial probes |
| Aftermarket | **Precision NTC `10 kΩ / B3435`** | `10.0 kΩ` | `3435 K` | Common Semitec `103AT` / Vishay curve |
| Aftermarket | **Custom** | Manual / Derived | Manual / Derived | Auto-selected when editing or deriving |

---

## Thermodynamic & Electrical Model

1. **2-Parameter NTC Steinhart–Hart Beta Model**:
   $$R(T) = R_{25} \cdot \exp\left(B\left(\frac{1}{T} - \frac{1}{T_{\text{ref}}}\right)\right), \qquad T_{\text{ref}} = 298.15\text{ K } (25\,^\circ\text{C})$$

2. **2-Point Beta Derivation**:
   $$B = \frac{\ln(R_1 / R_2)}{\frac{1}{T_1} - \frac{1}{T_2}}, \qquad R_{25} = \frac{R_1}{\exp\left(B\left(\frac{1}{T_1} - \frac{1}{T_{\text{ref}}}\right)\right)}$$

3. **Ideal Gas Air-Density Fuel Scaling**:
   $$k_{\text{fuel}} = 1 + \frac{\text{Gain}\%}{100} = \frac{T_{\text{real}}}{T_{\text{sim}}}, \qquad T_{\text{sim}} = \frac{T_{\text{ref}}}{k_{\text{fuel}}}$$

4. **Exact Ideal Beta for Flat Enrichment Across Temperature**:
   $$B_{\text{ideal}} = B_{\text{oem}} \cdot k_{\text{fuel}}$$
   When the replacement thermistor network matches $R_{\text{target}}$ at $25\,^\circ\text{C}$ and uses $B = B_{\text{ideal}}$, the fuel enrichment percentage stays constant across the entire `0°C – 40°C` operating window.

---

## Repository Structure

```text
.
├── index.html                    # Main GitHub Pages entry point (semantic HTML5)
├── .nojekyll                      # Bypass Jekyll processing on GitHub Pages
├── .gitignore                    # Standard OS / IDE / Node ignores
├── LICENSE                       # GNU AGPLv3 License
├── README.md                     # English documentation (primary)
├── README.it.md                  # Italian documentation
├── CONTRIBUTING.md               # Contribution & OEM preset guidelines
├── CHANGELOG.md                  # Release history
├── assets/
│   ├── gmg-favicon.svg           # GMG Design vector favicon
│   ├── gmg-logo-dark.svg         # GMG Design logo (dark theme)
│   └── gmg-logo.svg              # GMG Design logo (light theme)
├── css/
│   └── styles.css                # Dark/Light theme tokens, responsive layout & print CSS
├── js/
│   ├── constants.js              # Physical constants, OEM presets, E12/E24 catalogs
│   ├── i18n.js                   # EN / IT translation dictionary and formatters
│   ├── physics.js                # Pure thermodynamic engine and NTC solver
│   ├── chart.js                  # Zero-dependency SVG curve renderer
│   ├── ui.js                     # DOM controller, URL sharing, CSV export, theme
│   ├── wizard.js                 # 3-step Guided Wizard controller & shopping list
│   └── app.js                    # ES module entry point and event wiring
├── tests/
│   └── physics.test.mjs          # Zero-dependency Node unit test suite (node:test)
└── .github/
    └── workflows/
        └── pages.yml             # CI test + GitHub Pages deployment workflow
```

---

## Local Development & Unit Tests

Because the app uses native ES Modules (`<script type="module">`), serve the directory over HTTP rather than opening `index.html` via `file://`:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000/` in your browser.

To run the unit tests (requires Node.js 20+):

```bash
node --test tests/physics.test.mjs
```

---

## Deploying to GitHub Pages

This repository includes [`.github/workflows/pages.yml`](./.github/workflows/pages.yml), which runs `node --test tests/physics.test.mjs` and publishes the static site on every push to `main`.

1. Open your repository on GitHub and go to **Settings → Pages**.
2. Under **Build and deployment → Source**, select **GitHub Actions**.
3. Trigger a run (push to `main` or click **Run workflow** under the **Actions** tab).

> **Note on Repository Visibility**: On a **GitHub Free** plan, GitHub Pages requires the repository to be **Public** (*Settings → General → Danger Zone → Change visibility*). Private repositories can publish to GitHub Pages on GitHub Pro, Team, or Enterprise plans.

*(Fallback: **Deploy from a branch** → `main` → `/ (root)` also works out of the box thanks to `.nojekyll` and root-relative `./` paths.)*

---

## Disclaimer

This tool provides thermodynamic and electrical calculations for workshop bench verification, educational reference, and track/off-road tuning. Modifying ECU intake air temperature signals alters open-loop and transient fueling: always verify air-fuel ratio (AFR), closed-loop fuel trims, and engine knock margins before riding.

## Contributing & License

Contributions (especially verified OEM IAT resistance/Beta measurements) are welcome — see [CONTRIBUTING.md](./CONTRIBUTING.md) and [CHANGELOG.md](./CHANGELOG.md).

Released under the [GNU Affero General Public License v3.0 (AGPLv3)](./LICENSE) (`AGPL-3.0-or-later`) — Copyright © 2026 **gmg-design**.
