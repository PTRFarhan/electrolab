import { useMemo, useState } from 'react';
import { calculateRlc } from '../engine/calculations';
import type { ReportEntryInput } from './CableSizingTool';

interface Props {
  onAddToReport: (entry: ReportEntryInput) => void;
}

export function RlcBodeTool({ onAddToReport }: Props) {
  const [resistanceOhm, setResistanceOhm] = useState(10);
  const [inductanceMh, setInductanceMh] = useState(10);
  const [capacitanceUf, setCapacitanceUf] = useState(10);
  const [sourceVrms, setSourceVrms] = useState(12);

  const res = useMemo(
    () =>
      calculateRlc({
        resistanceOhm,
        inductanceMh,
        capacitanceUf,
        sourceVrms,
      }),
    [resistanceOhm, inductanceMh, capacitanceUf, sourceVrms]
  );

  // Build SVG polylines for magnitude (-40 dB to 0 dB) and phase (-90 deg to +90 deg)
  const W = 540;
  const H = 200;
  const padL = 46;
  const padR = 16;
  const padT = 16;
  const padB = 28;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const magPoints = res.bodePoints
    .map((pt, i) => {
      const x = padL + (i / (res.bodePoints.length - 1)) * plotW;
      const clampedDb = Math.max(-40, Math.min(0, pt.magnitudeDb));
      const y = padT + ((0 - clampedDb) / 40) * plotH;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const phasePoints = res.bodePoints
    .map((pt, i) => {
      const x = padL + (i / (res.bodePoints.length - 1)) * plotW;
      const y = padT + ((90 - pt.phaseDeg) / 180) * plotH;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const centerX = padL + plotW / 2;

  function saveReport() {
    onAddToReport({
      module: 'Series RLC Resonance',
      title: `R=${resistanceOhm} ohm, L=${inductanceMh} mH, C=${capacitanceUf} uF`,
      rows: [
        ['Resonant Frequency (f0)', `${res.resonantFreqHz.toFixed(2)} Hz`],
        ['Quality Factor (Q)', res.qualityFactor.toFixed(3)],
        ['-3 dB Bandwidth (BW)', `${res.bandwidthHz.toFixed(2)} Hz (${res.fLowHz.toFixed(1)} - ${res.fHighHz.toFixed(1)} Hz)`],
        ['Characteristic Impedance (Z0)', `${res.characteristicImpedanceOhm.toFixed(2)} ohm`],
        ['Resonant Current (Imax)', `${res.resonantCurrentA.toFixed(3)} A`],
        ['Peak Reactive Voltage (VL = VC)', `${res.reactiveVoltagePeakV.toFixed(2)} Vrms`],
      ],
    });
  }

  return (
    <div>
      <header className="page-header">
        <div>
          <h1 className="page-title">Series RLC Resonance &amp; Bode Plotter</h1>
          <p className="page-subtitle">
            Analyze resonant frequency, Q-factor, -3 dB bandwidth, and logarithmic magnitude/phase response.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={saveReport}>
          Add to Report
        </button>
      </header>

      <div className="calc-grid">
        <section className="panel" aria-labelledby="rlc-inputs-heading">
          <h2 id="rlc-inputs-heading" className="section-heading">
            Component Values
          </h2>
          <div className="form-stack">
            <div className="field">
              <label htmlFor="rlc-r">Resistance R (ohm)</label>
              <input
                id="rlc-r"
                className="input"
                type="number"
                min={0.1}
                step={1}
                value={resistanceOhm}
                onChange={(e) => setResistanceOhm(Number(e.target.value))}
              />
            </div>

            <div className="field">
              <label htmlFor="rlc-l">Inductance L (mH)</label>
              <input
                id="rlc-l"
                className="input"
                type="number"
                min={0.01}
                step={0.5}
                value={inductanceMh}
                onChange={(e) => setInductanceMh(Number(e.target.value))}
              />
            </div>

            <div className="field">
              <label htmlFor="rlc-c">Capacitance C (uF)</label>
              <input
                id="rlc-c"
                className="input"
                type="number"
                min={0.001}
                step={0.5}
                value={capacitanceUf}
                onChange={(e) => setCapacitanceUf(Number(e.target.value))}
              />
            </div>

            <div className="field">
              <label htmlFor="rlc-v">Source Voltage (Vrms)</label>
              <input
                id="rlc-v"
                className="input"
                type="number"
                min={0.1}
                step={1}
                value={sourceVrms}
                onChange={(e) => setSourceVrms(Number(e.target.value))}
              />
            </div>
          </div>

          {res.qualityFactor > 1 && (
            <div className="status-banner is-warn" style={{ marginTop: 14, marginBottom: 0 }}>
              Voltage magnification active (Q = {res.qualityFactor.toFixed(2)}): peak capacitor/inductor
              voltage reaches {res.reactiveVoltagePeakV.toFixed(1)} Vrms at resonance.
            </div>
          )}
        </section>

        <section className="panel" aria-labelledby="rlc-results-heading">
          <h2 id="rlc-results-heading" className="section-heading">
            Frequency Response &amp; Metrics
          </h2>

          <div className="readout-grid">
            <div className="readout">
              <div className="readout-label">Resonant Freq (f0)</div>
              <div className="readout-value">{res.resonantFreqHz.toFixed(2)} Hz</div>
            </div>
            <div className="readout">
              <div className="readout-label">Quality Factor (Q)</div>
              <div className="readout-value">{res.qualityFactor.toFixed(2)}</div>
            </div>
            <div className="readout">
              <div className="readout-label">Bandwidth (-3 dB)</div>
              <div className="readout-value">{res.bandwidthHz.toFixed(2)} Hz</div>
            </div>
            <div className="readout">
              <div className="readout-label">Resonant Current</div>
              <div className="readout-value">{res.resonantCurrentA.toFixed(2)} A</div>
            </div>
          </div>

          <div className="chart-box" style={{ marginBottom: 14 }}>
            <div className="readout-label" style={{ marginBottom: 4 }}>
              Bode Magnitude |H(jw)| across R (dB) from {(res.resonantFreqHz * 0.1).toFixed(1)} Hz to{' '}
              {(res.resonantFreqHz * 10).toFixed(1)} Hz
            </div>
            <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} role="img" aria-label="Bode magnitude plot">
              {[0, -10, -20, -30, -40].map((db) => {
                const y = padT + ((0 - db) / 40) * plotH;
                return (
                  <g key={db}>
                    <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="var(--border)" strokeWidth="1" />
                    <text x={padL - 8} y={y + 4} textAnchor="end" fill="var(--ink-secondary)" fontSize="11">
                      {db}
                    </text>
                  </g>
                );
              })}
              <line x1={centerX} y1={padT} x2={centerX} y2={H - padB} stroke="var(--warn)" strokeDasharray="4 4" />
              <polyline fill="none" stroke="var(--accent)" strokeWidth="2.4" points={magPoints} />
              <text x={centerX} y={H - 8} textAnchor="middle" fill="var(--ink-secondary)" fontSize="11">
                f0 = {res.resonantFreqHz.toFixed(1)} Hz
              </text>
            </svg>
          </div>

          <div className="chart-box">
            <div className="readout-label" style={{ marginBottom: 4 }}>
              Bode Phase Angle (deg) from -90 to +90
            </div>
            <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} role="img" aria-label="Bode phase plot">
              {[90, 45, 0, -45, -90].map((deg) => {
                const y = padT + ((90 - deg) / 180) * plotH;
                return (
                  <g key={deg}>
                    <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="var(--border)" strokeWidth="1" />
                    <text x={padL - 8} y={y + 4} textAnchor="end" fill="var(--ink-secondary)" fontSize="11">
                      {deg}
                    </text>
                  </g>
                );
              })}
              <line x1={centerX} y1={padT} x2={centerX} y2={H - padB} stroke="var(--warn)" strokeDasharray="4 4" />
              <polyline fill="none" stroke="var(--pass)" strokeWidth="2.4" points={phasePoints} />
              <text x={centerX} y={H - 8} textAnchor="middle" fill="var(--ink-secondary)" fontSize="11">
                0 deg at resonance
              </text>
            </svg>
          </div>
        </section>
      </div>
    </div>
  );
}
