<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/gmg-logo-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="./assets/gmg-logo.svg">
    <img alt="GMG Design" src="./assets/gmg-logo.svg" width="140">
  </picture>
</p>

<h1 align="center">Super IAT Calculator &amp; NTC Matcher</h1>

<p align="center">
  <strong>Smarter IAT sensor tuning for fuel-injected motorcycles — straight from your browser.</strong><br>
  Pick your bike, choose your target enrichment, and get exact off-the-shelf NTC parts plus a multimeter bench check in seconds.
</p>

<p align="center">
  <a href="https://gabrielemur.github.io/super-iat-calculator/"><img src="https://img.shields.io/badge/🚀_Open_Web_App-gabrielemur.github.io-38bdf8?style=for-the-badge" alt="Open Super IAT Calculator on GitHub Pages"></a>
</p>

<p align="center">
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-AGPLv3-22c55e?style=flat-square" alt="GNU AGPLv3 License"></a>
  <img src="https://img.shields.io/badge/EN%20%7C%20IT-Auto--Detect-0ea5e9?style=flat-square" alt="Bilingual EN and IT">
  <img src="https://img.shields.io/badge/Privacy-Cookieless_Stats-14b8a6?style=flat-square" alt="Cookieless privacy-friendly stats">
  <img src="https://img.shields.io/badge/Works_on-Mobile_%26_Desktop-f59e0b?style=flat-square" alt="Mobile and Desktop">
</p>

<p align="center">
  🇬🇧 <strong>English</strong> &nbsp;|&nbsp; 🇮🇹 <a href="./README.it.md">Italiano</a>
</p>

---

## Live Web App

**Open it here — no install, no signup, no ads:**
👉 **https://gabrielemur.github.io/super-iat-calculator/**

*Automatically opens in Italian for Italian browsers and in English for everyone else. Works smoothly on phones, tablets, and desktop browsers — right on the workshop bench.*

---

## How It Works (3 Simple Steps)

| Step | What you do | What you get |
| :---: | :--- | :--- |
| **1** | **Select your motorcycle / IAT sensor** | Instant OEM resistance & Beta curve — tap the **OEM** button on any card to double-check part numbers |
| **2** | **Choose your enrichment target** | Pick **Base (+5.0%)**, **Medium (+6.5%)**, **Balanced (+7.2%)**, or **Power (+8.5%)** based on your exhaust & filter |
| **3** | **Grab your ready-to-buy NTC setup** | Simplest standard **E6** solution (single or balanced parallel pair), recommended **Beta**, **20°C / 25°C** multimeter check & copyable shopping list |

> Don't know your bike's sensor? Tap **"I don't know / Measure with multimeter"** to calibrate any unknown NTC with just two readings: room temperature and a `0°C` ice-water glass.

---

## Why Riders & Builders Like It

- 🧭 **Guided Wizard by default** — Get a reliable, easy-to-source **E6** NTC recommendation (`1x single` within `±2.0%` or a balanced `2x parallel` pair) with zero clutter.
- 🔬 **Full Advanced Mode when you need depth** — Compare 4 internal replacement topologies across **E6**, **Commercial**, **E12**, and **E24** catalogs, simulate NTC parts you already own, and fine-tune enrichment in `0.1%` steps.
- 🧊 **Built-in 2-point calibration** — Measure your unknown sensor at ambient temperature and in crushed ice water (`0°C`) to derive both exact `R25` and `Beta` — with an inline step-by-step tip.
- 📈 **Interactive `0°C – 40°C` thermal curve** — Drag or tap across the chart to inspect real enrichment (%), resistance (`kΩ`), ECU-perceived temperature, and `±1% / ±5%` component tolerance bands.
- 🧰 **Workshop-ready outputs** — Copy your shopping list, share your exact setup via URL, export Excel-ready **CSV** (`,` in EN, `;` in IT), or print a clean single-page **A4 bench test sheet**.
- 🔒 **Private by design** — All calculations run locally in your browser. Zero tracking cookies, zero advertising, zero external fonts. Uses only optional local preferences (language/theme) and anonymous cookieless visit counts via **GoatCounter**.

---

## Supported Motorcycles & OEM Sensor Codes

| Group | Motorcycle / Sensor | Nominal $R_{25}$ | Beta ($B$) | OEM / Reference Codes | Notes |
| :--- | :--- | :---: | :---: | :--- | :--- |
| European | **BMW Motorrad** (`F800GS`, `R1200`, `K1200/1300`) | `5.0 kΩ` | `3960 K` | `13621739510`, `13629899008` | Standard BMW airbox NTC |
| European | **Ducati / KTM / Moto Guzzi / Aprilia** (`Marelli/Bosch`) | `2.2 kΩ` | `3900 K` | Ducati `55240121A`, Aprilia `AP8124852`, Guzzi `GU30729330`, Marelli `219244250500`, KTM `61041080000` / `60041080000` | Common European EFI platforms |
| European | **Magneti Marelli `ATS04 / ATS05`** | `3.0 kΩ` | `4040 K` | Marelli `ATS05` (`08-03ATS05`), `ATS04` (`215810020901`), Ducati `55240121A`, Guzzi `GU30729330` | Derived from `20°C ≈ 3.78 kΩ`, `25°C = 3.0 kΩ` |
| European | **Bosch `0 280 130 039`** (`NTC M12-L`) | `2.04 kΩ` | `3450 K` | Bosch `0 280 130 039`, VW/Audi `046905379`, BMW `13621711371`, Porsche `92860614300`, Fiat `46433052`, Opel `90541577`, Honda `37880-P5T-G00` | `0°C–40°C` fit on Bosch Motorsport table |
| European | **Bosch `0 280 130 085`** (`Open-Element`) | `1.98 kΩ` | `3370 K` | Bosch `0 280 130 085`, VW/Audi `058905379`, Porsche `99360611400`, Fiat `7076354`, Delphi `TS10491`, Hella `009109181` | Fast-response airbox sensor |
| Japanese | **Honda / Yamaha / Kawasaki** (`Denso/Keihin`) | `2.5 kΩ` | `3950 K` | Honda `37880-KWW-C01` / `37880-MBG-013` / `37880-P05-A00`, Yamaha `5YU-85886-00` / `8FP-85886-00`, Kawasaki `21176-0048` | Typical Japanese airbox sensor |
| Japanese | **Suzuki / Triumph** | `3.3 kΩ` | `3950 K` | Suzuki `13650-41F10`, Triumph `T1290088` / `T1292004` / `T1290627` / `T2200628` | Standard `3.3 kΩ` airbox IAT |
| Japanese | **Denso / Keihin Standard `2.0 kΩ`** | `2.0 kΩ` | `3950 K` | Aprilia `AP8124936`, Keihin EFI `2.0–2.4 kΩ` | Universal `2.0 kΩ` EFI probe |
| Aftermarket | **GM / Delphi `25036751`** | `2.75 kΩ` | `3975 K` | GM/Delphi `25036751` / `25037225` / `25037334`, ACDelco `213-190`, GM `12160244` (`213-243`, push-in) | Standalone ECU / MegaSquirt (`0°C–40°C` fit) |
| Aftermarket | **Industrial / Custom** | `10.0 kΩ` | `3950 K` | `MF52-103 (B3950)`, Vishay `NTCLE100E3103` (`B3977` ref) | Generic aftermarket / industrial probes |
| Aftermarket | **Precision NTC `10 kΩ / B3435`** | `10.0 kΩ` | `3435 K` | Semitec `103AT-2` / `103AT-11`, `MF52-103 (B3435)` | Common Semitec `103AT` / Vishay curve |
| Aftermarket | **Custom** | Manual / Derived | Manual / Derived | — | Unlocked for 2-point multimeter calibration |

*Note: OEM part numbers are reference equivalents; always verify connector keying and resistance curve in your motorcycle's service manual before ordering.*

---

<details>
<summary><strong>For the curious: Thermodynamic &amp; Electrical Model</strong></summary>

1. **2-Parameter NTC Beta Model**:
   $$R(T) = R_{25} \cdot \exp\left(B\left(\frac{1}{T} - \frac{1}{T_{\text{ref}}}\right)\right), \qquad T_{\text{ref}} = 298.15\text{ K } (25\,^\circ\text{C})$$

2. **2-Point Beta Derivation**:
   $$B = \frac{\ln(R_1 / R_2)}{\frac{1}{T_1} - \frac{1}{T_2}}, \qquad R_{25} = \frac{R_1}{\exp\left(B\left(\frac{1}{T_1} - \frac{1}{T_{\text{ref}}}\right)\right)}$$

3. **Ideal Gas Air-Density Fuel Scaling**:
   $$k_{\text{fuel}} = 1 + \frac{\text{Gain}\%}{100} = \frac{T_{\text{real}}}{T_{\text{sim}}}, \qquad T_{\text{sim}} = \frac{T_{\text{ref}}}{k_{\text{fuel}}}$$

4. **Ideal Beta for Flat Enrichment Across Temperature**:
   $$B_{\text{ideal}} = B_{\text{oem}} \cdot k_{\text{fuel}}$$
   When the replacement NTC network matches $R_{\text{target}}$ at $25\,^\circ\text{C}$ and uses $B = B_{\text{ideal}}$, enrichment stays flat across the entire `0°C – 40°C` window.

</details>

---

## Disclaimer

This tool is provided for informational, educational, and bench-testing purposes only, "as is", without warranty of any kind. Modifying a motor vehicle's intake air temperature (IAT) signal alters open-loop and transient fueling, may affect emissions and homologation, and may make the vehicle unsuitable or unlawful for public road use. Always verify air-fuel ratio (AFR) and engine safety parameters, and comply with all applicable local and national laws before use.

## Contributing & License

Have verified OEM resistance/Beta readings for your bike? Contributions are welcome — see [CONTRIBUTING.md](./CONTRIBUTING.md) and [CHANGELOG.md](./CHANGELOG.md).

Released under the [GNU Affero General Public License v3.0 (AGPLv3)](./LICENSE) (`AGPL-3.0-or-later`) — Copyright © 2026 **gmg-design**.
