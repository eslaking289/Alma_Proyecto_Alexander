import {
  BD,
  CAMPOS,
  VALORES_ILUSTRATIVOS,
  estequiometria,
  kPared,
  propAgua,
  type EstequiometriaResult,
  type ImpulsorItem,
  type PropFluido,
} from './datos';
import type { CalcVerif, DespejarResponse, PresetCase, ValidationItem } from '../types';

export type ParamMap = Record<string, number | string | null>;

export interface GeometriaResult {
  Di: number;
  Ht: number;
  De: number;
  Dc: number;
  p: number;
  Vw: number;
  Hl: number;
  Dimp: number;
  Wb: number;
  Rc: number;
  Rr: number;
  z0: number;
  altura: number;
  zTop: number;
  holgura: number;
}

export interface ValidacionResult {
  errores: ValidationItem[];
  avisos: ValidationItem[];
  geo: GeometriaResult | null;
}

export interface CalculoResult {
  ok: boolean;
  errores?: ValidationItem[];
  avisos: ValidationItem[];
  warn?: string[];
  geo?: GeometriaResult;
  est?: EstequiometriaResult;
  razPg?: number;
  Flg?: number;
  Flfl?: number;
  QV?: number;
  OURm?: number;
  mol?: number;
  Qo2?: number;
  Qest?: number;
  Qmet?: number;
  ReA?: number;
  P0?: number;
  Pg?: number;
  Qg?: number;
  Qagit?: number;
  Qotros?: number;
  Qevap?: number;
  Qamb?: number;
  Q?: number;
  masa?: number;
  dTdt?: number;
  mdot?: number;
  caudalLmin?: number;
  di?: number;
  Af?: number;
  vel?: number;
  Rei?: number;
  f?: number;
  f0?: number;
  Ito?: number;
  cf?: number;
  dPfric?: number;
  Nui?: number;
  hi?: number;
  Dean?: number;
  Nuo?: number;
  ho?: number;
  kp?: number;
  Rfo?: number;
  Rfi?: number;
  Rext?: number;
  Rpar?: number;
  Rint?: number;
  Rtot?: number;
  U?: number;
  dT1?: number;
  dT2?: number;
  dtlm?: number;
  Areq?: number;
  Lreq?: number;
  Lvuelta?: number;
  Nteo?: number;
  Nreal?: number;
  Nreq?: number;
  Linst?: number;
  Ainst?: number;
  Qcap?: number;
  S?: number;
  Hserp?: number;
  L?: number;
  A?: number;
  suficiente?: boolean;
  w?: PropFluido;
  caldo?: PropFluido;
  mc?: number;
  usaB?: boolean;
  Pagit?: number;
  qd?: number;
  dPloc?: number;
  dPel?: number;
  dPtot?: number;
  Pbomba?: number;
  verif?: CalcVerif[];
  Twe?: number;
  Twi?: number;
  visc?: number;
  mCont?: number;
  Qagua?: number;
}

export function longitudHelice(N: number, Dc: number, p: number): number {
  return N * Math.sqrt((Math.PI * Dc) ** 2 + p ** 2);
}

export function vueltasDesdeLongitud(L: number, Dc: number, p: number): number {
  return L / Math.sqrt((Math.PI * Dc) ** 2 + p ** 2);
}

export function areaSerpentin(De: number, L: number): number {
  return Math.PI * De * L;
}

export function dtMediaLog(dT1: number, dT2: number): number {
  if (!(dT1 > 0) || !(dT2 > 0)) return NaN;
  if (Math.abs(dT1 - dT2) < 1e-9 * Math.max(dT1, dT2)) return dT1;
  return (dT1 - dT2) / Math.log(dT1 / dT2);
}

export function sincronizar(par: ParamMap, editado: string): ParamMap {
  const q: ParamMap = { ...par };
  const Dc = Number(q.Dc) / 100;
  const p = Number(q.p) / 100;
  if (editado === 'L') q.N = vueltasDesdeLongitud(Number(q.L), Dc, p);
  else q.L = longitudHelice(Number(q.N), Dc, p);
  return q;
}

const esNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

export function geometria(par: ParamMap): GeometriaResult {
  const Di = Number(par.Di) / 100;
  const Ht = Number(par.Ht) / 100;
  const De = Number(par.De) / 1000;
  const Dc = Number(par.Dc) / 100;
  const p = Number(par.p) / 100;
  const Vw = Number(par.Vw) / 1000;
  const Hl = (4 * Vw) / (Math.PI * Di * Di);
  const Dimp = Number(par.Dimp) / 100;
  const Wb = Di / 10;
  const Rc = Dc / 2;
  const Rr = Rc + 1.8 * De;
  const z0 = Math.max(0.08 * Di, De);
  const altura = Number(par.N) * p;
  return { Di, Ht, De, Dc, p, Vw, Hl, Dimp, Wb, Rc, Rr, z0, altura, zTop: z0 + altura, holgura: 0.01 };
}

export function validar(par: ParamMap, sinGeom = false): ValidacionResult {
  const errores: ValidationItem[] = [];
  const avisos: ValidationItem[] = [];
  const err = (campo: string, msg: string) => errores.push({ campo, msg });
  const avi = (campo: string, msg: string) => avisos.push({ campo, msg });

  for (const [id, c] of Object.entries(CAMPOS)) {
    const v = par[id];
    if (!esNum(v)) err(id, `${c.etiqueta}: escribe un número.`);
    else if (v < c.min || v > c.max) err(id, `${c.etiqueta}: usa un valor entre ${c.min} y ${c.max} ${c.unidad}.`);
  }
  if (errores.length) return { errores, avisos, geo: null };

  const g = geometria(par);
  const gerr = sinGeom ? () => {} : err;
  const mm = (m: number) => (m * 1000).toFixed(1);
  const cm = (m: number) => (m * 100).toFixed(1);

  if (g.Hl > g.Ht) gerr('Vw', `El volumen no cabe: llenaría ${cm(g.Hl)} cm y el tanque mide ${cm(g.Ht)} cm.`);
  else if (g.Hl / g.Ht > 0.8) avi('Vw', 'El nivel supera el 80 % de la altura: queda poco espacio de cabeza.');
  if (g.Dc <= g.De) gerr('Dc', 'El diámetro de la hélice debe ser mayor que el de la tubería.');
  if (g.p < g.De)
    gerr('p', `El paso (${cm(g.p)} cm) es menor que el diámetro exterior (${mm(g.De)} mm): las vueltas se solapan.`);
  else if (g.p < 1.5 * g.De)
    avi('p', 'Paso menor que 1,5 veces el diámetro exterior: poco espacio de circulación entre espiras.');

  const dcMin = g.Dimp + g.De + 2 * g.holgura;
  const dcMax = 2 * (g.Di / 2 - g.Wb - g.holgura - 2.3 * g.De);
  if (g.Dc < dcMin)
    gerr(
      'Dc',
      `La hélice toca el impulsor (diámetro = ${cm(g.Dimp)} cm). Usa un diámetro de hélice mayor que ${cm(dcMin)} cm.`,
    );
  if (g.Dc > dcMax)
    gerr(
      'Dc',
      `La hélice (con su tramo de entrada) choca con los deflectores. Usa un diámetro de hélice menor que ${cm(dcMax)} cm.`,
    );
  if (g.zTop + g.De / 2 > g.Hl)
    gerr(
      'N',
      `El serpentín mide ${cm(g.zTop + g.De / 2)} cm de alto y el nivel es ${cm(g.Hl)} cm: queda fuera del medio.`,
    );

  const Dimp = Number(par.Dimp);
  const Di = Number(par.Di);
  if (Dimp > 0.7 * Di)
    err('Dimp', `El impulsor es demasiado grande: usa un diámetro menor que 0,7·Di (${(0.7 * Di).toFixed(1)} cm).`);

  const bp = [Number(par.rhob), Number(par.cpb), Number(par.kb), Number(par.mub)].filter((x) => x > 0).length;
  if (bp > 0 && bp < 4)
    err(
      'mub',
      'Propiedades del caldo incompletas: escribe ρ, cp, k y μ, o deja las cuatro en 0 para usar agua de la base de datos.',
    );

  if (par.metodo === 'manual' && !(Number(par.Qman) > 0))
    err('Qman', 'El método manual necesita el calor metabólico en kW (mayor que 0).');
  if (par.metodo !== 'manual' && !estequiometria(par).ok)
    err('Yxs', 'El rendimiento es demasiado alto para este sustrato: el balance de carbono no cierra.');
  if (Number(par.e) * 2 >= Number(par.De))
    err('e', 'El espesor es demasiado grande: no queda diámetro interior.');
  if (Number(par.Tin) >= Number(par.Tout))
    err('Tout', 'El agua se calienta al pasar: la salida debe ser mayor que la entrada.');
  if (Number(par.Tout) >= Number(par.Tobj))
    err('Tout', 'La salida del agua debe ser menor que la temperatura del cultivo.');

  return { errores, avisos, geo: g };
}

const fPet = (Re: number) => 1 / Math.pow(0.79 * Math.log(Re) - 1.64, 2);

function fDarcy(Re: number): number {
  if (Re <= 2300) return 64 / Re;
  if (Re >= 4000) return fPet(Re);
  const f1 = 64 / 2300;
  const f2 = fPet(4000);
  return f1 + ((f2 - f1) * (Re - 2300)) / 1700;
}

function nuG(Re: number, Pr: number): number {
  const f = fPet(Re);
  return ((f / 8) * (Re - 1000) * Pr) / (1 + 12.7 * Math.sqrt(f / 8) * (Math.pow(Pr, 2 / 3) - 1));
}

function nuInterno(Re: number, Pr: number): number {
  if (Re < 2300) return 3.66;
  if (Re < 3000) {
    const w = (Re - 2300) / 700;
    return (1 - w) * 3.66 + w * nuG(3000, Pr);
  }
  return nuG(Re, Pr);
}

const PG_P0_RUSHTON: Array<[number, number]> = [
  [0, 1],
  [0.005, 0.97],
  [0.01, 0.93],
  [0.015, 0.9],
  [0.02, 0.86],
  [0.025, 0.78],
  [0.03, 0.69],
  [0.035, 0.64],
  [0.045, 0.6],
  [0.06, 0.56],
  [0.075, 0.53],
  [0.09, 0.51],
  [0.105, 0.5],
  [0.125, 0.5],
];

function razonPg(Flg: number): number {
  const t = PG_P0_RUSHTON;
  if (Flg <= 0) return 1;
  for (let i = 1; i < t.length; i++) {
    if (Flg <= t[i][0]) {
      return t[i - 1][1] + ((t[i][1] - t[i - 1][1]) * (Flg - t[i - 1][0])) / (t[i][0] - t[i - 1][0]);
    }
  }
  return t[t.length - 1][1];
}

export function calcular(par: ParamMap, opt?: { sinGeom?: boolean }): CalculoResult {
  const v = validar(par, Boolean(opt?.sinGeom));
  if (v.errores.length || !v.geo) return { ok: false, errores: v.errores, avisos: v.avisos };

  const g = v.geo;
  const warn: string[] = [];
  const est = estequiometria(par);

  const Vw = Number(par.Vw);
  const mu = Number(par.mu ?? 0.2);
  const Xb = Number(par.Xb ?? 20);
  const OUR = Number(par.OUR);
  const molC = ((Vw / 1000) * (mu / 3600) * Xb * 1000) / est.Mx;
  const mol = par.metodo === 'crecimiento' ? (molC * est.a) / est.y : (OUR * Vw) / 1000 / 3600;

  const Qo2 = mol * BD.fermentacion.kJporMolO2 * 1000;
  const Qest = mol * est.kJmolO2 * 1000;
  const Qmet = par.metodo === 'manual' ? Number(par.Qman) * 1000 : par.metodo === 'o2' ? Qo2 : Qest;

  const rhob = Number(par.rhob);
  const cpb = Number(par.cpb);
  const kb = Number(par.kb);
  const mub = Number(par.mub);
  const Tobj = Number(par.Tobj);
  const usaB = rhob > 0 && cpb > 0 && kb > 0 && mub > 0;
  const caldo: PropFluido = usaB
    ? { rho: rhob, cp: cpb * 1000, k: kb, mu: mub, Pr: (mub * cpb * 1000) / kb }
    : propAgua(Tobj);

  const Ni = Number(par.rpm) / 60;
  const impKey = String(par.impulsor || 'rushton') as keyof typeof BD.impulsores;
  const npParam = Number(par.Np ?? 0);
  const Np = npParam > 0 ? npParam : (BD.impulsores[impKey] as ImpulsorItem).Np;
  const ReA = (caldo.rho * Ni * g.Dimp ** 2) / caldo.mu;
  const P0 = Np * caldo.rho * Ni ** 3 * g.Dimp ** 5;
  const Qg = (Number(par.aire) * Vw) / 1000 / 60;
  const M = BD.agitacion;
  const Fr = (Ni * Ni * g.Dimp) / 9.80665;
  const Flg = Qg / (Ni * g.Dimp ** 3);
  const Flfl = 30 * Math.pow(g.Dimp / g.Di, 3.5) * Fr;
  const razPg = razonPg(Flg);
  const Cmm = Number(par.Cmm ?? 0);
  const Pg = Cmm > 0 ? Cmm * Math.pow((P0 * P0 * Ni * g.Dimp ** 3) / Math.pow(Qg, M.e), M.m) : P0 * razPg;

  const Pvol = Number(par.Pvol);
  const Pagit = Pvol > 0 ? (Pvol * Vw) / 1000 : Pg;
  const Qagit = Number(par.phi) * Pagit;
  const Qotros = Number(par.Qotros);

  let Qevap = 0;
  let Qamb = 0;
  if (Number(par.evap ?? 0)) {
    const T = Tobj;
    const ps = 133.322 * Math.pow(10, 8.07131 - 1730.63 / (T + 233.426));
    const Ys = (0.622 * ps) / (101325 - ps);
    const rg = (101325 * 0.02897) / (8.314 * (T + 273.15));
    const Yin = Number(par.Yin ?? 0.005);
    Qevap = Qg * rg * Math.max(Ys - Yin, 0) * (2.501e6 - 2370 * T);
  }
  if (Number(par.amb ?? 0)) {
    const Uamb = Number(par.Uamb ?? 5);
    const Tamb = Number(par.Tamb ?? 25);
    Qamb = Uamb * (Math.PI * g.Di * g.Hl + (Math.PI * g.Di * g.Di) / 4) * (Tobj - Tamb);
  }

  const Q = Qmet + Qagit + Qotros - Qevap - Qamb;
  if (!(Q > 0)) {
    return {
      ok: false,
      errores: [{ campo: 'Qotros', msg: 'La carga térmica neta es ≤ 0: no hace falta enfriar con estos datos.' }],
      avisos: v.avisos,
    };
  }

  const masa = (caldo.rho * Vw) / 1000;
  const dTdt = (Q / (masa * caldo.cp)) * 3600;

  const Tin = Number(par.Tin);
  const Tout = Number(par.Tout);
  const w = propAgua((Tin + Tout) / 2);
  const mdot = Q / (w.cp * (Tout - Tin));
  const caudalLmin = (mdot / w.rho) * 1000 * 60;
  const di = g.De - (2 * Number(par.e)) / 1000;
  const Af = (Math.PI * di * di) / 4;
  const ncir = Number(par.ncir);
  const mc = mdot / ncir;
  const vel = mc / (w.rho * Af);
  const Rei = (4 * mc) / (Math.PI * di * w.mu);
  const curv = Number(par.curv ?? 1);
  const f0 = fDarcy(Rei);
  const Ito = curv > 0.5 && Rei >= 2300 && Rei * (di / g.Dc) ** 2 > 0.034 ? Math.pow(Rei * (di / g.Dc) ** 2, 0.05) : 1;
  const f = f0 * Ito;

  const dT1 = Tobj - Tout;
  const dT2 = Tobj - Tin;
  const dtlm = dtMediaLog(dT1, dT2);
  const Nui = nuInterno(Rei, w.Pr);
  const cf = curv > 0.5 ? 1 + (3.5 * di) / g.Dc : 1;
  const hi = ((Nui * w.k) / di) * cf;
  const Dean = Rei * Math.sqrt(di / g.Dc);
  const Rfo = Number(par.Rfo) * 1e-4;
  const Rfi = Number(par.Rfi) * 1e-4;
  const hoC = Number(par.hoC ?? 0.9);
  const Nub = hoC * Math.pow(ReA, 0.62) * Math.pow(caldo.Pr, 0.33);

  const material = String(par.material || 'ss316');
  const kpar = Number(par.kpar);
  const muwr = Number(par.muwr);
  let kp = kPared(material, (Tobj + (Tin + Tout) / 2) / 2, kpar);
  let visc = 1;
  let Twe = Tobj;
  let Twi = Tobj;
  let Nuo = 0;
  let ho = 0;
  let Rint = 0;
  let Rpar = 0;
  let Rext = 0;
  let Rtot = 0;
  let U = 0;

  for (let it = 0; it < 6; it++) {
    Nuo = Nub * visc;
    ho = (Nuo * caldo.k) / g.Di;
    Rint = g.De / (di * hi);
    Rpar = (g.De * Math.log(g.De / di)) / (2 * kp);
    Rext = 1 / ho;
    Rtot = Rint + Rpar + Rext + Rfo + (g.De / di) * Rfi;
    U = 1 / Rtot;
    const flujo = U * dtlm;
    Twe = Tobj - flujo * (Rext + Rfo);
    Twi = Twe - flujo * Rpar;
    kp = kPared(material, (Twe + Twi) / 2, kpar);
    visc = muwr > 0 ? Math.pow(1 / muwr, 0.14) : usaB ? 1 : Math.pow(caldo.mu / propAgua(Twe).mu, 0.14);
  }

  const Areq = Q / (U * dtlm);
  const Lreq = Areq / (Math.PI * g.De);
  const Lvuelta = Math.sqrt((Math.PI * g.Dc) ** 2 + g.p ** 2);
  const Nteo = Lreq / Lvuelta;
  const Nreal = Math.ceil(Nteo - 1e-9);
  const Linst = Nreal * Lvuelta;
  const Ainst = Math.PI * g.De * Linst;
  const Qcap = U * Ainst * dtlm;
  const S = Qcap / Q;
  const dPfric = (f * (Linst / ncir / di) * w.rho * vel * vel) / 2;
  const qd = (w.rho * vel * vel) / 2;
  const dPloc = Number(par.SK) * qd;
  const dPel = w.rho * 9.80665 * Number(par.dz);
  const dPtot = dPfric + dPloc + dPel;
  const Pbomba = (dPtot * (mdot / w.rho)) / Number(par.eta);

  const verif: CalcVerif[] = [];
  const mCont = w.rho * vel * Af * ncir;
  const Qagua = mdot * w.cp * (Tout - Tin);
  const dOpt = Math.sqrt((4 * mc) / (w.rho * Math.PI * 1.5));

  verif.push({
    ok: Math.abs(mCont - mdot) / mdot < 1e-6,
    t: 'Continuidad: ρ·v·A reproduce el gasto másico',
    v: `${(mCont * 1000).toPrecision(4)} g/s vs ${(mdot * 1000).toPrecision(4)} g/s`,
    msg: 'El caudal no es congruente con la velocidad (continuidad).',
  });
  verif.push({
    ok: Math.abs(Qagua - Q) / Q < 1e-6,
    t: 'Balance de energía del agua: ṁ·cp·ΔT = Q',
    v: `${Qagua.toPrecision(5)} W vs ${Q.toPrecision(5)} W`,
    msg: 'El agua no retira la carga de calor calculada.',
  });
  verif.push({
    ok: vel >= 0.5 && vel <= 2.5,
    t: 'Velocidad del agua entre 0,5 y 2,5 m/s',
    v: `${vel.toFixed(2)} m/s`,
    msg: `Velocidad del agua incongruente con el caudal: ${vel.toFixed(2)} m/s (rango 0,5–2,5). Para ≈1,5 m/s el diámetro interior sería ≈ ${(dOpt * 1000).toFixed(1)} mm, o aumenta los circuitos en paralelo (hoy ${ncir}).`,
  });

  const Qdisp = Number(par.Qdisp);
  if (Qdisp > 0) {
    const md = (Qdisp / 3600) * w.rho;
    const Rfl = md / mdot;
    const Tsd = Tin + Q / (md * w.cp);
    verif.push({
      ok: Rfl >= 1,
      t: 'Caudal disponible ≥ requerido (R = ṁdisp/ṁreq)',
      v: `R = ${Rfl.toFixed(2)} · Tsal,disp = ${Tsd.toFixed(1)} °C`,
      msg: `El caudal disponible (${Qdisp} m³/h) es menor que el requerido (${((mdot / w.rho) * 3600).toFixed(1)} m³/h): el agua saldría a ${Tsd.toFixed(1)} °C.`,
    });
  }

  verif.push({
    ok: dPtot > 0,
    t: 'ΔP total positivo (el circuito requiere bomba)',
    v: `${(dPtot / 1000).toFixed(2)} kPa`,
    msg: 'ΔP total ≤ 0: la elevación Δz compensa las pérdidas; revisa Δz y ΣK.',
  });
  verif.push({
    ok: Qcap >= Q * (1 - 1e-9),
    t: 'Capacidad instalada ≥ carga (S ≥ 1)',
    v: `S = ${S.toFixed(3)}`,
    msg: 'El serpentín instalado no cubre la carga.',
  });
  verif.push({
    ok: Twe > Tin && Twe < Tobj,
    t: 'Temperatura de pared entre el agua y el caldo',
    v: `${Twe.toFixed(1)} °C`,
    msg: 'Temperatura de pared fuera del intervalo físico: revisa las temperaturas.',
  });

  const Hserp = (Math.ceil(Nteo / ncir - 1e-9) - 1) * g.p + g.De;
  const L = longitudHelice(Number(par.N), g.Dc, g.p);
  const A = areaSerpentin(g.De, L);

  if (vel < 0.5 || vel > 2.5)
    warn.push(
      `La velocidad del agua (${vel.toFixed(2)} m/s) está fuera de 0,5–2,5 m/s: cambia el diámetro interior o reparte el caudal en circuitos en paralelo.`,
    );
  if (Rei < 3000 || w.Pr < 0.5 || w.Pr > 2000)
    warn.push(
      `Re del agua = ${Math.round(Rei)}: Gnielinski se usa fuera de su rango (Re 3000–5×10⁶); el resultado es orientativo.`,
    );
  if (ReA < 1e4)
    warn.push(
      `Re de agitación = ${Math.round(ReA)}: menor que 10 000, el régimen no es turbulento y Np y la correlación de h exterior pueden no aplicar.`,
    );
  if (Hserp + 2 * g.De > g.Hl)
    warn.push(
      `El serpentín necesario (${(Hserp * 100).toFixed(1)} cm de alto más holguras) no cabe en el nivel de líquido (${(g.Hl * 100).toFixed(1)} cm): aumenta Dc, el paso o usa tubería más gruesa.`,
    );

  const QV = Q / 1000 / (Vw / 1000);
  const OURm = (mol / (Vw / 1000)) * 3600;
  if (QV > 20)
    warn.push(`Carga térmica de ${QV.toFixed(1)} kW/m³: muy superior a lo habitual (hasta ≈20 kW/m³). Revisa μ, X u OUR.`);
  if (par.metodo !== 'manual' && OURm > 200)
    warn.push(
      `OUR = ${Math.round(OURm)} mmol/(L·h): difícil de abastecer en un tanque agitado con aire. Revisa la transferencia de O₂ (kLa).`,
    );
  if (Cmm <= 0 && par.impulsor !== 'rushton')
    warn.push('Pg/P0 se tomó de la curva de la turbina Rushton (Doran, Fig. 8.32): con otro impulsor es aproximado.');
  if (Cmm <= 0 && Flg > Flfl)
    warn.push(
      `Flg = ${Flg.toFixed(3)} supera el de inundación (${Flfl.toFixed(3)}, Ec. 8.3): el impulsor se inunda. Sube las rpm o baja la aireación.`,
    );
  if (ncir > 1) {
    const sp = (2 * ncir - 1) * g.De;
    const av = (g.Di - g.Dimp) / 2 - g.Wb;
    if (sp > av)
      warn.push(
        `${ncir} circuitos concéntricos necesitan ≈${(sp * 100).toFixed(1)} cm radiales (un diámetro de holgura entre ellos) y hay ≈${(av * 100).toFixed(1)} cm entre impulsor y deflectores.`,
      );
  }

  return {
    ok: true,
    avisos: v.avisos,
    warn,
    geo: g,
    est,
    razPg,
    Flg,
    Flfl,
    QV,
    OURm,
    mol,
    Qo2,
    Qest,
    Qmet,
    ReA,
    P0,
    Pg,
    Qg,
    Qagit,
    Qotros,
    Qevap,
    Qamb,
    Q,
    masa,
    dTdt,
    mdot,
    caudalLmin,
    di,
    Af,
    vel,
    Rei,
    f,
    f0,
    Ito,
    cf,
    dPfric,
    Nui,
    hi,
    Dean,
    Nuo,
    ho,
    kp,
    Rfo,
    Rfi,
    Rext,
    Rpar,
    Rint,
    Rtot,
    U,
    dT1,
    dT2,
    dtlm,
    Areq,
    Lreq,
    Lvuelta,
    Nteo,
    Nreal,
    Nreq: Nreal,
    Linst,
    Ainst,
    Qcap,
    S,
    Hserp,
    L,
    A,
    suficiente: A >= Areq,
    w,
    caldo,
    mc,
    usaB,
    Pagit,
    qd,
    dPloc,
    dPel,
    dPtot,
    Pbomba,
    verif,
    Twe,
    Twi,
    visc,
    mCont,
    Qagua,
  };
}

export const PUB: Array<[string, string, string, number, (r: CalculoResult) => number]> = [
  ['Q', 'Carga térmica Q', 'kW', 593.9, (r) => (r.Q ?? 0) / 1000],
  ['A', 'Área requerida A', 'm²', 136, (r) => r.Areq ?? 0],
  ['U', 'Coeficiente global U₀', 'W/(m²·K)', 458, (r) => r.U ?? 0],
  ['L', 'Longitud de tubo L', 'm', 773, (r) => r.Lreq ?? 0],
  ['mw', 'Flujo de agua', 'kg/s', 13.89, (r) => r.mdot ?? 0],
];

export function doranPar(): ParamMap {
  const Np = 5.16;
  const V = 100.53;
  const P0 = Np * 1000 * Math.pow(50 / 60, 3) * Math.pow(1.9, 5);
  return sincronizar(
    {
      ...VALORES_ILUSTRATIVOS,
      Vw: V * 1000,
      Di: 400,
      Ht: 800,
      De: 56,
      e: 7,
      Dc: 320,
      p: 15.6,
      N: 1,
      L: 0,
      rpm: 50,
      Dimp: 190,
      Np,
      Pvol: P0 / V,
      phi: 1,
      OUR: 40.48,
      metodo: 'o2',
      rhob: 1000,
      cpb: 4,
      kb: 0.62,
      mub: 0.05,
      muwr: 1.15,
      Tobj: 29,
      Tin: 14,
      Tout: 24.18,
      Rfi: 4,
      Rfo: 0,
      material: 'otro',
      kpar: 17,
      hoC: 0.9,
      ncir: 1,
      curv: 1,
    },
    'N',
  );
}

export const PRESETS: PresetCase[] = [
  {
    n: 'Piloto 5 m³ · E. coli en glucosa (método μ·X)',
    p: {
      sustrato: 'glucosa',
      metodo: 'crecimiento',
      Vw: 5000,
      Di: 160,
      Ht: 300,
      De: 48.3,
      e: 2.75,
      Dc: 100,
      p: 6,
      N: 30,
      rpm: 250,
      Dimp: 55,
      aire: 1,
      mu: 0.2,
      Xb: 18,
      Yxs: 0.45,
      bAl: 1.77,
      bBe: 0.49,
      bDe: 0.24,
      Tobj: 37,
      Tin: 10,
      Tout: 20,
      ncir: 3,
    },
  },
  {
    n: 'Industrial 20 m³ · levadura en sacarosa (5 circuitos)',
    p: {
      sustrato: 'sacarosa',
      metodo: 'crecimiento',
      Vw: 20000,
      Di: 280,
      Ht: 400,
      De: 48.3,
      e: 2.75,
      Dc: 190,
      p: 8,
      N: 25,
      rpm: 150,
      Dimp: 100,
      aire: 0.8,
      mu: 0.2,
      Xb: 20,
      Yxs: 0.5,
      bAl: 1.83,
      bBe: 0.56,
      bDe: 0.17,
      Tobj: 30,
      Tin: 12,
      Tout: 22,
      ncir: 5,
    },
  },
  {
    n: 'Sustrato propio (fórmula y ΔHc definidos por ti) con evaporación y ambiente',
    p: {
      sustrato: 'otro',
      sC: 6,
      sH: 12,
      sO: 6,
      sHc: 2805,
      metodo: 'estequiometria',
      OUR: 80,
      evap: 1,
      amb: 1,
      Vw: 5000,
      Di: 160,
      Ht: 300,
      De: 48.3,
      e: 2.75,
      Dc: 100,
      p: 6,
      N: 30,
      rpm: 250,
      Dimp: 55,
      aire: 1,
      Tobj: 37,
      Tin: 10,
      Tout: 20,
      ncir: 1,
    },
  },
];

export const SENS_KEYS = ['rpm', 'OUR', 'mu', 'Xb', 'Tin', 'De', 'Dc', 'Uamb'];

export interface MetaDefinition {
  id: string;
  et: string;
  u: string;
  f: (c: CalculoResult) => number;
}

export const METAS: MetaDefinition[] = [
  { id: 'Q', et: 'Carga total de calor Q', u: 'kW', f: (c) => (c.Q ?? 0) / 1000 },
  { id: 'Qmet', et: 'Calor metabólico', u: 'kW', f: (c) => (c.Qmet ?? 0) / 1000 },
  { id: 'Qagit', et: 'Calor de agitación', u: 'kW', f: (c) => (c.Qagit ?? 0) / 1000 },
  { id: 'Pagit', et: 'Potencia de agitación', u: 'kW', f: (c) => (c.Pagit ?? 0) / 1000 },
  { id: 'caudal', et: 'Caudal de agua requerido', u: 'm³/h', f: (c) => ((c.mdot ?? 0) / (c.w?.rho ?? 1)) * 3600 },
  { id: 'vel', et: 'Velocidad del agua en el tubo', u: 'm/s', f: (c) => c.vel ?? 0 },
  { id: 'Rei', et: 'Re del agua', u: '–', f: (c) => c.Rei ?? 0 },
  { id: 'hi', et: 'h interior (agua)', u: 'W/(m²·K)', f: (c) => c.hi ?? 0 },
  { id: 'ho', et: 'h exterior (caldo)', u: 'W/(m²·K)', f: (c) => c.ho ?? 0 },
  { id: 'U', et: 'Coeficiente global U', u: 'W/(m²·K)', f: (c) => c.U ?? 0 },
  { id: 'dtlm', et: 'ΔT media logarítmica', u: 'K', f: (c) => c.dtlm ?? 0 },
  { id: 'Twe', et: 'Temperatura de pared exterior', u: '°C', f: (c) => c.Twe ?? 0 },
  { id: 'Areq', et: 'Área requerida', u: 'm²', f: (c) => c.Areq ?? 0 },
  { id: 'Lreq', et: 'Longitud de tubo requerida', u: 'm', f: (c) => c.Lreq ?? 0 },
  { id: 'Nteo', et: 'Vueltas teóricas', u: '–', f: (c) => c.Nteo ?? 0 },
  { id: 'dPtot', et: 'Caída de presión total', u: 'kPa', f: (c) => (c.dPtot ?? 0) / 1000 },
  { id: 'Pbomba', et: 'Potencia hidráulica de bomba', u: 'W', f: (c) => c.Pbomba ?? 0 },
  { id: 'dTdt', et: 'Calentamiento si falla el enfriamiento', u: 'K/h', f: (c) => c.dTdt ?? 0 },
];

export const NO_DESPEJABLES = ['L', 'N'];

export function resolverDespeje(
  par: ParamMap,
  k: string,
  metaId: string,
  target: number | null,
  loIn: number | null,
  hiIn: number | null,
): DespejarResponse {
  const m = METAS.find((x) => x.id === metaId);
  const C = CAMPOS[k];
  if (!m || !C) return { ok: false, msg: 'Elige una variable y una meta.' };
  if (target === null || !Number.isFinite(target)) return { ok: false, msg: 'Escribe el valor de la meta como número.' };
  const lo = loIn !== null && Number.isFinite(loIn) ? loIn : C.min;
  const hi = hiIn !== null && Number.isFinite(hiIn) ? hiIn : C.max;
  if (!(lo < hi)) return { ok: false, msg: 'El límite inferior debe ser menor que el superior.' };

  const ev = (x: number) => {
    const r = calcular({ ...par, [k]: x }, { sinGeom: true });
    return r.ok ? m.f(r) : NaN;
  };

  const lo2 = lo <= 0 ? Math.max(hi * 1e-6, (C.paso || 1e-3) / 10) : lo;
  const geo = lo2 > 0 && hi / lo2 > 20;
  const n = 160;
  const pts: number[] = [];
  for (let i = 0; i <= n; i++) pts.push(geo ? lo2 * Math.pow(hi / lo2, i / n) : lo2 + ((hi - lo2) * i) / n);
  const val = pts.map(ev);
  const fin = val.filter(Number.isFinite);
  if (!fin.length) {
    const curVal = Number(par[k]);
    const fallbackX = Number.isFinite(curVal) ? Math.min(hi, Math.max(lo2, curVal)) : lo2;
    const r = calcular({ ...par, [k]: fallbackX }, { sinGeom: true });
    return {
      ok: false,
      msg:
        'Con estos datos el cálculo no es válido en todo el intervalo.' +
        (r.errores && r.errores.length ? ' ' + r.errores[0].msg : ''),
    };
  }
  if (Math.max(...fin) - Math.min(...fin) < 1e-12 * Math.max(1, Math.abs(fin[0]))) {
    return {
      ok: false,
      msg: `${C.etiqueta} no afecta a "${m.et}" con la configuración actual (por ejemplo, un dato opcional desactivado).`,
    };
  }

  const raices: Array<[number, number]> = [];
  let prev = -1;
  for (let i = 0; i <= n; i++) {
    if (!Number.isFinite(val[i])) continue;
    const d = val[i] - target;
    if (d === 0) raices.push([pts[i], pts[i]]);
    else if (prev >= 0 && (val[prev] - target) * d < 0) raices.push([pts[prev], pts[i]]);
    prev = i;
  }

  if (!raices.length) {
    return {
      ok: false,
      msg: `Ninguna ${C.etiqueta.toLowerCase()} entre ${lo2.toPrecision(4)} y ${hi} ${C.unidad} da ${target} ${m.u}. Con ese intervalo, "${m.et}" va de ${Math.min(...fin).toPrecision(4)} a ${Math.max(...fin).toPrecision(4)} ${m.u}.`,
    };
  }

  let [a, b] = raices[0];
  if (a !== b) {
    for (let i = 0; i < 100; i++) {
      const mid = (a + b) / 2;
      const fm = ev(mid) - target;
      const fa = ev(a) - target;
      if (!Number.isFinite(fm)) {
        b = mid;
        continue;
      }
      if (fa * fm <= 0) b = mid;
      else a = mid;
    }
  }

  let x = (a + b) / 2;
  let redondeo = false;
  if (k === 'ncir') {
    x = Math.ceil(x - 1e-9);
    redondeo = true;
  }
  const comprobado = ev(x);
  return {
    ok: true,
    x,
    comprobado,
    redondeo,
    meta: { id: m.id, et: m.et, u: m.u },
    campo: C,
    soluciones: raices.length,
    otras: raices.slice(1).map((r) => (r[0] + r[1]) / 2),
  };
}
