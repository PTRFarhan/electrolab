# ElectroLab

Interactive Electrical Engineering Calculator & Circuit Analysis Workbench.

## Modules

- **Cable Sizing & Voltage Drop (IEC 60364 / PUIL)**: 1-phase and 3-phase conductor sizing, copper/aluminum resistivity at 70 C, derating factor, standard MCB breaker selection, voltage drop compliance, and `I^2R` cable losses.
- **3-Phase Power Factor Correction (PFC)**: Capacitor bank `kVAR` sizing, Delta/Star per-phase capacitance (`uF`), line current reduction, and scaled SVG Power Triangle visualization.
- **Series RLC Resonance & Bode Plotter**: Resonant frequency `f0`, Quality factor `Q`, `-3 dB` bandwidth, overvoltage magnification alert, and logarithmic SVG Bode Magnitude & Phase plots.
- **RC Filter & Loaded Voltage Divider**: First-order Low-Pass/High-Pass cutoff and phase analysis plus loaded resistor divider error & wattage calculations.
- **Calculation Report Sheet**: Save any calculation to a local sheet, print/save PDF, or export a clean Markdown table report.

## Run Locally

```powershell
npm.cmd install
npm.cmd run dev
```

## Verify

```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
```
