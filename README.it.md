<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/gmg-logo-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="./assets/gmg-logo.svg">
    <img alt="GMG Design" src="./assets/gmg-logo.svg" width="140">
  </picture>
</p>

<h1 align="center">Super IAT Calculator &amp; NTC Matcher</h1>

<p align="center">
  <strong>Modifica del sensore IAT per moto a iniezione elettronica — direttamente dal browser.</strong><br>
  Scegli la tua moto, imposta l'arricchimento desiderato e ottieni subito i componenti NTC pronti da acquistare con verifica al multimetro.
</p>

<p align="center">
  <a href="https://gabrielemur.github.io/super-iat-calculator/"><img src="https://img.shields.io/badge/🚀_Apri_Web_App-gabrielemur.github.io-38bdf8?style=for-the-badge" alt="Apri Super IAT Calculator su GitHub Pages"></a>
</p>

<p align="center">
  <a href="./LICENSE"><img src="https://img.shields.io/badge/Licenza-AGPLv3-22c55e?style=flat-square" alt="Licenza GNU AGPLv3"></a>
  <img src="https://img.shields.io/badge/EN%20%7C%20IT-Auto--Detect-0ea5e9?style=flat-square" alt="Bilingue EN e IT">
  <img src="https://img.shields.io/badge/Privacy-Statistiche_Senza_Cookie-14b8a6?style=flat-square" alt="Statistiche senza cookie">
  <img src="https://img.shields.io/badge/Funziona_su-Mobile_%26_Desktop-f59e0b?style=flat-square" alt="Mobile e Desktop">
</p>

<p align="center">
  🇬🇧 <a href="./README.md">English</a> &nbsp;|&nbsp; 🇮🇹 <strong>Italiano</strong>
</p>

---

## Web App Live

**Aprila subito — nessuna installazione, nessuna registrazione, zero pubblicità:**
👉 **https://gabrielemur.github.io/super-iat-calculator/**

*Si apre automaticamente in italiano per chi ha il browser in italiano, in inglese per tutte le altre lingue. Pensata per funzionare comodamente anche dallo smartphone direttamente in officina.*

---

## Come Funziona (3 Semplici Passi)

| Passo | Cosa fai | Cosa ottieni |
| :---: | :--- | :--- |
| **1** | **Seleziona la tua moto / sensore IAT** | Resistenza e curva Beta OEM immediate — tocca il pulsante **OEM** su ogni card per verificare i codici ricambio |
| **2** | **Scegli l'obiettivo di arricchimento** | Seleziona **Base (+5.0%)**, **Medio (+6.5%)**, **Bilanciato (+7.2%)** o **Power (+8.5%)** in base a scarico e filtro |
| **3** | **Ottieni la configurazione NTC pronta** | Soluzione standard **E6** più semplice (singola o parallelo bilanciato), **Beta** consigliato, controllo multimetro a **20°C / 25°C** e lista spesa copiabile |

> Non conosci il sensore della tua moto? Tocca **"Non lo so / Misura col multimetro"** per calibrare qualsiasi NTC sconosciuto con due letture: temperatura ambiente e acqua con ghiaccio a `0°C`.

---

## Perché è Utile in Officina

- 🧭 **Wizard Guidato all'apertura** — Consiglia subito la soluzione **E6** più facile da reperire (`1x singola` entro `±2.0%` oppure `2x in parallelo` bilanciate), senza confusione.
- 🔬 **Modalità Avanzata completa** — Confronta 4 topologie interne sui cataloghi **E6**, **Commerciale**, **E12** ed **E24**, simula NTC che hai già in casa e regola il target a passi di `0.1%`.
- 🧊 **Calibrazione a 2 punti guidata** — Misura il sensore a temperatura ambiente e in un bicchiere di acqua e ghiaccio (`0°C`) per ricavare `R25` e `Beta` reali, con istruzioni integrate.
- 📈 **Curva termica interattiva `0°C – 40°C`** — Tocca o trascina sul grafico per leggere arricchimento (%), resistenza (`kΩ`), temperatura letta dalla ECU e banda di tolleranza `±1% / ±5%`.
- 🧰 **Pronto per il banco prova** — Copia la lista spesa, condividi il setup via link, esporta il **CSV** pronto per Excel (`;` in IT, `,` in EN) o stampa la **scheda collaudo A4** su una pagina.
- 🔒 **Rispettoso della privacy** — Tutti i calcoli girano localmente nel browser. Nessun cookie di tracciamento, nessuna pubblicità, nessun font esterno. Solo salvataggio tecnico locale opzionale (lingua/tema) e conteggio visite anonimo senza cookie tramite **GoatCounter**.

---

## Moto Supportate e Codici OEM

| Gruppo | Moto / Sensore | $R_{25}$ Nominale | Beta ($B$) | Codici OEM / Riferimento | Note |
| :--- | :--- | :---: | :---: | :--- | :--- |
| Europee | **BMW Motorrad** (`F800GS`, `R1200`, `K1200/1300`) | `5.0 kΩ` | `3960 K` | `13621739510`, `13629899008` | Sensore airbox standard BMW |
| Europee | **Ducati / KTM / Moto Guzzi / Aprilia** (`Marelli/Bosch`) | `2.2 kΩ` | `3900 K` | Ducati `55240121A`, Aprilia `AP8124852`, Guzzi `GU30729330`, Marelli `219244250500`, KTM `61041080000` / `60041080000` | Piattaforme EFI europee comuni |
| Europee | **Magneti Marelli `ATS04 / ATS05`** | `3.0 kΩ` | `4040 K` | Marelli `ATS05` (`08-03ATS05`), `ATS04` (`215810020901`), Ducati `55240121A`, Guzzi `GU30729330` | Derivato da `20°C ≈ 3.78 kΩ`, `25°C = 3.0 kΩ` |
| Europee | **Bosch `0 280 130 039`** (`NTC M12-L`) | `2.04 kΩ` | `3450 K` | Bosch `0 280 130 039`, VW/Audi `046905379`, BMW `13621711371`, Porsche `92860614300`, Fiat `46433052`, Opel `90541577`, Honda `37880-P5T-G00` | Fit `0°C–40°C` su tabella Bosch Motorsport |
| Europee | **Bosch `0 280 130 085`** (`Open-Element`) | `1.98 kΩ` | `3370 K` | Bosch `0 280 130 085`, VW/Audi `058905379`, Porsche `99360611400`, Fiat `7076354`, Delphi `TS10491`, Hella `009109181` | Sensore airbox a risposta rapida |
| Giapponesi | **Honda / Yamaha / Kawasaki** (`Denso/Keihin`) | `2.5 kΩ` | `3950 K` | Honda `37880-KWW-C01` / `37880-MBG-013` / `37880-P05-A00`, Yamaha `5YU-85886-00` / `8FP-85886-00`, Kawasaki `21176-0048` | Sensore airbox standard moto giapponesi |
| Giapponesi | **Suzuki / Triumph** | `3.3 kΩ` | `3950 K` | Suzuki `13650-41F10`, Triumph `T1290088` / `T1292004` / `T1290627` / `T2200628` | IAT standard da `3.3 kΩ` |
| Giapponesi | **Denso / Keihin Standard `2.0 kΩ`** | `2.0 kΩ` | `3950 K` | Aprilia `AP8124936`, Keihin EFI `2.0–2.4 kΩ` | Sonda EFI universale `2.0 kΩ` |
| Aftermarket | **GM / Delphi `25036751`** | `2.75 kΩ` | `3975 K` | GM/Delphi `25036751` / `25037225` / `25037334`, ACDelco `213-190`, GM `12160244` (`213-243`, push-in) | ECU standalone / MegaSquirt (fit `0°C–40°C`) |
| Aftermarket | **Sensori Industriali / Custom** | `10.0 kΩ` | `3950 K` | `MF52-103 (B3950)`, Vishay `NTCLE100E3103` (rif. `B3977`) | Sonde generiche / industriali |
| Aftermarket | **NTC di Precisione `10 kΩ / B3435`** | `10.0 kΩ` | `3435 K` | Semitec `103AT-2` / `103AT-11`, `MF52-103 (B3435)` | Curva standard Semitec `103AT` / Vishay |
| Aftermarket | **Personalizzato** | Manuale / Derivato | Manuale / Derivato | — | Sbloccato per calibrazione multimetro a 2 punti |

*Nota: i codici OEM sono riferimenti equivalenti; verifica sempre connettore e curva resistiva sul manuale officina della tua moto prima dell'acquisto.*

---

<details>
<summary><strong>Per i più curiosi: Modello Termodinamico ed Elettrico</strong></summary>

1. **Equazione NTC Beta a 2 Parametri**:
   $$R(T) = R_{25} \cdot \exp\left(B\left(\frac{1}{T} - \frac{1}{T_{\text{ref}}}\right)\right), \qquad T_{\text{ref}} = 298.15\text{ K } (25\,^\circ\text{C})$$

2. **Derivazione Beta a 2 Punti**:
   $$B = \frac{\ln(R_1 / R_2)}{\frac{1}{T_1} - \frac{1}{T_2}}, \qquad R_{25} = \frac{R_1}{\exp\left(B\left(\frac{1}{T_1} - \frac{1}{T_{\text{ref}}}\right)\right)}$$

3. **Scala Densità Aria (Legge dei Gas Ideali)**:
   $$k_{\text{fuel}} = 1 + \frac{\text{Gain}\%}{100} = \frac{T_{\text{reale}}}{T_{\text{sim}}}, \qquad T_{\text{sim}} = \frac{T_{\text{ref}}}{k_{\text{fuel}}}$$

4. **Beta Ideale per Curva di Arricchimento Piatta**:
   $$B_{\text{ideale}} = B_{\text{oem}} \cdot k_{\text{fuel}}$$
   Quando il modulo sostitutivo eguaglia $R_{\text{target}}$ a $25\,^\circ\text{C}$ e ha $B = B_{\text{ideale}}$, la percentuale di arricchimento rimane costante lungo tutto l'intervallo `0°C – 40°C`.

</details>

---

## Disclaimer

Questo strumento è fornito esclusivamente a scopo informativo, didattico e di collaudo al banco, "così com'è", senza alcuna garanzia. La modifica del segnale IAT altera la carburazione in open-loop e nei transitori, può influire su emissioni e omologazione e rendere il mezzo inadeguato o non conforme alla circolazione su strada pubblica. Verificare sempre il rapporto aria/benzina (AFR) e i margini di sicurezza motore, facendo riferimento alle leggi locali e nazionali vigenti.

## Contributi e Licenza

Hai misure OEM verificate per la tua moto? I contributi sono i benvenuti — consulta [CONTRIBUTING.md](./CONTRIBUTING.md) e [CHANGELOG.md](./CHANGELOG.md).

Rilasciato sotto [Licenza GNU Affero General Public License v3.0 (AGPLv3)](./LICENSE) (`AGPL-3.0-or-later`) — Copyright © 2026 **gmg-design**.
