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
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-22c55e?style=flat-square" alt="MIT License"></a>
  <img src="https://img.shields.io/badge/Dependencies-Zero-0ea5e9?style=flat-square" alt="Zero Dependencies">
  <img src="https://img.shields.io/badge/Modules-Native%20ESM-f59e0b?style=flat-square" alt="Native ES Modules">
</p>

Universal, zero-dependency web calculator for **Intake Air Temperature (IAT)** sensor tuning on fuel-injected motorcycles using commercial **NTC thermistors**. Designed for workshop bench matching, thermal stability analysis, and GitHub Pages hosting.

Live app URL (once GitHub Pages is enabled): **`https://gmg-design.github.io/super-iat-calculator/`**

---

## Features (v2.0)

- **OEM Sensor Presets & Multimeter R25 Derivation**: Built-in presets for major motorcycle ECUs (`BMW`, `Ducati/KTM/Guzzi/Aprilia`, `Honda/Yamaha/Kawasaki`, `Suzuki/Triumph`, `10 kΩ Custom`), plus a reverse calculator to derive nominal $R_{25}$ from a room-temperature multimeter resistance reading.
- **Target Enrichment Solver**: Computes target $R_{25}$, thermal shift ($\Delta T$), estimated transient AFR, ideal Beta ($B_{\text{ideal}}$) for a flat enrichment curve, and external series resistance target.
- **6-Topology Commercial NTC Matcher**: Searches selectable **Commercial**, **Full E12**, and **Extended E24** resistor catalogs for:
  1. Internal Replacement — 2 NTCs in Parallel (Top Precision)
  2. Internal Replacement — 2 NTCs in Parallel (Alternative)
  3. Internal Replacement — 2 NTCs in Series
  4. Internal Replacement — Single NTC
  5. External Series Module with OEM IAT — 2 NTCs in Parallel
  6. External Series Module with OEM IAT — Single NTC
- **Interactive SVG Thermal Behavior Curve (`0°C – 40°C`)**: Toggle between real **Fuel Enrichment (%)** vs flat target and **Resistance (kΩ)** modified vs OEM, with live thermal drift readout (`Min`, `Max`, `Spread`).
- **Topology-Aware Bench Test Table (`0°C – 40°C`)**: Selecting any row in Section 3 updates the chart and bench table with dynamic columns, consistent `0.01 kΩ` formatting, exact dual-Beta simulation for external series modules, custom Beta selector (including auto-calculated $B_{\text{ideal}}$), **CSV export** (UTF-8 BOM for Excel), and **A4 print stylesheet**.
- **Bilingual EN / IT & Workshop Utilities**: English primary with instant **EN / IT** switcher, shareable configuration URLs (`?lang=...&r=...&b=...&g=...`), and optional **Dark / Light** theme toggle.

---

## Supported OEM Sensor Presets

| Manufacturer / Family | Nominal $R_{25}$ | Beta ($B_{25/85}$) | Notes |
| :--- | :---: | :---: | :--- |
| **BMW Motorrad** (`F800GS`, `R1200`, `K1200/1300`) | `5.0 kΩ` | `3960 K` | Standard BMW airbox NTC |
| **Ducati / KTM / Moto Guzzi / Aprilia** (`Marelli/Bosch`) | `2.2 kΩ` | `3900 K` | Common European EFI platforms |
| **Honda / Yamaha / Kawasaki** (`Denso/Keihin`) | `2.5 kΩ` | `3950 K` | Typical Japanese airbox sensor |
| **Suzuki / Triumph** | `3.3 kΩ` | `3950 K` | Standard 3.3 kΩ airbox IAT |
| **Industrial / Custom** | `10.0 kΩ` | `3950 K` | Generic aftermarket / industrial probes |
| **Custom** | Manual / Derived | Manual | Auto-selected when editing or deriving $R_{25}$ |

---

## Thermodynamic & Electrical Model

1. **2-Parameter NTC Steinhart–Hart Beta Model**:
   $$R(T) = R_{25} \cdot \exp\left(B\left(\frac{1}{T} - \frac{1}{T_{\text{ref}}}\right)\right), \qquad T_{\text{ref}} = 298.15\text{ K } (25\,^\circ\text{C})$$

2. **Ideal Gas Air-Density Fuel Scaling**:
   $$k_{\text{fuel}} = 1 + \frac{\text{Gain}\%}{100} = \frac{T_{\text{real}}}{T_{\text{sim}}}, \qquad T_{\text{sim}} = \frac{T_{\text{ref}}}{k_{\text{fuel}}}$$

3. **Exact Ideal Beta for Flat Enrichment Across Temperature**:
   $$B_{\text{ideal}} = B_{\text{oem}} \cdot k_{\text{fuel}}$$
   When the replacement thermistor network matches $R_{\text{target}}$ at $25\,^\circ\text{C}$ and uses $B = B_{\text{ideal}}$, the fuel enrichment percentage stays constant across the entire `0°C – 40°C` operating window.

4. **External Series Module Physics**:
   When keeping the original sensor in series with an external NTC network, total resistance seen by the ECU combines both thermal curves independently:
   $$R_{\text{tot}}(T) = R_{\text{oem}}(T, B_{\text{oem}}) + R_{\text{mod}}(T, B_{\text{test}})$$

---

## Repository Structure

```text
.
├── index.html                    # Main GitHub Pages entry point (semantic HTML5)
├── .nojekyll                      # Bypass Jekyll processing on GitHub Pages
├── .gitignore                    # Standard OS / IDE / Node ignores
├── LICENSE                       # MIT License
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

Released under the [MIT License](./LICENSE) — Copyright © 2026 **gmg-design**.
