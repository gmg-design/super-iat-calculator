<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/gmg-logo-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="./assets/gmg-logo.svg">
    <img alt="GMG Design" src="./assets/gmg-logo.svg" width="140">
  </picture>
</p>

<h1 align="center">Super IAT Calculator &amp; NTC Matcher</h1>

<p align="center">
  🇬🇧 <a href="./README.md">English</a> | 🇮🇹 <strong>Italiano</strong>
</p>

<p align="center">
  <a href="https://gmg-design.github.io/super-iat-calculator/"><img src="https://img.shields.io/badge/GitHub%20Pages-Live%20Demo-38bdf8?style=flat-square" alt="GitHub Pages"></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/Licenza-AGPLv3-22c55e?style=flat-square" alt="Licenza GNU AGPLv3"></a>
  <img src="https://img.shields.io/badge/Dipendenze-Zero-0ea5e9?style=flat-square" alt="Zero Dipendenze">
  <img src="https://img.shields.io/badge/Moduli-ESM%20Nativi-f59e0b?style=flat-square" alt="ES Modules Nativi">
</p>

Calcolatore web universale a zero dipendenze per la modifica del sensore **temperatura aria aspirata (IAT)** su moto a iniezione elettronica tramite termistori **NTC commerciali**. Progettato per il dimensionamento al banco, la verifica al multimetro e la pubblicazione su GitHub Pages.

URL pubblico (una volta attivato GitHub Pages): **`https://gmg-design.github.io/super-iat-calculator/`**

---

## Funzionalità (v2.2)

- **Preset OEM & Calibrazione Multimetro 1 pt / 2 pt**: Preset pronti per le principali ECU moto (`BMW`, `Ducati/KTM/Guzzi/Aprilia`, `Honda/Yamaha/Kawasaki`, `Suzuki/Triumph`, `10 kΩ Custom`), più calibrazione inversa a **1 punto** (derivazione $R_{25}$) e a **2 punti** (derivazione esatta di $R_{25}$ e $B_{\text{oem}}$).
- **Target Prestazionale & Avvisi Sicurezza**: Slider con **scatti magnetici sui 4 preset** (`5.0%`, `6.5%`, `7.2%`, `8.5%`) per uso touch, stepper fine `− / +` da `0.1%` con campo numerico, tasto `Reset`, KPI ($R_{25}$ target, $\Delta T$, AFR, $B_{\text{ideale}}$) e avvisi dinamici non bloccanti per arricchimenti estremi (`> +10%`) o letture ECU molto fredde (`< -20°C`).
- **Matcher NTC a 4 Opzioni + Simulatore Componenti Propri**: Analizza i cataloghi **E6 Standard**, **NTC Commerciali**, **E12 Completa** ed **E24 Estesa** per la sostituzione interna diretta:
  1. Sostituzione Interna — 2 NTC in Parallelo (Top Precisione)
  2. Sostituzione Interna — 2 NTC in Parallelo (Alternativa)
  3. Sostituzione Interna — 2 NTC in Serie
  4. Sostituzione Interna — 1 NTC Singola
  - Pannello espandibile **Simula NTC già in possesso** per testare valori `R1` / `R2` liberi direttamente nel grafico e nella tabella collaudo.
- **Grafico SVG Curva Termica (`0°C – 40°C`)**: Barra simulazione condivisa (`Beta` + `Tolleranza ±1% / ±5%`) sopra il grafico, legenda HTML/CSS, **crosshair + tooltip floating** per mouse e touch, indicatore di stabilità termica (`Min`, `Max`, escursione) e banda sfumata di tolleranza.
- **Tabella Collaudo Multimetro (`0°C – 40°C`)**: Colonne dinamiche per la configurazione attiva, colonna temperatura fissa (`sticky`) su mobile, colonna opzionale tolleranza (`min–max kΩ`), formattazione uniforme `0.01 kΩ`, **esportazione CSV** localizzata (`,` in EN, `;` in IT con UTF-8 BOM per Excel) e **scheda stampa A4** con intestazione riepilogativa.
- **Bilingue EN / IT & Utility da Officina**: Inglese principale con selettore istantaneo **EN / IT**, link condivisibile del setup (`?lang=...&r=...&b=...&g=...&tol=...`) con fallback clipboard per HTTP LAN e toggle **Tema Scuro / Chiaro** con `theme-color` sincronizzato.
- **Wizard Guidato (`Guided Wizard`)**: Schermata di atterraggio predefinita — assistente a 3 passi ottimizzato per touch (i link condivisi con parametri aprono direttamente in modalità Avanzata). Usa il catalogo **E6** ad alta reperibilità (es. `15 // 100 kΩ` su BMW `+7.2%`), consiglia sempre la sostituzione interna più semplice (`1x NTC Singola` entro `±2.0%` di errore, oppure `2x NTC in Parallelo` bilanciate con `r2 / r1 ≤ 10` e fallback automatico di sicurezza), confronta il Beta commerciale ottimale con il `3950 K` più facile da trovare, mostra la verifica rapida al multimetro a `20°C / 25°C`, permette di copiare la lista spesa, apre direttamente il setup in Avanzata (`E6`) e include un avviso legale su esclusione di responsabilità e conformità stradale.

---

## Preset Sensori OEM Supportati

| Gruppo | Costruttore / Sensore | $R_{25}$ Nominale | Beta ($B$) | Note |
| :--- | :--- | :---: | :---: | :--- |
| Europee | **BMW Motorrad** (`F800GS`, `R1200`, `K1200/1300`) | `5.0 kΩ` | `3960 K` | Sensore airbox standard BMW |
| Europee | **Ducati / KTM / Moto Guzzi / Aprilia** (`Marelli/Bosch`) | `2.2 kΩ` | `3900 K` | Piattaforme EFI europee comuni |
| Europee | **Magneti Marelli `ATS04 / ATS05`** | `3.0 kΩ` | `4040 K` | Derivato da `20°C ≈ 3.78 kΩ`, `25°C = 3.0 kΩ` |
| Europee | **Bosch `0 280 130 039`** (`NTC M12-L`) | `2.04 kΩ` | `3450 K` | Fit `0°C–40°C` su tabella Bosch Motorsport |
| Europee | **Bosch `0 280 130 085`** (`Open-Element`) | `1.98 kΩ` | `3370 K` | Sensore airbox a risposta rapida |
| Giapponesi | **Honda / Yamaha / Kawasaki** (`Denso/Keihin`) | `2.5 kΩ` | `3950 K` | Sensore airbox standard moto giapponesi |
| Giapponesi | **Suzuki / Triumph** | `3.3 kΩ` | `3950 K` | IAT standard da `3.3 kΩ` |
| Giapponesi | **Denso / Keihin Standard `2.0 kΩ`** | `2.0 kΩ` | `3950 K` | Sonda EFI universale `2.0 kΩ` |
| Aftermarket | **GM / Delphi `25036751`** | `2.75 kΩ` | `3975 K` | ECU standalone / MegaSquirt (fit `0°C–40°C`) |
| Aftermarket | **Sensori Industriali / Custom** | `10.0 kΩ` | `3950 K` | Sonde generiche / industriali |
| Aftermarket | **NTC di Precisione `10 kΩ / B3435`** | `10.0 kΩ` | `3435 K` | Curva standard Semitec `103AT` / Vishay |
| Aftermarket | **Personalizzato** | Manuale / Derivato | Manuale / Derivato | Selezionato in automatico modificando i valori |

---

## Modello Termodinamico ed Elettrico

1. **Equazione NTC Beta a 2 Parametri**:
   $$R(T) = R_{25} \cdot \exp\left(B\left(\frac{1}{T} - \frac{1}{T_{\text{ref}}}\right)\right), \qquad T_{\text{ref}} = 298.15\text{ K } (25\,^\circ\text{C})$$

2. **Derivazione Beta a 2 Punti**:
   $$B = \frac{\ln(R_1 / R_2)}{\frac{1}{T_1} - \frac{1}{T_2}}, \qquad R_{25} = \frac{R_1}{\exp\left(B\left(\frac{1}{T_1} - \frac{1}{T_{\text{ref}}}\right)\right)}$$

3. **Scala Densità Aria (Legge dei Gas Ideali)**:
   $$k_{\text{fuel}} = 1 + \frac{\text{Gain}\%}{100} = \frac{T_{\text{reale}}}{T_{\text{sim}}}, \qquad T_{\text{sim}} = \frac{T_{\text{ref}}}{k_{\text{fuel}}}$$

4. **Beta Ideale per Curva di Arricchimento Piatta**:
   $$B_{\text{ideale}} = B_{\text{oem}} \cdot k_{\text{fuel}}$$
   Quando il modulo sostitutivo eguaglia $R_{\text{target}}$ a $25\,^\circ\text{C}$ e ha $B = B_{\text{ideale}}$, la percentuale di arricchimento rimane costante lungo tutto l'intervallo `0°C – 40°C`.

---

## Struttura della Repository

```text
.
├── index.html                    # Entry point GitHub Pages (HTML5 semantico)
├── .nojekyll                      # Disabilita Jekyll su GitHub Pages
├── .gitignore                    # Esclusioni standard OS / IDE / Node
├── LICENSE                       # Licenza GNU AGPLv3
├── README.md                     # Documentazione principale (Inglese)
├── README.it.md                  # Documentazione in Italiano
├── CONTRIBUTING.md               # Linee guida per contributi e preset OEM
├── CHANGELOG.md                  # Registro delle versioni
├── assets/
│   ├── gmg-favicon.svg           # Favicon vettoriale GMG Design
│   ├── gmg-logo-dark.svg         # Logo GMG Design (tema scuro)
│   └── gmg-logo.svg              # Logo GMG Design (tema chiaro)
├── css/
│   └── styles.css                # Variabili tema Dark/Light, layout responsive e stampa
├── js/
│   ├── constants.js              # Costanti fisiche, preset OEM, cataloghi E12/E24
│   ├── i18n.js                   # Dizionario bilingue EN / IT e formattatori
│   ├── physics.js                # Motore termodinamico puro e solver NTC
│   ├── chart.js                  # Renderer grafico SVG a zero dipendenze
│   ├── ui.js                     # Controller DOM, URL condivisibile, export CSV, tema
│   ├── wizard.js                 # Controller Wizard Guidato a 3 passi e lista spesa
│   └── app.js                    # Entry point ES Module e binding eventi
├── tests/
│   └── physics.test.mjs          # Suite unit test Node a zero dipendenze (node:test)
└── .github/
    └── workflows/
        └── pages.yml             # Workflow CI test + deploy su GitHub Pages
```

---

## Sviluppo Locale e Unit Test

Poiché l'applicazione utilizza ES Modules nativi (`<script type="module">`), avvia un server HTTP locale invece di aprire `index.html` tramite `file://`:

```bash
python3 -m http.server 8000
```

Poi apri `http://localhost:8000/` nel browser.

Per eseguire gli unit test (richiede Node.js 20+):

```bash
node --test tests/physics.test.mjs
```

---

## Pubblicazione su GitHub Pages

La repository include [`.github/workflows/pages.yml`](./.github/workflows/pages.yml), che esegue `node --test tests/physics.test.mjs` e pubblica il sito statico a ogni push su `main`.

1. Apri la repository su GitHub e vai in **Settings → Pages**.
2. Alla voce **Build and deployment → Source**, seleziona **GitHub Actions**.
3. Avvia il workflow (a ogni push su `main` oppure manualmente da **Actions → Run workflow**).

> **Nota sulla Visibilità della Repository**: Con un piano **GitHub Free**, GitHub Pages è attivo solo sulle repository **Pubbliche** (*Settings → General → Danger Zone → Change visibility*). Sulle repository private è richiesto un piano GitHub Pro, Team o Enterprise.

*(Alternativa: anche **Deploy from a branch** → `main` → `/ (root)` funziona subito grazie a `.nojekyll` e ai percorsi relativi `./`.)*

---

## Disclaimer

Questo strumento fornisce calcoli termodinamici ed elettrici per collaudo al banco, studio tecnico e messa a punto in pista o fuoristrada. La modifica del segnale IAT altera la carburazione in open-loop e nei transitori: verificare sempre il rapporto aria/benzina (AFR), i correttori lambda e i margini di sicurezza motore.

## Contributi e Licenza

I contributi (in particolare dati OEM verificati su moto reali) sono i benvenuti — consulta [CONTRIBUTING.md](./CONTRIBUTING.md) e [CHANGELOG.md](./CHANGELOG.md).

Rilasciato sotto [Licenza GNU Affero General Public License v3.0 (AGPLv3)](./LICENSE) (`AGPL-3.0-or-later`) — Copyright © 2026 **gmg-design**.
