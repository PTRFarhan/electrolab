export type PhaseSystem = '1ph' | '3ph';
export type ConductorMaterial = 'copper' | 'aluminum';

export interface CableSizingInput {
  system: PhaseSystem;
  voltageV: number;
  powerKw: number;
  powerFactor: number;
  lengthM: number;
  material: ConductorMaterial;
  maxDropPercent: number;
  deratingFactor: number;
}

export interface CableSizingResult {
  designCurrentA: number;
  recommendedBreakerA: number;
  recommendedSizeMm2: number | null;
  deratedAmpacityA: number;
  voltageDropV: number;
  voltageDropPercent: number;
  powerLossW: number;
  compliant: boolean;
  reason: string;
}

// Standard IEC 60364 PVC/XLPE approximate base ampacity table (Method C, 30C, 3 loaded conductors)
const CABLE_TABLE: { mm2: number; cuA: number; alA: number }[] = [
  { mm2: 1.5, cuA: 17.5, alA: 13.5 },
  { mm2: 2.5, cuA: 24, alA: 18.5 },
  { mm2: 4, cuA: 32, alA: 25 },
  { mm2: 6, cuA: 41, alA: 32 },
  { mm2: 10, cuA: 57, alA: 44 },
  { mm2: 16, cuA: 76, alA: 59 },
  { mm2: 25, cuA: 96, alA: 75 },
  { mm2: 35, cuA: 119, alA: 92 },
  { mm2: 50, cuA: 144, alA: 110 },
  { mm2: 70, cuA: 184, alA: 140 },
  { mm2: 95, cuA: 223, alA: 170 },
  { mm2: 120, cuA: 259, alA: 197 },
  { mm2: 150, cuA: 299, alA: 227 },
  { mm2: 185, cuA: 341, alA: 259 },
  { mm2: 240, cuA: 403, alA: 305 },
];

const STANDARD_BREAKERS = [6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400];

export function calculateCableSizing(input: CableSizingInput): CableSizingResult {
  const V = Math.max(1, input.voltageV);
  const P = Math.max(0.01, input.powerKw) * 1000;
  const pf = Math.min(1, Math.max(0.1, input.powerFactor));
  const L = Math.max(0.1, input.lengthM);
  const derating = Math.min(1.2, Math.max(0.3, input.deratingFactor));
  const rho = input.material === 'copper' ? 0.0175 : 0.0283; // ohm*mm2/m at ~20C, scaled by 1.2 for 70C operating temp
  const rhoOp = rho * 1.2;

  const designCurrentA =
    input.system === '3ph' ? P / (Math.sqrt(3) * V * pf) : P / (V * pf);

  const recommendedBreakerA =
    STANDARD_BREAKERS.find((b) => b >= designCurrentA) ??
    Math.ceil(designCurrentA / 50) * 50;

  const phaseFactor = input.system === '3ph' ? Math.sqrt(3) : 2;
  const lossConductors = input.system === '3ph' ? 3 : 2;

  for (const row of CABLE_TABLE) {
    const baseAmpacity = input.material === 'copper' ? row.cuA : row.alA;
    const deratedAmpacityA = baseAmpacity * derating;
    const rLine = (rhoOp * L) / row.mm2;
    const voltageDropV = phaseFactor * designCurrentA * rLine * pf;
    const voltageDropPercent = (voltageDropV / V) * 100;
    const powerLossW = lossConductors * designCurrentA * designCurrentA * rLine;

    if (deratedAmpacityA >= recommendedBreakerA && voltageDropPercent <= input.maxDropPercent) {
      return {
        designCurrentA,
        recommendedBreakerA,
        recommendedSizeMm2: row.mm2,
        deratedAmpacityA,
        voltageDropV,
        voltageDropPercent,
        powerLossW,
        compliant: true,
        reason: `Satisfies Iz (${deratedAmpacityA.toFixed(1)} A) >= In (${recommendedBreakerA} A) and voltage drop <= ${input.maxDropPercent}%.`,
      };
    }
  }

  const largest = CABLE_TABLE[CABLE_TABLE.length - 1];
  const baseAmpacity = input.material === 'copper' ? largest.cuA : largest.alA;
  const deratedAmpacityA = baseAmpacity * derating;
  const rLine = (rhoOp * L) / largest.mm2;
  const voltageDropV = phaseFactor * designCurrentA * rLine * pf;
  const voltageDropPercent = (voltageDropV / V) * 100;
  const powerLossW = lossConductors * designCurrentA * designCurrentA * rLine;

  return {
    designCurrentA,
    recommendedBreakerA,
    recommendedSizeMm2: null,
    deratedAmpacityA,
    voltageDropV,
    voltageDropPercent,
    powerLossW,
    compliant: false,
    reason: 'Exceeds single 240 mm2 conductor capacity or voltage drop limit; use parallel runs or higher voltage.',
  };
}

export interface PfcInput {
  voltageLineV: number;
  realPowerKw: number;
  currentPf: number;
  targetPf: number;
  frequencyHz: number;
}

export interface PfcResult {
  initialApparentKva: number;
  initialReactiveKvar: number;
  initialCurrentA: number;
  targetApparentKva: number;
  targetReactiveKvar: number;
  targetCurrentA: number;
  requiredKvar: number;
  currentReductionPercent: number;
  capacitanceDeltaUf: number;
  capacitanceStarUf: number;
}

export function calculatePfc(input: PfcInput): PfcResult {
  const V = Math.max(1, input.voltageLineV);
  const P = Math.max(0.1, input.realPowerKw);
  const pf1 = Math.min(0.999, Math.max(0.1, input.currentPf));
  const pf2 = Math.min(0.999, Math.max(pf1, input.targetPf));
  const f = Math.max(1, input.frequencyHz);

  const phi1 = Math.acos(pf1);
  const phi2 = Math.acos(pf2);

  const initialApparentKva = P / pf1;
  const initialReactiveKvar = P * Math.tan(phi1);
  const initialCurrentA = (initialApparentKva * 1000) / (Math.sqrt(3) * V);

  const targetApparentKva = P / pf2;
  const targetReactiveKvar = P * Math.tan(phi2);
  const targetCurrentA = (targetApparentKva * 1000) / (Math.sqrt(3) * V);

  const requiredKvar = Math.max(0, initialReactiveKvar - targetReactiveKvar);
  const currentReductionPercent =
    initialCurrentA > 0 ? ((initialCurrentA - targetCurrentA) / initialCurrentA) * 100 : 0;

  const qVar = requiredKvar * 1000;
  const omega = 2 * Math.PI * f;
  // Delta: Qc = 3 * omega * C_delta * V_L^2
  const capacitanceDeltaUf = (qVar / (3 * omega * V * V)) * 1e6;
  // Star: Qc = omega * C_star * V_L^2  (C_star = 3 * C_delta)
  const capacitanceStarUf = (qVar / (omega * V * V)) * 1e6;

  return {
    initialApparentKva,
    initialReactiveKvar,
    initialCurrentA,
    targetApparentKva,
    targetReactiveKvar,
    targetCurrentA,
    requiredKvar,
    currentReductionPercent,
    capacitanceDeltaUf,
    capacitanceStarUf,
  };
}

export interface RlcInput {
  resistanceOhm: number;
  inductanceMh: number;
  capacitanceUf: number;
  sourceVrms: number;
}

export interface BodePoint {
  freqHz: number;
  magnitudeDb: number;
  phaseDeg: number;
  impedanceOhm: number;
}

export interface RlcResult {
  resonantFreqHz: number;
  omega0: number;
  characteristicImpedanceOhm: number;
  qualityFactor: number;
  bandwidthHz: number;
  fLowHz: number;
  fHighHz: number;
  resonantCurrentA: number;
  reactiveVoltagePeakV: number;
  bodePoints: BodePoint[];
}

export function calculateRlc(input: RlcInput): RlcResult {
  const R = Math.max(0.01, input.resistanceOhm);
  const L = Math.max(1e-6, input.inductanceMh * 1e-3);
  const C = Math.max(1e-12, input.capacitanceUf * 1e-6);
  const Vs = Math.max(0.01, input.sourceVrms);

  const omega0 = 1 / Math.sqrt(L * C);
  const resonantFreqHz = omega0 / (2 * Math.PI);
  const characteristicImpedanceOhm = Math.sqrt(L / C);
  const qualityFactor = characteristicImpedanceOhm / R;
  const bandwidthHz = resonantFreqHz / qualityFactor;

  const halfBw = bandwidthHz / 2;
  const fLowHz = Math.sqrt(resonantFreqHz * resonantFreqHz + halfBw * halfBw) - halfBw;
  const fHighHz = Math.sqrt(resonantFreqHz * resonantFreqHz + halfBw * halfBw) + halfBw;

  const resonantCurrentA = Vs / R;
  const reactiveVoltagePeakV = resonantCurrentA * characteristicImpedanceOhm;

  // Generate 81 log-spaced points spanning 0.1*f0 to 10*f0 (2 decades)
  const bodePoints: BodePoint[] = [];
  const steps = 80;
  for (let i = 0; i <= steps; i += 1) {
    const exp = -1 + (2 * i) / steps;
    const freqHz = resonantFreqHz * Math.pow(10, exp);
    const w = 2 * Math.PI * freqHz;
    const xNet = w * L - 1 / (w * C);
    const impedanceOhm = Math.sqrt(R * R + xNet * xNet);
    // Transfer function across R (bandpass response): H(jw) = R / (R + j*Xnet)
    const gain = R / impedanceOhm;
    const magnitudeDb = 20 * Math.log10(Math.max(1e-6, gain));
    const phaseDeg = (-Math.atan2(xNet, R) * 180) / Math.PI;
    bodePoints.push({ freqHz, magnitudeDb, phaseDeg, impedanceOhm });
  }

  return {
    resonantFreqHz,
    omega0,
    characteristicImpedanceOhm,
    qualityFactor,
    bandwidthHz,
    fLowHz,
    fHighHz,
    resonantCurrentA,
    reactiveVoltagePeakV,
    bodePoints,
  };
}

export interface RcFilterInput {
  resistanceOhm: number;
  capacitanceUf: number;
  testFreqHz: number;
  mode: 'lowpass' | 'highpass';
}

export interface RcFilterResult {
  cutoffHz: number;
  timeConstantMs: number;
  gainLinear: number;
  gainDb: number;
  phaseDeg: number;
}

export function calculateRcFilter(input: RcFilterInput): RcFilterResult {
  const R = Math.max(0.1, input.resistanceOhm);
  const C = Math.max(1e-12, input.capacitanceUf * 1e-6);
  const f = Math.max(0.01, input.testFreqHz);

  const tauSec = R * C;
  const cutoffHz = 1 / (2 * Math.PI * tauSec);
  const ratio = f / cutoffHz;

  const gainLinear =
    input.mode === 'lowpass'
      ? 1 / Math.sqrt(1 + ratio * ratio)
      : ratio / Math.sqrt(1 + ratio * ratio);
  const gainDb = 20 * Math.log10(Math.max(1e-6, gainLinear));
  const phaseDeg =
    input.mode === 'lowpass'
      ? (-Math.atan(ratio) * 180) / Math.PI
      : (Math.atan(1 / ratio) * 180) / Math.PI;

  return {
    cutoffHz,
    timeConstantMs: tauSec * 1000,
    gainLinear,
    gainDb,
    phaseDeg,
  };
}

export interface VoltageDividerInput {
  vinV: number;
  r1Ohm: number;
  r2Ohm: number;
  rLoadOhm: number | null;
}

export interface VoltageDividerResult {
  voutUnloadedV: number;
  voutLoadedV: number;
  loadingErrorPercent: number;
  totalCurrentMa: number;
  powerR1Mw: number;
  powerR2Mw: number;
}

export function calculateVoltageDivider(input: VoltageDividerInput): VoltageDividerResult {
  const vin = Math.max(0, input.vinV);
  const r1 = Math.max(0.1, input.r1Ohm);
  const r2 = Math.max(0.1, input.r2Ohm);

  const voutUnloadedV = vin * (r2 / (r1 + r2));
  const r2Eff =
    input.rLoadOhm && input.rLoadOhm > 0 ? (r2 * input.rLoadOhm) / (r2 + input.rLoadOhm) : r2;

  const voutLoadedV = vin * (r2Eff / (r1 + r2Eff));
  const loadingErrorPercent =
    voutUnloadedV > 0 ? ((voutUnloadedV - voutLoadedV) / voutUnloadedV) * 100 : 0;

  const totalCurrentA = vin / (r1 + r2Eff);
  const powerR1Mw = totalCurrentA * totalCurrentA * r1 * 1000;
  const powerR2Mw = ((voutLoadedV * voutLoadedV) / r2) * 1000;

  return {
    voutUnloadedV,
    voutLoadedV,
    loadingErrorPercent,
    totalCurrentMa: totalCurrentA * 1000,
    powerR1Mw,
    powerR2Mw,
  };
}
