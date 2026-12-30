import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCableSizing,
  calculatePfc,
  calculateRcFilter,
  calculateRlc,
  calculateVoltageDivider,
} from '../src/engine/calculations.ts';

describe('ElectroLab electrical engineering formulas', () => {
  it('computes 3-phase cable sizing and voltage drop accurately', () => {
    const res = calculateCableSizing({
      system: '3ph',
      voltageV: 400,
      powerKw: 15,
      powerFactor: 0.85,
      lengthM: 40,
      material: 'copper',
      maxDropPercent: 3,
      deratingFactor: 1,
    });
    // Ib = 15000 / (sqrt(3) * 400 * 0.85) ~= 25.47 A -> 32A MCB -> 4mm2 (32A, ~1.97% drop)
    assert.ok(Math.abs(res.designCurrentA - 25.47) < 0.2);
    assert.equal(res.recommendedBreakerA, 32);
    assert.equal(res.recommendedSizeMm2, 4);
    assert.equal(res.compliant, true);
    assert.ok(res.voltageDropPercent <= 3);

    // Longer run (80m) forces upsizing to 6mm2 due to voltage drop limit
    const longRun = calculateCableSizing({
      system: '3ph',
      voltageV: 400,
      powerKw: 15,
      powerFactor: 0.85,
      lengthM: 80,
      material: 'copper',
      maxDropPercent: 3,
      deratingFactor: 1,
    });
    assert.equal(longRun.recommendedSizeMm2, 6);
    assert.ok(longRun.voltageDropPercent <= 3);
  });

  it('computes 3-phase power factor correction capacitor bank', () => {
    const res = calculatePfc({
      voltageLineV: 400,
      realPowerKw: 100,
      currentPf: 0.75,
      targetPf: 0.95,
      frequencyHz: 50,
    });
    // Q1 = 100 * tan(acos(0.75)) = 88.19 kVAR; Q2 = 100 * tan(acos(0.95)) = 32.87 kVAR; Qc ~= 55.32 kVAR
    assert.ok(Math.abs(res.requiredKvar - 55.32) < 0.2);
    assert.ok(res.targetCurrentA < res.initialCurrentA);
    assert.ok(Math.abs(res.capacitanceStarUf - res.capacitanceDeltaUf * 3) < 0.01);
  });

  it('computes series RLC resonant frequency, Q factor, and Bode peak at 0 dB', () => {
    const res = calculateRlc({
      resistanceOhm: 10,
      inductanceMh: 10,
      capacitanceUf: 10,
      sourceVrms: 12,
    });
    // f0 = 1 / (2*pi*sqrt(0.01 * 1e-5)) ~= 503.29 Hz
    assert.ok(Math.abs(res.resonantFreqHz - 503.29) < 0.5);
    // Z0 = sqrt(0.01 / 1e-5) = 31.6228 ohm -> Q = 3.162
    assert.ok(Math.abs(res.qualityFactor - 3.162) < 0.02);
    const mid = res.bodePoints[40];
    assert.ok(Math.abs(mid.magnitudeDb) < 0.05);
    assert.ok(Math.abs(mid.phaseDeg) < 0.1);
  });

  it('computes RC filter cutoff and loaded voltage divider error', () => {
    const rc = calculateRcFilter({
      resistanceOhm: 1000,
      capacitanceUf: 0.1,
      testFreqHz: 1591.55,
      mode: 'lowpass',
    });
    // At f = fc, gain ~= -3.01 dB, phase ~= -45 deg
    assert.ok(Math.abs(rc.cutoffHz - 1591.55) < 0.5);
    assert.ok(Math.abs(rc.gainDb - -3.01) < 0.05);
    assert.ok(Math.abs(rc.phaseDeg - -45) < 0.2);

    const div = calculateVoltageDivider({
      vinV: 12,
      r1Ohm: 10000,
      r2Ohm: 10000,
      rLoadOhm: 10000,
    });
    assert.equal(div.voutUnloadedV, 6);
    assert.equal(div.voutLoadedV, 4);
    assert.ok(Math.abs(div.loadingErrorPercent - 33.33) < 0.1);
  });
});
