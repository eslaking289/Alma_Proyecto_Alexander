import {
  BD,
  CAMPOS,
  COMPONENTES,
  FORM,
  FSEL,
  GRUPOS,
  META_POR_DEFECTO,
  NOMBRES_FLAT,
  ORDEN_COMPONENTES,
  SUB_COLORS_FLAT,
  SUST,
  VALORES_ILUSTRATIVOS,
  type MaterialItem,
} from './datos';
import { calcular, METAS, NO_DESPEJABLES, sincronizar, validar, type CalculoResult, type ParamMap } from './calculos';
import type { AppMeta, CalcData, CalcRow, CalcularResponse, FlatScene, KpiItem } from '../types';

export function jsSig4(x: number): string {
  if (!Number.isFinite(x)) return '—';
  const t = Number(x).toPrecision(4);
  return t.includes('e') ? t : String(parseFloat(t));
}

export function fmtMx(v: unknown, d = 1, minD?: number): string {
  if (typeof v !== 'number' || !Number.isFinite(v)) return '—';
  if (minD !== undefined) {
    return v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  return v.toLocaleString('en-US', { maximumFractionDigits: d });
}

export function buildFlatScene(par: ParamMap): FlatScene {
  const Di = Number(par.Di);
  const Ht = Number(par.Ht);
  const k = Math.min(220 / Di, 320 / Ht);
  const W = Di * k;
  const H = Ht * k;
  const cx = 190;
  const x0 = cx - W / 2;
  const y0 = 76;
  const yb = y0 + H;
  const xr = x0 + W;

  const hl = Math.min(Ht * 0.92, (Number(par.Vw) * 1000) / ((Math.PI / 4) * Di * Di)) * k;
  const yl = yb - hl;
  const R = Math.max(6, Math.min((Number(par.Dc) / 2) * k, W / 2 - 12));
  const sw = Math.min(5.5, Math.max(2.5, Number(par.De) * 0.1 * k));
  const tn = Math.max(1, Number(par.N));
  const ct = Math.min(tn * Number(par.p) * k, hl * 0.84);
  const ys = yb - 14;
  const n = Math.ceil(tn * 28);
  const out = xr + 18;

  let coilD = '';
  for (let i = 0; i <= n; i++) {
    const th = (2 * Math.PI * tn * i) / n;
    coilD += (i ? 'L' : 'M') + (cx + R * Math.cos(th)).toFixed(1) + ' ' + (ys - (ct * i) / n).toFixed(1);
  }

  const xs = cx + R;
  const ye = ys - ct;
  const xe = cx + R * Math.cos(2 * Math.PI * tn);
  const a = x0 + W * 0.15;
  const b = x0 + W * 0.85;
  const bw = Math.max(3, W * 0.05);
  const wImp = Math.max(16, Number(par.Dimp) * k);
  const dx = x0 + W * 0.25;

  const L: Array<[string, number, number]> = [
    ['medium', xr, yl + hl * 0.15],
    ['baffle', xr - bw / 2 - 2, y0 + H * 0.3],
    ['support', xr - 6, ys - ct * 0.55],
    ['coil', xs, ys - ct * 0.4],
    ['shaft', cx, y0 - 40],
    ['impeller', cx + wImp / 2, yb - hl * 0.55],
    ['inlet', a, y0 + H * 0.35],
    ['tprobe', x0 + W * 0.3, yl + hl * 0.2],
    ['phprobe', x0 + W * 0.4, yl + hl * 0.15],
    ['cin', xr + 8, yb - 7],
    ['cout', xr + 8, y0 - 18],
    ['outlet', b, y0 - 30],
    ['drain', dx, yb + 16],
    ['lid', xr + 5, y0 - 3],
    ['motor', cx + 20, y0 - 42],
    ['shell', xr, y0 + H * 0.5],
  ];

  const lx = xr + 38;
  let prev = y0 - 60;
  const labels = [...L]
    .sort((m, pItem) => m[2] - pItem[2])
    .map(([id, ax, ay]) => {
      const ly = Math.max(prev + 16, ay);
      prev = ly;
      return {
        id,
        ax,
        ay,
        lx,
        ly,
        ld: `M${ax} ${ay}L${lx - 5} ${ly - 3}`,
        text: NOMBRES_FLAT[id] || id,
      };
    });

  return {
    subColor: SUB_COLORS_FLAT[String(par.sustrato)] || '#f5a524',
    medium: { x: x0, y: yl, width: W, height: hl },
    baffles: [
      { x: x0 + 2, y: y0 + 12, width: bw, height: H - 14 },
      { x: xr - 2 - bw, y: y0 + 12, width: bw, height: H - 14 },
    ],
    supportD: [0.25, 0.55, 0.85].map((f) => `M${xs} ${ys - ct * f}H${xr - 2}`).join(''),
    coilD,
    coilSw: sw,
    shaftD: `M${cx} ${y0 - 30}V${yb - 24}`,
    impellers: [yb - hl * 0.17, yb - hl * 0.55].map((y) => ({
      y,
      x: cx - wImp / 2,
      w: wImp,
      cxL: cx - wImp / 2,
      cxR: cx + wImp / 2,
    })),
    inletD: `M${a} ${y0 - 40}V${yb - 10}H${cx - 10}M${a - 5} ${y0 - 33}l5 6l5 -6`,
    tprobeD: `M${x0 + W * 0.3} ${y0 - 14}V${yl + hl * 0.45}`,
    phprobeD: `M${x0 + W * 0.4} ${y0 - 14}V${yl + hl * 0.3}`,
    cinD: `M${xs} ${ys}V${yb - 7}H${out}`,
    coutD: `M${xe} ${ye}V${y0 - 18}H${out}`,
    coolSw: sw * 0.8,
    outletD: `M${b} ${y0 - 7}V${y0 - 34}M${b - 5} ${y0 - 28}l5 -6l5 6`,
    drainD: `M${dx} ${yb}V${yb + 22}`,
    drainKnob: { cx: dx, cy: yb + 28, r: 6 },
    lid: { x: x0 - 5, y: y0 - 7, width: W + 10, height: 7 },
    motor: { x: cx - 20, y: y0 - 52, width: 40, height: 22 },
    shell: { x: x0, y: y0, width: W, height: H },
    labels,
  };
}

export function renderKpis(res: CalculoResult): KpiItem[] {
  const ok = res.ok;
  const g = (val: number | undefined) => {
    if (!ok || val === undefined) return '—';
    return fmtMx(val, val < 10 ? 2 : 0);
  };
  return [
    { i: 1, label: 'Calor a retirar', val: g(res.Q), unit: 'W' },
    { i: 2, label: 'Longitud del tubo', val: g(res.L), unit: 'm' },
    { i: 3, label: 'Área instalada', val: g(res.A), unit: 'm²' },
    { i: 4, label: 'U global', val: g(res.U), unit: 'W/m²K' },
    { i: 5, label: 'Velocidad del agua', val: g(res.vel), unit: 'm/s' },
    {
      i: 6,
      label: 'Verificación',
      val: ok ? ((res.A ?? 0) >= (res.Areq ?? 0) ? 'Cumple' : 'Revisar') : '—',
      unit: 'área vs. requerida',
      pct: ok && res.Areq ? Math.min(100, ((res.A ?? 0) / res.Areq) * 100) : 0,
    },
  ];
}

export function renderSysLines(par: ParamMap): string[] {
  return [
    `//Tanque Ø${fmtMx(par.Di)} × ${fmtMx(par.Ht)} cm`,
    `//Volumen ${fmtMx(par.Vw, 0)} L · ${fmtMx(par.rpm, 0)} rpm`,
    `//Sustrato: ${par.sustrato}`,
    `//Impulsor: ${par.impulsor}`,
    `//Serpentín ${fmtMx(par.N, 2)} vueltas · Ø${fmtMx(par.Dc)} cm`,
    `//Tubo ${fmtMx(par.De)} mm · paso ${fmtMx(par.p)} cm`,
  ];
}

export function renderReadout(par: ParamMap, res: CalculoResult): string {
  if (!res.ok) return 'revisa los parámetros';
  return `Ø${fmtMx(par.Di, 1, 1)}×${fmtMx(par.Ht, 1, 1)} cm · ${fmtMx(par.Vw, 0, 0)} L · ${fmtMx(par.rpm, 0, 0)} rpm · Q ${fmtMx(res.Q, 0, 0)} W`;
}

export function buildCalcData(par: ParamMap, c: CalculoResult): CalcData {
  if (!c.ok || !c.geo || !c.est || !c.w || !c.caldo) {
    return { ok: false, errores: (c.errores || []).map((e) => e.msg) };
  }

  const g = c.geo;
  const e = c.est;
  const P = par;
  const sus = SUST(P);
  const B = BD.biomasa;
  const s = jsSig4;
  const row = (k: string, f: string, sub: string, v: string): CalcRow => ({ k, f, sub, v });
  const p = (val: unknown) => {
    const num = Number(val);
    return Number.isFinite(num) ? String(num) : '—';
  };

  const Ms = 12.011 * sus.C + 1.008 * sus.H + 15.999 * sus.O;
  const Ni = Number(P.rpm) / 60;
  const npParam = Number(P.Np ?? 0);
  const Np =
    npParam > 0
      ? npParam
      : (BD.impulsores[String(P.impulsor || 'rushton') as keyof typeof BD.impulsores] as { Np: number }).Np;
  const base = ((c.P0 ?? 0) * (c.P0 ?? 0) * Ni * g.Dimp ** 3) / Math.pow(c.Qg ?? 1, BD.agitacion.e);
  const kO2 = P.metodo === 'o2' ? BD.fermentacion.kJporMolO2 : e.kJmolO2;
  const dTw = Number(P.Tout) - Number(P.Tin);
  const w = c.w;
  const cd = c.caldo;
  const Rei = c.Rei ?? 0;

  const nuSub =
    Rei >= 3000
      ? `(${s(c.f ?? 0)}/8)×(${s(Rei)} − 1000)×${s(w.Pr)} ÷ [1 + 12,7×√(${s(c.f ?? 0)}/8)×((${s(w.Pr)})^(2/3) − 1)]`
      : Rei < 2300
        ? 'Re < 2300: flujo laminar, Nu = 3,66'
        : '2300 ≤ Re < 3000: mezcla lineal entre 3,66 y Gnielinski(3000)';

  const pr = (x: number) => `${fmtMx((x / (c.Rtot ?? 1)) * 100, 0, 0)} %`;
  const qmetSub = P.metodo === 'manual' ? `valor dado: ${p(P.Qman)} kW` : `${s(kO2)} × ${s(c.mol ?? 0)} × 1000`;
  const pagitSub = `${p(P.phi)} × ${s(c.Pagit ?? 0)}${Number(P.Pvol) > 0 ? ' (dada)' : ''}`;
  const Cmm = Number(P.Cmm ?? 0);
  const HcXg = Number(P.HcXg ?? 21.2);
  const bAl = Number(P.bAl ?? 1.8);
  const bBe = Number(P.bBe ?? 0.5);
  const bDe = Number(P.bDe ?? 0.2);
  const hoC = Number(P.hoC ?? 0.9);
  const evapOn = Boolean(Number(P.evap ?? 0));
  const ambOn = Boolean(Number(P.amb ?? 0));

  let fFormula = 'interpolación 64/2300 → f(4000)';
  let fSub = 'lineal entre ambos';
  if (Rei >= 4000) {
    fFormula = 'f = [0,79·ln(Re) − 1,64]⁻²';
    fSub = `[0,79 × ln(${s(Rei)}) − 1,64]⁻²`;
  } else if (Rei <= 2300) {
    fFormula = 'f = 64/Re';
    fSub = `64 ÷ ${s(Rei)}`;
  }

  const mat = BD.materiales[String(P.material || 'ss316') as keyof typeof BD.materiales] as MaterialItem;

  return {
    ok: true,
    resCards: [
      { label: 'Calor a retirar', val: `${s(c.Q ?? 0)} W` },
      { label: 'Caudal de agua', val: `${s(c.caudalLmin ?? 0)} L/min` },
      { label: 'Velocidad en el tubo', val: `${s(c.vel ?? 0)} m/s` },
      { label: 'Coeficiente global U', val: `${s(c.U ?? 0)} W/(m²·K)` },
      { label: 'Área requerida', val: `${s(c.Areq ?? 0)} m²` },
      { label: 'Longitud de tubo', val: `${s(c.Lreq ?? 0)} m` },
      { label: 'Vueltas (enteras)', val: String(c.Nreal ?? 0) },
      { label: 'Suficiencia S', val: s(c.S ?? 0) },
    ],
    sections: [
      {
        title: '1. Calor metabólico',
        rows: [
          row(
            'Oxígeno consumido',
            P.metodo === 'crecimiento' ? 'ṅO₂ = (Vw·μ·X/M_X)·a/y' : 'ṅO₂ = OUR·Vw/3600',
            P.metodo === 'crecimiento'
              ? `${Number(P.Vw) / 1000} × ${p(P.mu)}/3600 × ${p(P.Xb)} × 1000 ÷ ${s(e.Mx)} × ${s(e.a)}/${s(e.y)}`
              : `${p(P.OUR)} × ${p(P.Vw)} ÷ 1000 ÷ 3600`,
            `${s(c.mol ?? 0)} mol/s`,
          ),
          row('Biomasa formada', 'y = Yxs·Msust/Mbiom', `${p(P.Yxs)} × ${s(Ms)} ÷ ${s(e.Mx)}`, `${s(e.y)} mol`),
          row('CO₂ liberado', 'd = C − y', `${sus.C} − ${s(e.y)}`, `${s(e.d)} mol`),
          row('NH₃ consumido', 'n = δ·y', `${p(bDe)} × ${s(e.y)}`, `${s(e.n)} mol`),
          row('H₂O formada', 'e = (H + 3n − αy)/2', `(${sus.H} + 3×${s(e.n)} − ${p(bAl)}×${s(e.y)}) ÷ 2`, `${s(e.e)} mol`),
          row('O₂ consumido', 'a = (βy + 2d + e − O)/2', `(${p(bBe)}×${s(e.y)} + 2×${s(e.d)} + ${s(e.e)} − ${sus.O}) ÷ 2`, `${s(e.a)} mol`),
          row(
            'Entalpía de reacción',
            'ΔH = ΔHc(sust) + n·ΔHc(NH₃) − y·M·ΔHc(biom)',
            `(${sus.dHc}) + ${s(e.n)}×(${B.dHcNH3}) − ${s(e.y)}×${s(e.Mx)}×(${-HcXg})`,
            `${s(e.dH)} kJ/mol`,
          ),
          row('Calor por mol de O₂', 'YQ/O₂ = −ΔH / a', `−(${s(e.dH)}) ÷ ${s(e.a)}`, `${s(e.kJmolO2)} kJ/mol (Doran: ${BD.fermentacion.kJporMolO2})`),
          row('Calor metabólico', 'Qmet = YQ/O₂·ṅO₂·1000', qmetSub, `${s(c.Qmet ?? 0)} W`),
        ],
      },
      {
        title: '2. Agitación y carga total',
        rows: [
          row('Re de agitación', 'Re = ρ·N·Dimp²/μ', `${s(cd.rho)} × ${s(Ni)} × (${s(g.Dimp)})² ÷ ${s(cd.mu)}`, s(c.ReA ?? 0)),
          row('Potencia sin aire', 'P0 = Np·ρ·N³·Dimp⁵', `${Np} × ${s(cd.rho)} × (${s(Ni)})³ × (${s(g.Dimp)})⁵`, `${s(c.P0 ?? 0)} W`),
          row('Caudal de aire', 'Qg = vvm·Vw/1000/60', `${p(P.aire)} × ${p(P.Vw)} ÷ 1000 ÷ 60`, `${s(c.Qg ?? 0)} m³/s`),
          ...(Cmm > 0
            ? [
                row('Base de Michel-Miller', 'P0²·N·Dimp³ / Qg^0,56', `(${s(c.P0 ?? 0)})² × ${s(Ni)} × (${s(g.Dimp)})³ ÷ (${s(c.Qg ?? 0)})^0,56`, s(base)),
                row('Potencia con aire', 'Pg = C·(base)^0,45', `${p(Cmm)} × (${s(base)})^0,45`, `${s(c.Pg ?? 0)} W`),
              ]
            : [
                row(
                  'Flg y Pg/P0 (Doran, Fig. 8.32)',
                  'Flg = Qg/(N·Dimp³); Pg = (Pg/P0)·P0',
                  `Flg = ${s(c.Flg ?? 0)}; Pg/P0 = ${s(c.razPg ?? 1)}`,
                  `${s(c.Pg ?? 0)} W`,
                ),
              ]),
          row('Calor de agitación', 'Qagit = φ·P', pagitSub, `${s(c.Qagit ?? 0)} W`),
          ...(evapOn
            ? [row('Calor de evaporación', 'Qevap = Qg·ρgas·(Ysat − Yin)·λ', `Qg = ${s(c.Qg ?? 0)} m³/s, Yin = ${p(P.Yin)}`, `${s(c.Qevap ?? 0)} W`)]
            : []),
          ...(ambOn
            ? [
                row(
                  'Intercambio con el ambiente',
                  'Qamb = Uamb·Aparedes·(Tc − Tamb)',
                  `${p(P.Uamb)} × A × (${p(P.Tobj)} − ${p(P.Tamb)})`,
                  `${s(c.Qamb ?? 0)} W (positivo = pérdida)`,
                ),
              ]
            : []),
          row(
            'Carga total de diseño',
            'Q = Qmet + Qagit + Qotros − Qevap − Qamb',
            `${s(c.Qmet ?? 0)} + ${s(c.Qagit ?? 0)} + ${s(c.Qotros ?? 0)} − ${s(c.Qevap ?? 0)} − ${s(c.Qamb ?? 0)}`,
            `${s(c.Q ?? 0)} W`,
          ),
          row('Calentamiento si falla el enfriamiento', 'dT/dt = Q/(M·cp)·3600', `${s(c.Q ?? 0)} ÷ (${s(c.masa ?? 0)} × ${s(cd.cp)}) × 3600`, `${s(c.dTdt ?? 0)} K/h`),
        ],
      },
      {
        title: '3. Agua de enfriamiento: caudal y velocidad',
        rows: [
          row('Gasto másico', 'ṁ = Q/(cp·ΔTw)', `${s(c.Q ?? 0)} ÷ (${s(w.cp)} × ${s(dTw)})`, `${s(c.mdot ?? 0)} kg/s`),
          row('Caudal volumétrico', 'Qv = ṁ/ρ·60000', `${s(c.mdot ?? 0)} ÷ ${s(w.rho)} × 60000`, `${s(c.caudalLmin ?? 0)} L/min`),
          row('Diámetro interior', 'di = De − 2e', `${p(P.De)} − 2×${p(P.e)}`, `${s((c.di ?? 0) * 1000)} mm`),
          row('Velocidad', 'v = 4ṁ/(ρ·π·di²)', `4 × ${s(c.mdot ?? 0)} ÷ (${s(w.rho)} × π × (${s(c.di ?? 0)})²)`, `${s(c.vel ?? 0)} m/s (rango 0,5–2,5)`),
          row('Re del agua', 'Re = 4ṁ/(π·di·μ)', `4 × ${s(c.mdot ?? 0)} ÷ (π × ${s(c.di ?? 0)} × ${s(w.mu)})`, s(Rei)),
          row('Pr del agua', 'Pr = μ·cp/k', `${s(w.mu)} × ${s(w.cp)} ÷ ${s(w.k)}`, s(w.Pr)),
          row('Factor de fricción', fFormula, fSub, s(c.f0 ?? c.f ?? 0)),
          row(
            'Factor de fricción en hélice',
            'f = f₀·[Re(di/Dc)²]^0,05 (Ito)',
            (c.Ito ?? 1) > 1 ? `${s(c.f0 ?? 0)} × ${s(c.Ito ?? 1)}` : 'sin corrección (curvatura desactivada o Re bajo)',
            s(c.f ?? 0),
          ),
          row('Caída de presión por fricción', 'ΔP = f·(L/di)·ρ·v²/2', `${s(c.f ?? 0)} × (${s(c.Linst ?? 0)} ÷ ${s(c.di ?? 0)}) × ${s(w.rho)} × (${s(c.vel ?? 0)})² ÷ 2`, `${s((c.dPfric ?? 0) / 1000)} kPa`),
          row('Pérdidas locales', 'ΔPloc = ΣK·ρv²/2', `${p(P.SK)} × ${s(w.rho)} × (${s(c.vel ?? 0)})² ÷ 2`, `${s((c.dPloc ?? 0) / 1000)} kPa`),
          row('Elevación', 'ΔPz = ρ·g·Δz', `${s(w.rho)} × 9,80665 × ${p(P.dz)}`, `${s((c.dPel ?? 0) / 1000)} kPa`),
          row('ΔP total', 'ΔPfric + ΔPloc + ΔPz', `${s((c.dPfric ?? 0) / 1000)} + ${s((c.dPloc ?? 0) / 1000)} + ${s((c.dPel ?? 0) / 1000)}`, `${s((c.dPtot ?? 0) / 1000)} kPa`),
          row('Potencia hidráulica de bomba', 'Pb = ΔP·(ṁ/ρ)/η', `${s(c.dPtot ?? 0)} × (${s(c.mdot ?? 0)} ÷ ${s(w.rho)}) ÷ ${p(P.eta)}`, `${s(c.Pbomba ?? 0)} W`),
        ],
      },
      {
        title: '4. Coeficientes de transferencia',
        rows: [
          row('Nu interior', 'Gnielinski (tubo recto)', nuSub, s(c.Nui ?? 0)),
          row('h interior', 'hi = Nu·k/di·(1 + 3,5·di/Dc)', `${s(c.Nui ?? 0)} × ${s(w.k)} ÷ ${s(c.di ?? 0)} × ${s(c.cf ?? 1)}`, `${s(c.hi ?? 0)} W/(m²·K)`),
          row('Número de Dean (indicador)', 'De = Re·√(di/Dc)', `${s(Rei)} × √(${s(c.di ?? 0)} ÷ ${s(g.Dc)})`, s(c.Dean ?? 0)),
          row(
            'Temperatura de pared (iterada)',
            'Twe = Tc − U·ΔTlm·(Rext+Rf,o)',
            `${p(P.Tobj)} − ${s(c.U ?? 0)} × ${s(c.dtlm ?? 0)} × (${s((c.Rext ?? 0) + (c.Rfo ?? 0))})`,
            `${s(c.Twe ?? 0)} °C exterior · ${s(c.Twi ?? 0)} °C interior`,
          ),
          row('Nu exterior (caldo)', 'C·Re^0,62·Pr^0,33·(μ/μw)^0,14', `${p(hoC)} × (${s(c.ReA ?? 0)})^0,62 × (${s(cd.Pr)})^0,33 × ${s(c.visc ?? 1)}`, s(c.Nuo ?? 0)),
          row('h exterior', 'ho = Nu·k/DT', `${s(c.Nuo ?? 0)} × ${s(cd.k)} ÷ ${s(g.Di)}`, `${s(c.ho ?? 0)} W/(m²·K)`),
          row('R interior', 'De/(di·hi)', `${s(g.De)} ÷ (${s(c.di ?? 0)} × ${s(c.hi ?? 0)})`, `${s(c.Rint ?? 0)} m²·K/W (${pr(c.Rint ?? 0)})`),
          row(
            `R pared (${mat.nombre}, k a ${s(((c.Twe ?? 0) + (c.Twi ?? 0)) / 2)} °C = ${s(c.kp ?? 0)})`,
            'De·ln(De/di)/(2k)',
            `${s(g.De)} × ln(${s(g.De)} ÷ ${s(c.di ?? 0)}) ÷ (2 × ${s(c.kp ?? 0)})`,
            `${s(c.Rpar ?? 0)} m²·K/W (${pr(c.Rpar ?? 0)})`,
          ),
          row('R exterior', '1/ho', `1 ÷ ${s(c.ho ?? 0)}`, `${s(c.Rext ?? 0)} m²·K/W (${pr(c.Rext ?? 0)})`),
          row(
            'Coeficiente global',
            '1/Uo = suma de resistencias',
            `1 ÷ (${s(c.Rint ?? 0)} + ${s(c.Rpar ?? 0)} + ${s(c.Rext ?? 0)} + ${s((c.Rfo ?? 0) + (g.De / (c.di ?? 1)) * (c.Rfi ?? 0))} ensuciamiento)`,
            `${s(c.U ?? 0)} W/(m²·K)`,
          ),
        ],
      },
      {
        title: '5. Diseño del serpentín',
        rows: [
          row('Diferencias en extremos', 'ΔT1 = Tc − Tsal; ΔT2 = Tc − Tent', `${p(P.Tobj)} − ${p(P.Tout)};  ${p(P.Tobj)} − ${p(P.Tin)}`, `${s(c.dT1 ?? 0)} K y ${s(c.dT2 ?? 0)} K`),
          row('Media logarítmica', 'ΔTlm = (ΔT2 − ΔT1)/ln(ΔT2/ΔT1)', `(${s(c.dT2 ?? 0)} − ${s(c.dT1 ?? 0)}) ÷ ln(${s(c.dT2 ?? 0)} ÷ ${s(c.dT1 ?? 0)})`, `${s(c.dtlm ?? 0)} K`),
          row('Área requerida', 'Ao = Q/(Uo·ΔTlm)', `${s(c.Q ?? 0)} ÷ (${s(c.U ?? 0)} × ${s(c.dtlm ?? 0)})`, `${s(c.Areq ?? 0)} m²`),
          row('Longitud requerida', 'L = Ao/(π·De)', `${s(c.Areq ?? 0)} ÷ (π × ${s(g.De)})`, `${s(c.Lreq ?? 0)} m`),
          row('Longitud de una vuelta', '√[(π·Dc)² + p²]', `√[(π × ${s(g.Dc)})² + (${s(g.p)})²]`, `${s(c.Lvuelta ?? 0)} m`),
          row('Vueltas teóricas y reales', 'N = L/Lvuelta; Nreal = ⌈N⌉', `${s(c.Lreq ?? 0)} ÷ ${s(c.Lvuelta ?? 0)}`, `${s(c.Nteo ?? 0)} → ${c.Nreal ?? 0}`),
          row('Longitud y área instaladas', 'Linst = Nreal·Lvuelta; Ainst = π·De·Linst', `${c.Nreal ?? 0} × ${s(c.Lvuelta ?? 0)};  π × ${s(g.De)} × ${s(c.Linst ?? 0)}`, `${s(c.Linst ?? 0)} m · ${s(c.Ainst ?? 0)} m²`),
          row('Capacidad y suficiencia', 'Qcap = Uo·Ainst·ΔTlm; S = Qcap/Q', `${s(c.U ?? 0)} × ${s(c.Ainst ?? 0)} × ${s(c.dtlm ?? 0)};  ÷ ${s(c.Q ?? 0)}`, `${s(c.Qcap ?? 0)} W · S = ${s(c.S ?? 0)}`),
          row('Altura del serpentín', 'H = (Nreal − 1)·p + De', `(${c.Nreal ?? 0} − 1) × ${s(g.p)} + ${s(g.De)}`, `${s((c.Hserp ?? 0) * 100)} cm (nivel ${s(g.Hl * 100)} cm)`),
          row('Serpentín actual del panel', 'A = π·De·L', `π × ${s(g.De)} × ${s(c.L ?? 0)}`, `${s(c.A ?? 0)} m²`),
        ],
      },
    ],
    statusAttr: c.suficiente && !(c.warn && c.warn.length) ? 'coherente' : c.suficiente ? 'revisar' : 'inconsistente',
    statusTxt: c.suficiente ? 'El serpentín actual alcanza el área requerida.' : 'El serpentín actual es insuficiente.',
    Nreal: c.Nreal ?? 1,
    warn: c.warn || [],
    verif: c.verif || [],
    dbAgua: BD.agua.filas.map((r) => `${r[0]} · ${r[1]} · ${r[2]} · ${r[3]} · ${r[4]}`),
    dbMat: (['ss316', 'ss304', 'cobre', 'acero'] as const).map((mKey) => {
      const mItem = BD.materiales[mKey] as MaterialItem;
      return `${mItem.nombre}: ${mItem.kT.map((x) => `${x[0]} K → ${x[1]}`).join(' · ')}`;
    }),
  };
}

export function getAppMeta(): AppMeta {
  const initPar = sincronizar({ ...VALORES_ILUSTRATIVOS, L: 0 }, 'N');
  return {
    BD,
    VALORES_ILUSTRATIVOS: initPar,
    CAMPOS,
    GRUPOS,
    FORM,
    FSEL,
    COMPONENTES,
    ORDEN_COMPONENTES,
    METAS: METAS.map((m) => ({ id: m.id, et: m.et, u: m.u })),
    NO_DESPEJABLES,
    META_POR_DEFECTO,
  };
}

export function normalizePar(rawPar: ParamMap, edited = 'N'): ParamMap {
  const par: ParamMap = { ...VALORES_ILUSTRATIVOS };
  for (const [k, v] of Object.entries(rawPar || {})) {
    if (k in CAMPOS) {
      if (v === null || typeof v === 'boolean') par[k] = NaN;
      else if (typeof v === 'number') par[k] = v;
      else {
        const parsed = Number(String(v).trim().replace(',', '.'));
        par[k] = Number.isFinite(parsed) ? parsed : NaN;
      }
    } else {
      par[k] = v;
    }
  }
  const Dc = Number(par.Dc);
  const p = Number(par.p);
  if (Number.isFinite(Dc) && Dc > 0 && Number.isFinite(p) && p > 0) {
    if (edited === 'L' && Number.isFinite(Number(par.L))) Object.assign(par, sincronizar(par, 'L'));
    else if (Number.isFinite(Number(par.N))) Object.assign(par, sincronizar(par, 'N'));
  }
  if (Number.isFinite(Number(par.Tobj))) par.T0 = Number(par.Tobj) + 5;
  return par;
}

export function computeAppState(rawPar: ParamMap, edited = 'N'): CalcularResponse {
  const par = normalizePar(rawPar, edited);
  const v = validar(par);
  if (v.errores.length) {
    const resErr: CalculoResult = { ok: false, errores: v.errores, avisos: v.avisos };
    return {
      ok: false,
      valid: false,
      par,
      errores: v.errores,
      avisos: v.avisos,
      calcData: buildCalcData(par, resErr),
    };
  }
  const res = calcular(par);
  if (res.ok && res.caudalLmin !== undefined) par.caudal = res.caudalLmin;
  const flatScene = buildFlatScene(par);
  return {
    ok: true,
    valid: true,
    par,
    errores: [],
    avisos: res.avisos,
    resultados: { Nreal: res.Nreal ?? 1, verif: res.verif ?? [] },
    flatScene,
    subColor: flatScene.subColor,
    kpis: renderKpis(res),
    sysLines: renderSysLines(par),
    readout: renderReadout(par, res),
    calcData: buildCalcData(par, res),
  };
}
