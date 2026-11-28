import assert from 'node:assert/strict';
import test from 'node:test';
import { calcular, doranPar, PRESETS, resolverDespeje, sincronizar, validar } from './calculos';
import { VALORES_ILUSTRATIVOS, estequiometria, kPared, propAgua } from './datos';
import { buildFlatScene, computeAppState, getAppMeta } from './render';
import { buildWindowsPackageEntries, crc32, createZip } from './zip';

test('propAgua and kPared interpolate within valid ranges', () => {
  const w20 = propAgua(20);
  assert.ok(w20.rho > 997 && w20.rho < 999);
  assert.ok(w20.cp > 4180 && w20.cp < 4188);
  assert.ok(w20.Pr > 6.5 && w20.Pr < 7.5);

  const k316 = kPared('ss316', 30, 0);
  assert.ok(k316 > 13 && k316 < 14.5);

  const kManual = kPared('otro', 30, 42);
  assert.equal(kManual, 42);
});

test('estequiometria computes aerobic combustion balance for glucose and custom otro substrate', () => {
  const est = estequiometria({ sustrato: 'glucosa', Yxs: 0.45 });
  assert.equal(est.ok, true);
  assert.ok(est.dH < 0);
  assert.ok(est.kJmolO2 > 300 && est.kJmolO2 < 700);

  const custom = estequiometria({ sustrato: 'otro', sC: 6, sH: 12, sO: 6, sHc: 2805, Yxs: 0.45 });
  assert.equal(custom.ok, true);
  assert.ok(Math.abs(custom.kJmolO2 - est.kJmolO2) < 5);
});

test('calcular matches v8.1 illustrative engineering defaults', () => {
  const par = sincronizar({ ...VALORES_ILUSTRATIVOS }, 'N');
  const res = calcular(par);
  assert.equal(res.ok, true);
  assert.ok(res.Q && res.Q > 760 && res.Q < 785);
  assert.ok(res.U && res.U > 610 && res.U < 650);
  assert.ok(res.caudalLmin && res.caudalLmin > 2.15 && res.caudalLmin < 2.3);
  assert.ok((res.cf ?? 1) > 1);
  assert.ok((res.Ito ?? 1) > 1);
  assert.equal(res.suficiente, true);
});

test('calcular supports crecimiento (mu*X), optional evap/amb losses, and curvature toggle', () => {
  const resGrowth = calcular(sincronizar({ ...VALORES_ILUSTRATIVOS, ...PRESETS[0].p, L: 0 }, 'N'));
  assert.equal(resGrowth.ok, true);
  assert.ok((resGrowth.Qmet ?? 0) > 50000);
  assert.ok((resGrowth.Q ?? 0) > 80000);

  const resEvap = calcular(sincronizar({ ...VALORES_ILUSTRATIVOS, evap: 1, amb: 1, Tamb: 20, Uamb: 5 }, 'N'));
  assert.equal(resEvap.ok, true);
  assert.ok((resEvap.Qevap ?? 0) > 0);
  assert.ok((resEvap.Qamb ?? 0) > 0);

  const resNoCurv = calcular(sincronizar({ ...VALORES_ILUSTRATIVOS, curv: 0 }, 'N'));
  assert.equal(resNoCurv.ok, true);
  assert.equal(resNoCurv.cf, 1);
  assert.equal(resNoCurv.Ito, 1);

  const resNetNonPos = calcular(sincronizar({ ...VALORES_ILUSTRATIVOS, amb: 1, Uamb: 50, Tamb: 0, Qman: 0.01, metodo: 'manual' }, 'N'));
  assert.equal(resNetNonPos.ok, false);
});

test('doranPar and all PRESETS compute cleanly', () => {
  const dor = calcular(doranPar(), { sinGeom: true });
  assert.equal(dor.ok, true);
  assert.ok(dor.Q && Math.abs(dor.Q / 1000 - 593.9) < 2);

  for (const preset of PRESETS) {
    const res = calcular(sincronizar({ ...VALORES_ILUSTRATIVOS, ...preset.p, L: 0 }, 'N'));
    assert.equal(res.ok, true, `Preset failed: ${preset.n}`);
  }
});

test('validar rejects out-of-range Tout >= Tobj and keeps geometry error handling clean', () => {
  const par = sincronizar({ ...VALORES_ILUSTRATIVOS, Tout: 35 }, 'N');
  const v = validar(par);
  assert.ok(v.errores.some((e) => e.campo === 'Tout'));
});

test('resolverDespeje finds De producing water velocity 1.0 m/s', () => {
  const par = sincronizar({ ...VALORES_ILUSTRATIVOS }, 'N');
  const out = resolverDespeje(par, 'De', 'vel', 1.0, null, null);
  assert.equal(out.ok, true);
  assert.ok(out.x && out.x > 6 && out.x < 12);
  assert.ok(out.comprobado && Math.abs(out.comprobado - 1.0) < 1e-3);
});

test('computeAppState and buildFlatScene produce complete render payloads including evap/amb and otro', () => {
  const meta = getAppMeta();
  const state = computeAppState(meta.VALORES_ILUSTRATIVOS, 'N');
  assert.equal(state.ok, true);
  assert.equal(state.valid, true);
  assert.equal(state.kpis?.length, 6);
  assert.equal(state.kpis?.[5].val, 'Cumple');
  assert.equal(state.sysLines?.length, 6);
  const scene = buildFlatScene(state.par);
  assert.ok(scene.coilD.startsWith('M'));
  assert.equal(scene.labels.length, 16);

  const customState = computeAppState({ ...meta.VALORES_ILUSTRATIVOS, ...PRESETS[2].p, L: 0 }, 'N');
  assert.equal(customState.ok, true);
  assert.ok(customState.calcData?.sections?.[1].rows.some((r) => r.k === 'Calor de evaporación'));
  assert.ok(customState.calcData?.sections?.[1].rows.some((r) => r.k === 'Intercambio con el ambiente'));
});

test('createZip produces a valid store-mode ZIP archive with Windows launcher files', () => {
  const entries = buildWindowsPackageEntries('<!doctype html><title>Test</title>');
  assert.equal(entries.length, 4);
  const zip = createZip(entries, new Date(2026, 0, 1, 12, 0, 0));
  const view = new DataView(zip.buffer);
  assert.equal(view.getUint32(0, true), 0x04034b50); // Local file header signature
  assert.equal(view.getUint32(zip.length - 22, true), 0x06054b50); // End of central directory
  assert.equal(view.getUint16(zip.length - 12, true), 4); // Total entries = 4
  assert.equal(crc32(new TextEncoder().encode('123456789')), 0xcbf43926);
});
