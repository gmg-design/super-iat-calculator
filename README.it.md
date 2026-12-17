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
  <a href="./LICENSE"><img src="https://img.shields.io/badge/Licenza-MIT-22c55e?style=flat-square" alt="Licenza MIT"></a>
  <img src="https://img.shields.io/badge/Dipendenze-Zero-0ea5e9?style=flat-square" alt="Zero Dipendenze">
  <img src="https://img.shields.io/badge/Moduli-ESM%20Nativi-f59e0b?style=flat-square" alt="ES Modules Nativi">
</p>

Calcolatore web universale a zero dipendenze per la modifica del sensore **temperatura aria aspirata (IAT)** su moto a iniezione elettronica tramite termistori **NTC commerciali**. Progettato per il dimensionamento al banco, la verifica al multimetro e la pubblicazione su GitHub Pages.

URL pubblico (una volta attivato GitHub Pages): **`https://gmg-design.github.io/super-iat-calculator/`**

---

## Funzionalità (v2.0)

- **Preset OEM & Calcolo $R_{25}$ da Multimetro**: Preset pronti per le principali ECU moto (`BMW`, `Ducati/KTM/Guzzi/Aprilia`, `Honda/Yamaha/Kawasaki`, `Suzuki/Triumph`, `10 kΩ Custom`), più calcolatore inverso per ricavare la $R_{25}$ nominale da una lettura a temperatura ambiente col tester.
- **Calcolo Target Prestazionale**: Determina $R_{25}$ target, shift termico ($\Delta T$), AFR stimato nei transitori, costante Beta ideale ($B_{\text{ideale}}$) per curva piatta e resistenza necessaria per modulo esterno in serie.
- **Solver a 6 Topologie Commerciali**: Analizza i cataloghi **NTC Commerciali**, **E12 Completa** ed **E24 Estesa** trovando le migliori soluzioni per:
  1. Sostituzione Interna — 2 NTC in Parallelo (Top Precisione)
  2. Sostituzione Interna — 2 NTC in Parallelo (Alternativa)
  3. Sostituzione Interna — 2 NTC in Serie
  4. Sostituzione Interna — 1 NTC Singola
  5. Modulo Esterno in Serie alla IAT OEM — 2 NTC in Parallelo
  6. Modulo Esterno in Serie alla IAT OEM — 1 NTC Singola
- **Grafico SVG Curva Termica (`0°C – 40°C`)**: Switch tra **Arricchimento (%)** reale vs target e **Resistenza (kΩ)** modificata vs OEM, con tooltip sui punti e indicatore di stabilità termica (`Min`, `Max`, escursione).
- **Tabella Collaudo Multimetro Dinamica (`0°C – 40°C`)**: Selezionando qualsiasi riga nella Sezione 3 si aggiornano grafico e tabella di collaudo con colonne dinamiche, formattazione uniforme `0.01 kΩ`, fisica esatta dual-Beta per moduli in serie, selettore Beta personalizzabile (incluso $B_{\text{ideale}}$ automatico), **esportazione CSV** per Excel e **stampa scheda A4**.
- **Bilingue EN / IT & Utility da Officina**: Inglese principale con selettore istantaneo **EN / IT**, link condivisibile del setup (`?lang=...&r=...&b=...&g=...`) e toggle opzionale **Tema Scuro / Chiaro**.

---

## Preset Sensori OEM Supportati

| Costruttore / Famiglia | $R_{25}$ Nominale | Beta ($B_{25/85}$) | Note |
| :--- | :---: | :---: | :--- |
| **BMW Motorrad** (`F800GS`, `R1200`, `K1200/1300`) | `5.0 kΩ` | `3960 K` | Sensore airbox standard BMW |
| **Ducati / KTM / Moto Guzzi / Aprilia** (`Marelli/Bosch`) | `2.2 kΩ` | `3900 K` | Piattaforme EFI europee comuni |
| **Honda / Yamaha / Kawasaki** (`Denso/Keihin`) | `2.5 kΩ` | `3950 K` | Sensore airbox standard moto giapponesi |
| **Suzuki / Triumph** | `3.3 kΩ` | `3950 K` | IAT standard da 3.3 kΩ |
| **Sensori Industriali / Custom** | `10.0 kΩ` | `3950 K` | Sonde generiche / industriali |
| **Personalizzato** | Manuale / Derivato | Manuale | Selezionato in automatico modificando i valori |

---

## Modello Termodinamico ed Elettrico

1. **Equazione NTC Beta a 2 Parametri**:
   $$R(T) = R_{25} \cdot \exp\left(B\left(\frac{1}{T} - \frac{1}{T_{\text{ref}}}\right)\right), \qquad T_{\text{ref}} = 298.15\text{ K } (25\,^\circ\text{C})$$

2. **Scala Densità Aria (Legge dei Gas Ideali)**:
   $$k_{\text{fuel}} = 1 + \frac{\text{Gain}\%}{100} = \frac{T_{\text{reale}}}{T_{\text{sim}}}, \qquad T_{\text{sim}} = \frac{T_{\text{ref}}}{k_{\text{fuel}}}$$

3. **Beta Ideale per Curva di Arricchimento Piatta**:
   $$B_{\text{ideale}} = B_{\text{oem}} \cdot k_{\text{fuel}}$$
   Quando il modulo sostitutivo eguaglia $R_{\text{target}}$ a $25\,^\circ\text{C}$ e ha $B = B_{\text{ideale}}$, la percentuale di arricchimento rimane costante lungo tutto l'intervallo `0°C – 40°C`.

4. **Fisica Reale del Modulo Esterno in Serie**:
   Mantenendo la IAT originale in serie a una rete NTC esterna, la resistenza totale vista dalla ECU somma due curve termiche distinte:
   $$R_{\text{tot}}(T) = R_{\text{oem}}(T, B_{\text{oem}}) + R_{\text{mod}}(T, B_{\text{test}})$$

---

## Struttura della Repository

```text
.
├── index.html                    # Entry point GitHub Pages (HTML5 semantico)
├── .nojekyll                      # Disabilita Jekyll su GitHub Pages
├── .gitignore                    # Esclusioni standard OS / IDE / Node
├── LICENSE                       # Licenza MIT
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

Rilasciato sotto [Licenza MIT](./LICENSE) — Copyright © 2026 **gmg-design**.
