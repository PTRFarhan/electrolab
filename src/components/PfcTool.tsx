import { useMemo, useState } from 'react';
import { calculatePfc } from '../engine/calculations';
import type { ReportEntryInput } from './CableSizingTool';

interface Props {
  onAddToReport: (entry: ReportEntryInput) => void;
}

export function PfcTool({ onAddToReport }: Props) {
  const [voltageLineV, setVoltageLineV] = useState(400);
  const [realPowerKw, setRealPowerKw] = useState(100);
  const [currentPf, setCurrentPf] = useState(0.75);
  const [targetPf, setTargetPf] = useState(0.95);
  const [frequencyHz, setFrequencyHz] = useState(50);

  const res = useMemo(
    () =>
      calculatePfc({
        voltageLineV,
        realPowerKw,
        currentPf,
        targetPf,
        frequencyHz,
      }),
    [voltageLineV, realPowerKw, currentPf, targetPf, frequencyHz]
  );

  // Scale power triangle into 420x210 SVG coordinate frame
  const maxDim = Math.max(realPowerKw, res.initialReactiveKvar, 1);
  const originX = 42;
  const originY = 185;
  const pLen = Math.min(320, (realPowerKw / maxDim) * 240 + 70);
  const q1Len = Math.min(155, (res.initialReactiveKvar / maxDim) * 145);
  const q2Len = Math.min(155, (res.targetReactiveKvar / maxDim) * 145);

  function saveReport() {
    onAddToReport({
      module: '3-Phase Power Factor Correction',
      title: `${realPowerKw} kW (${currentPf} -> ${targetPf} PF) at ${voltageLineV} V`,
      rows: [
        ['Initial Apparent / Reactive', `${res.initialApparentKva.toFixed(2)} kVA / ${res.initialReactiveKvar.toFixed(2)} kVAR`],
        ['Target Apparent / Reactive', `${res.targetApparentKva.toFixed(2)} kVA / ${res.targetReactiveKvar.toFixed(2)} kVAR`],
        ['Required Capacitor Bank (Qc)', `${res.requiredKvar.toFixed(2)} kVAR`],
        ['Line Current Reduction', `${res.initialCurrentA.toFixed(1)} A -> ${res.targetCurrentA.toFixed(1)} A (-${res.currentReductionPercent.toFixed(1)}%)`],
        ['Delta Capacitance / Phase', `${res.capacitanceDeltaUf.toFixed(1)} uF`],
        ['Star Capacitance / Phase', `${res.capacitanceStarUf.toFixed(1)} uF`],
      ],
    });
  }

  return (
    <div>
      <header className="page-header">
        <div>
          <h1 className="page-title">3-Phase Power Factor Correction</h1>
          <p className="page-subtitle">
            Calculate capacitor bank kVAR rating, per-phase Delta/Star capacitance, and line current savings.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={saveReport}>
          Add to Report
        </button>
      </header>

      <div className="calc-grid">
        <section className="panel" aria-labelledby="pfc-inputs-heading">
          <h2 id="pfc-inputs-heading" className="section-heading">
            Load Parameters
          </h2>
          <div className="form-stack">
            <div className="field">
              <label htmlFor="pfc-voltage">Line Voltage V_L (V)</label>
              <input
                id="pfc-voltage"
                className="input"
                type="number"
                min={100}
                value={voltageLineV}
                onChange={(e) => setVoltageLineV(Number(e.target.value))}
              />
            </div>

            <div className="field">
              <label htmlFor="pfc-freq">Frequency (Hz)</label>
              <select
                id="pfc-freq"
                className="select"
                value={frequencyHz}
                onChange={(e) => setFrequencyHz(Number(e.target.value))}
              >
                <option value={50}>50 Hz</option>
                <option value={60}>60 Hz</option>
              </select>
            </div>

            <div className="field full">
              <label htmlFor="pfc-power">Active Load Power P (kW)</label>
              <input
                id="pfc-power"
                className="input"
                type="number"
                min={1}
                step={5}
                value={realPowerKw}
                onChange={(e) => setRealPowerKw(Number(e.target.value))}
              />
            </div>

            <div className="field">
              <label htmlFor="pfc-pf1">Current PF (cos phi1)</label>
              <input
                id="pfc-pf1"
                className="input"
                type="number"
                min={0.2}
                max={0.99}
                step={0.01}
                value={currentPf}
                onChange={(e) => setCurrentPf(Number(e.target.value))}
              />
            </div>

            <div className="field">
              <label htmlFor="pfc-pf2">Target PF (cos phi2)</label>
              <input
                id="pfc-pf2"
                className="input"
                type="number"
                min={0.2}
                max={0.99}
                step={0.01}
                value={targetPf}
                onChange={(e) => setTargetPf(Number(e.target.value))}
              />
            </div>
          </div>
        </section>

        <section className="panel" aria-labelledby="pfc-results-heading">
          <h2 id="pfc-results-heading" className="section-heading">
            Capacitor Bank &amp; Power Triangle
          </h2>

          <div className="readout-grid">
            <div className="readout">
              <div className="readout-label">Required Bank (Qc)</div>
              <div className="readout-value">{res.requiredKvar.toFixed(2)} kVAR</div>
            </div>
            <div className="readout">
              <div className="readout-label">Line Current Drop</div>
              <div className="readout-value">-{res.currentReductionPercent.toFixed(1)}%</div>
            </div>
            <div className="readout">
              <div className="readout-label">Current (Before / After)</div>
              <div className="readout-value">
                {res.initialCurrentA.toFixed(1)} / {res.targetCurrentA.toFixed(1)} A
              </div>
            </div>
            <div className="readout">
              <div className="readout-label">Delta Cap / Phase</div>
              <div className="readout-value">{res.capacitanceDeltaUf.toFixed(1)} uF</div>
            </div>
            <div className="readout">
              <div className="readout-label">Star Cap / Phase</div>
              <div className="readout-value">{res.capacitanceStarUf.toFixed(1)} uF</div>
            </div>
            <div className="readout">
              <div className="readout-label">Apparent Power (S1 / S2)</div>
              <div className="readout-value">
                {res.initialApparentKva.toFixed(1)} / {res.targetApparentKva.toFixed(1)} kVA
              </div>
            </div>
          </div>

          <div className="chart-box">
            <div className="readout-label" style={{ marginBottom: 6 }}>
              Power Triangle Comparison (Before vs. Corrected Reactive Power)
            </div>
            <svg
              viewBox="0 0 440 215"
              width="100%"
              height="215"
              role="img"
              aria-label="Power triangle comparing initial apparent power S1 and corrected apparent power S2"
            >
              {/* Active Power P baseline */}
              <line x1={originX} y1={originY} x2={originX + pLen} y2={originY} stroke="currentColor" strokeWidth="2" />
              {/* Initial Q1 & S1 */}
              <line
                x1={originX + pLen}
                y1={originY}
                x2={originX + pLen}
                y2={originY - q1Len}
                stroke="var(--warn)"
                strokeWidth="2"
                strokeDasharray="5 4"
              />
              <line
                x1={originX}
                y1={originY}
                x2={originX + pLen}
                y2={originY - q1Len}
                stroke="var(--warn)"
                strokeWidth="2"
              />
              {/* Corrected Q2 & S2 */}
              <line
                x1={originX + pLen}
                y1={originY}
                x2={originX + pLen}
                y2={originY - q2Len}
                stroke="var(--accent)"
                strokeWidth="2.5"
              />
              <line
                x1={originX}
                y1={originY}
                x2={originX + pLen}
                y2={originY - q2Len}
                stroke="var(--accent)"
                strokeWidth="2.5"
              />
              {/* Labels */}
              <text x={originX + pLen / 2} y={originY + 18} textAnchor="middle" fill="currentColor" fontSize="12">
                P = {realPowerKw} kW
              </text>
              <text x={originX + pLen + 8} y={originY - q1Len + 10} fill="var(--warn)" fontSize="11">
                Q1 = {res.initialReactiveKvar.toFixed(1)} kVAR
              </text>
              <text x={originX + pLen + 8} y={originY - q2Len / 2 + 4} fill="var(--accent)" fontSize="11">
                Q2 = {res.targetReactiveKvar.toFixed(1)} kVAR
              </text>
              <text x={originX + pLen * 0.45} y={originY - q1Len * 0.6 - 6} fill="var(--warn)" fontSize="11">
                S1 = {res.initialApparentKva.toFixed(1)} kVA
              </text>
              <text x={originX + pLen * 0.55} y={originY - q2Len * 0.45 + 14} fill="var(--accent)" fontSize="11">
                S2 = {res.targetApparentKva.toFixed(1)} kVA
              </text>
            </svg>
          </div>
        </section>
      </div>
    </div>
  );
}
