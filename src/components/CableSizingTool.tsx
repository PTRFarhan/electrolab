import { useMemo, useState } from 'react';
import {
  calculateCableSizing,
  type ConductorMaterial,
  type PhaseSystem,
} from '../engine/calculations';

export interface ReportEntryInput {
  module: string;
  title: string;
  rows: [string, string][];
}

interface Props {
  onAddToReport: (entry: ReportEntryInput) => void;
}

export function CableSizingTool({ onAddToReport }: Props) {
  const [system, setSystem] = useState<PhaseSystem>('3ph');
  const [voltageV, setVoltageV] = useState(400);
  const [powerKw, setPowerKw] = useState(15);
  const [powerFactor, setPowerFactor] = useState(0.85);
  const [lengthM, setLengthM] = useState(40);
  const [material, setMaterial] = useState<ConductorMaterial>('copper');
  const [maxDropPercent, setMaxDropPercent] = useState(3);
  const [deratingFactor, setDeratingFactor] = useState(1.0);

  const result = useMemo(
    () =>
      calculateCableSizing({
        system,
        voltageV,
        powerKw,
        powerFactor,
        lengthM,
        material,
        maxDropPercent,
        deratingFactor,
      }),
    [system, voltageV, powerKw, powerFactor, lengthM, material, maxDropPercent, deratingFactor]
  );

  function saveReport() {
    onAddToReport({
      module: 'IEC Cable Sizing',
      title: `${system === '3ph' ? '3-Phase' : '1-Phase'} ${powerKw} kW / ${lengthM} m (${material})`,
      rows: [
        ['Supply System', `${system === '3ph' ? '3-Phase' : '1-Phase'}, ${voltageV} V`],
        ['Load Power & PF', `${powerKw} kW at cos phi = ${powerFactor}`],
        ['Design Current (Ib)', `${result.designCurrentA.toFixed(2)} A`],
        ['Recommended Breaker (In)', `${result.recommendedBreakerA} A`],
        [
          'Recommended Cable Size',
          result.recommendedSizeMm2 ? `${result.recommendedSizeMm2} mm2 (${material})` : 'Parallel run required',
        ],
        ['Derated Ampacity (Iz)', `${result.deratedAmpacityA.toFixed(1)} A`],
        ['Voltage Drop', `${result.voltageDropV.toFixed(2)} V (${result.voltageDropPercent.toFixed(2)}%)`],
        ['Conductor Power Loss', `${result.powerLossW.toFixed(1)} W`],
      ],
    });
  }

  return (
    <div>
      <header className="page-header">
        <div>
          <h1 className="page-title">Cable Sizing &amp; Voltage Drop</h1>
          <p className="page-subtitle">
            IEC 60364 / PUIL Method C conductor sizing for thermal ampacity and voltage drop compliance.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={saveReport}>
          Add to Report
        </button>
      </header>

      <div className="calc-grid">
        <section className="panel" aria-labelledby="cable-inputs-heading">
          <h2 id="cable-inputs-heading" className="section-heading">
            Circuit Parameters
          </h2>
          <div className="form-stack">
            <div className="field">
              <label htmlFor="cable-system">Phase System</label>
              <select
                id="cable-system"
                className="select"
                value={system}
                onChange={(e) => {
                  const next = e.target.value as PhaseSystem;
                  setSystem(next);
                  setVoltageV(next === '3ph' ? 400 : 230);
                }}
              >
                <option value="3ph">3-Phase (Line-to-Line)</option>
                <option value="1ph">1-Phase (Line-to-Neutral)</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="cable-voltage">Voltage (V)</label>
              <input
                id="cable-voltage"
                className="input"
                type="number"
                min={12}
                step={1}
                value={voltageV}
                onChange={(e) => setVoltageV(Number(e.target.value))}
              />
            </div>

            <div className="field">
              <label htmlFor="cable-power">Load Power (kW)</label>
              <input
                id="cable-power"
                className="input"
                type="number"
                min={0.1}
                step={0.5}
                value={powerKw}
                onChange={(e) => setPowerKw(Number(e.target.value))}
              />
            </div>

            <div className="field">
              <label htmlFor="cable-pf">Power Factor (cos phi)</label>
              <input
                id="cable-pf"
                className="input"
                type="number"
                min={0.1}
                max={1}
                step={0.01}
                value={powerFactor}
                onChange={(e) => setPowerFactor(Number(e.target.value))}
              />
            </div>

            <div className="field">
              <label htmlFor="cable-length">One-Way Length (m)</label>
              <input
                id="cable-length"
                className="input"
                type="number"
                min={1}
                step={1}
                value={lengthM}
                onChange={(e) => setLengthM(Number(e.target.value))}
              />
            </div>

            <div className="field">
              <label htmlFor="cable-material">Conductor Material</label>
              <select
                id="cable-material"
                className="select"
                value={material}
                onChange={(e) => setMaterial(e.target.value as ConductorMaterial)}
              >
                <option value="copper">Copper (Cu)</option>
                <option value="aluminum">Aluminum (Al)</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="cable-drop">Max Voltage Drop (%)</label>
              <input
                id="cable-drop"
                className="input"
                type="number"
                min={0.5}
                max={10}
                step={0.5}
                value={maxDropPercent}
                onChange={(e) => setMaxDropPercent(Number(e.target.value))}
              />
            </div>

            <div className="field">
              <label htmlFor="cable-derating">Derating Factor (Ca x Cg)</label>
              <input
                id="cable-derating"
                className="input"
                type="number"
                min={0.4}
                max={1.1}
                step={0.05}
                value={deratingFactor}
                onChange={(e) => setDeratingFactor(Number(e.target.value))}
              />
            </div>
          </div>
        </section>

        <section className="panel" aria-labelledby="cable-results-heading">
          <h2 id="cable-results-heading" className="section-heading">
            Sizing Results
          </h2>

          <div className={`status-banner ${result.compliant ? 'is-pass' : 'is-fail'}`}>
            {result.compliant ? 'COMPLIANT: ' : 'NON-COMPLIANT: '}
            {result.reason}
          </div>

          <div className="readout-grid">
            <div className="readout">
              <div className="readout-label">Recommended Cross-Section</div>
              <div className="readout-value">
                {result.recommendedSizeMm2 ? `${result.recommendedSizeMm2} mm2` : 'Parallel'}
              </div>
            </div>
            <div className="readout">
              <div className="readout-label">Design Current (Ib)</div>
              <div className="readout-value">{result.designCurrentA.toFixed(2)} A</div>
            </div>
            <div className="readout">
              <div className="readout-label">Standard MCB (In)</div>
              <div className="readout-value">{result.recommendedBreakerA} A</div>
            </div>
            <div className="readout">
              <div className="readout-label">Derated Ampacity (Iz)</div>
              <div className="readout-value">{result.deratedAmpacityA.toFixed(1)} A</div>
            </div>
            <div className="readout">
              <div className="readout-label">Voltage Drop</div>
              <div className="readout-value">
                {result.voltageDropPercent.toFixed(2)}% ({result.voltageDropV.toFixed(2)} V)
              </div>
            </div>
            <div className="readout">
              <div className="readout-label">I2R Cable Loss</div>
              <div className="readout-value">{result.powerLossW.toFixed(1)} W</div>
            </div>
          </div>

          <p className="page-subtitle">
            Resistivity scaled to 70 C operating temperature (Cu: 0.0210 ohm*mm2/m, Al: 0.0340 ohm*mm2/m).
            Verify short-circuit withstand (k2S2 &gt;= I2t) for main feeders.
          </p>
        </section>
      </div>
    </div>
  );
}
