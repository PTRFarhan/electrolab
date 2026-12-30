import { useMemo, useState } from 'react';
import { calculateRcFilter, calculateVoltageDivider } from '../engine/calculations';
import type { ReportEntryInput } from './CableSizingTool';

interface Props {
  onAddToReport: (entry: ReportEntryInput) => void;
}

export function FilterDividerTool({ onAddToReport }: Props) {
  const [rcR, setRcR] = useState(1000);
  const [rcC, setRcC] = useState(0.1);
  const [rcFreq, setRcFreq] = useState(1000);
  const [rcMode, setRcMode] = useState<'lowpass' | 'highpass'>('lowpass');

  const [vin, setVin] = useState(12);
  const [r1, setR1] = useState(10000);
  const [r2, setR2] = useState(10000);
  const [rLoad, setRLoad] = useState(100000);

  const rc = useMemo(
    () =>
      calculateRcFilter({
        resistanceOhm: rcR,
        capacitanceUf: rcC,
        testFreqHz: rcFreq,
        mode: rcMode,
      }),
    [rcR, rcC, rcFreq, rcMode]
  );

  const div = useMemo(
    () =>
      calculateVoltageDivider({
        vinV: vin,
        r1Ohm: r1,
        r2Ohm: r2,
        rLoadOhm: rLoad > 0 ? rLoad : null,
      }),
    [vin, r1, r2, rLoad]
  );

  return (
    <div>
      <header className="page-header">
        <div>
          <h1 className="page-title">RC Filter &amp; Loaded Voltage Divider</h1>
          <p className="page-subtitle">
            First-order passive RC filter sizing and resistor divider loading/wattage verification.
          </p>
        </div>
      </header>

      <div className="calc-grid" style={{ marginBottom: 22 }}>
        <section className="panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h2 className="section-heading" style={{ margin: 0 }}>
              1st-Order Passive RC Filter
            </h2>
            <button
              type="button"
              className="btn"
              onClick={() =>
                onAddToReport({
                  module: 'RC Filter',
                  title: `${rcMode === 'lowpass' ? 'Low-Pass' : 'High-Pass'} R=${rcR} ohm, C=${rcC} uF`,
                  rows: [
                    ['Cutoff Frequency (fc)', `${rc.cutoffHz.toFixed(2)} Hz`],
                    ['Time Constant (tau)', `${rc.timeConstantMs.toFixed(3)} ms`],
                    [`Gain at ${rcFreq} Hz`, `${rc.gainDb.toFixed(2)} dB (${(rc.gainLinear * 100).toFixed(1)}%)`],
                    [`Phase at ${rcFreq} Hz`, `${rc.phaseDeg.toFixed(1)} deg`],
                  ],
                })
              }
            >
              Add to Report
            </button>
          </div>

          <div className="form-stack" style={{ marginBottom: 16 }}>
            <div className="field">
              <label htmlFor="rc-mode">Topology</label>
              <select
                id="rc-mode"
                className="select"
                value={rcMode}
                onChange={(e) => setRcMode(e.target.value as 'lowpass' | 'highpass')}
              >
                <option value="lowpass">Low-Pass</option>
                <option value="highpass">High-Pass</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="rc-r">Resistance R (ohm)</label>
              <input
                id="rc-r"
                className="input"
                type="number"
                min={1}
                value={rcR}
                onChange={(e) => setRcR(Number(e.target.value))}
              />
            </div>
            <div className="field">
              <label htmlFor="rc-c">Capacitance C (uF)</label>
              <input
                id="rc-c"
                className="input"
                type="number"
                min={0.0001}
                step={0.01}
                value={rcC}
                onChange={(e) => setRcC(Number(e.target.value))}
              />
            </div>
            <div className="field">
              <label htmlFor="rc-f">Test Frequency (Hz)</label>
              <input
                id="rc-f"
                className="input"
                type="number"
                min={1}
                value={rcFreq}
                onChange={(e) => setRcFreq(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="readout-grid" style={{ marginBottom: 0 }}>
            <div className="readout">
              <div className="readout-label">Cutoff (-3 dB)</div>
              <div className="readout-value">{rc.cutoffHz.toFixed(2)} Hz</div>
            </div>
            <div className="readout">
              <div className="readout-label">Time Constant (tau)</div>
              <div className="readout-value">{rc.timeConstantMs.toFixed(3)} ms</div>
            </div>
            <div className="readout">
              <div className="readout-label">Gain at {rcFreq} Hz</div>
              <div className="readout-value">{rc.gainDb.toFixed(2)} dB</div>
            </div>
            <div className="readout">
              <div className="readout-label">Phase Shift</div>
              <div className="readout-value">{rc.phaseDeg.toFixed(1)} deg</div>
            </div>
          </div>
        </section>

        <section className="panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h2 className="section-heading" style={{ margin: 0 }}>
              Loaded Voltage Divider
            </h2>
            <button
              type="button"
              className="btn"
              onClick={() =>
                onAddToReport({
                  module: 'Voltage Divider',
                  title: `Vin=${vin} V, R1=${r1} ohm, R2=${r2} ohm`,
                  rows: [
                    ['Unloaded Vout', `${div.voutUnloadedV.toFixed(3)} V`],
                    ['Loaded Vout', `${div.voutLoadedV.toFixed(3)} V (Error: ${div.loadingErrorPercent.toFixed(2)}%)`],
                    ['Supply Current', `${div.totalCurrentMa.toFixed(3)} mA`],
                    ['Resistor Power (R1 / R2)', `${div.powerR1Mw.toFixed(2)} mW / ${div.powerR2Mw.toFixed(2)} mW`],
                  ],
                })
              }
            >
              Add to Report
            </button>
          </div>

          <div className="form-stack" style={{ marginBottom: 16 }}>
            <div className="field">
              <label htmlFor="div-vin">Input Voltage Vin (V)</label>
              <input
                id="div-vin"
                className="input"
                type="number"
                min={0.1}
                step={0.5}
                value={vin}
                onChange={(e) => setVin(Number(e.target.value))}
              />
            </div>
            <div className="field">
              <label htmlFor="div-r1">Top Resistor R1 (ohm)</label>
              <input
                id="div-r1"
                className="input"
                type="number"
                min={1}
                value={r1}
                onChange={(e) => setR1(Number(e.target.value))}
              />
            </div>
            <div className="field">
              <label htmlFor="div-r2">Bottom Resistor R2 (ohm)</label>
              <input
                id="div-r2"
                className="input"
                type="number"
                min={1}
                value={r2}
                onChange={(e) => setR2(Number(e.target.value))}
              />
            </div>
            <div className="field">
              <label htmlFor="div-rl">Load Resistance R_load (ohm, 0=none)</label>
              <input
                id="div-rl"
                className="input"
                type="number"
                min={0}
                value={rLoad}
                onChange={(e) => setRLoad(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="readout-grid" style={{ marginBottom: 0 }}>
            <div className="readout">
              <div className="readout-label">Vout (Loaded)</div>
              <div className="readout-value">{div.voutLoadedV.toFixed(3)} V</div>
            </div>
            <div className="readout">
              <div className="readout-label">Loading Error</div>
              <div className="readout-value">{div.loadingErrorPercent.toFixed(2)}%</div>
            </div>
            <div className="readout">
              <div className="readout-label">Power in R1 / R2</div>
              <div className="readout-value">
                {div.powerR1Mw.toFixed(1)} / {div.powerR2Mw.toFixed(1)} mW
              </div>
            </div>
            <div className="readout">
              <div className="readout-label">Total Current</div>
              <div className="readout-value">{div.totalCurrentMa.toFixed(2)} mA</div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
