export interface SustratoItem {
  nombre: string;
  C: number;
  H: number;
  O: number;
  dHc: number;
  color: string;
}

export interface MaterialItem {
  nombre: string;
  kT: Array<[number, number]>;
}

export interface ImpulsorItem {
  nombre: string;
  Np: number;
}

export interface PropFluido {
  rho: number;
  cp: number;
  k: number;
  mu: number;
  Pr: number;
}

export interface EstequiometriaResult {
  y: number;
  n: number;
  d: number;
  e: number;
  a: number;
  dH: number;
  Mx: number;
  kJmolO2: number;
  ok: boolean;
}

export const BD = {
  agua: {
    fuente: 'Incropera, agua líquida saturada (interpolación lineal)',
    estado: 'verificar',
    filas: [
      [0, 999.8, 4217, 0.561, 1.792e-3],
      [5, 1000, 4204, 0.571, 1.519e-3],
      [10, 999.7, 4192, 0.58, 1.306e-3],
      [15, 999.1, 4186, 0.589, 1.138e-3],
      [20, 998.2, 4182, 0.598, 1.002e-3],
      [25, 997.0, 4180, 0.607, 0.89e-3],
      [30, 995.7, 4178, 0.615, 0.7977e-3],
      [35, 994.0, 4178, 0.623, 0.719e-3],
      [40, 992.2, 4179, 0.631, 0.6532e-3],
      [50, 988.0, 4181, 0.644, 0.5471e-3],
      [60, 983.2, 4185, 0.654, 0.4665e-3],
    ] as number[][],
  },
  materiales: {
    fuente: 'Incropera, Tabla A.1: k(T) en W/(m·K), interpolada a la temperatura media de la pared',
    estado: 'verificar',
    ss316: { nombre: 'Acero inoxidable 316', kT: [[300, 13.4], [400, 15.2], [600, 18.3]] } as MaterialItem,
    ss304: { nombre: 'Acero inoxidable 304', kT: [[300, 14.9], [400, 16.6], [600, 19.8]] } as MaterialItem,
    cobre: { nombre: 'Cobre', kT: [[300, 401], [400, 393], [600, 379]] } as MaterialItem,
    acero: { nombre: 'Acero al carbono', kT: [[300, 60.5], [400, 56.7], [600, 48.0]] } as MaterialItem,
    otro: { nombre: 'Otro (k dada por el ejercicio)', kT: [[300, 1], [600, 1]] } as MaterialItem,
  },
  sustratos: {
    fuente:
      'Doran Tabla C.8 (glucosa, glicerol, etanol, metanol, NH₃). La sacarosa no aparece en Doran: valor de CRC/NIST',
    estado: 'verificado con Doran',
    glucosa: { nombre: 'Glucosa', C: 6, H: 12, O: 6, dHc: -2805, color: '#e8d36a' } as SustratoItem,
    sacarosa: { nombre: 'Sacarosa', C: 12, H: 22, O: 11, dHc: -5645, color: '#d9a441' } as SustratoItem,
    glicerol: { nombre: 'Glicerol', C: 3, H: 8, O: 3, dHc: -1655, color: '#7fc8b6' } as SustratoItem,
    etanol: { nombre: 'Etanol', C: 2, H: 6, O: 1, dHc: -1367, color: '#8fb8e8' } as SustratoItem,
    metanol: { nombre: 'Metanol', C: 1, H: 4, O: 1, dHc: -726, color: '#c79be0' } as SustratoItem,
    otro: { nombre: 'Otro (fórmula propia)', C: 6, H: 12, O: 6, dHc: -2805, color: '#b8b8b8' } as SustratoItem,
  },
  biomasa: {
    fuente: 'Doran cap. 5: CH1.8O0.5N0.2, −21,2 kJ/g',
    estado: 'verificado con Doran',
    M: 24.6,
    dHcg: -21.2,
    dHcNH3: -383,
  },
  fermentacion: {
    fuente: 'Doran Ec. 5.23: −460 kJ por mol de O₂',
    estado: 'verificado con Doran',
    kJporMolO2: 460,
  },
  impulsores: {
    fuente: 'Doran Tabla 8.1 (N′P a Rei = 10⁵, régimen turbulento)',
    estado: 'verificado con Doran',
    rushton: { nombre: 'Turbina Rushton', Np: 5.0 } as ImpulsorItem,
    inclinadas: { nombre: 'Palas inclinadas', Np: 1.3 } as ImpulsorItem,
    marina: { nombre: 'Hélice marina', Np: 0.35 } as ImpulsorItem,
  },
  agitacion: {
    fuente:
      'Michel y Miller (1962). No está en Doran: Doran usa Pg/P0 frente a Fg (Fig. 8.32). Confirmar en otra fuente',
    estado: 'verificar',
    C: 0.706,
    m: 0.45,
    e: 0.56,
  },
  metodos: {
    manual: { nombre: 'Calor metabólico dado (kW)' },
    estequiometria: { nombre: 'Entalpía de reacción (estequiometría)' },
    o2: { nombre: '460 kJ por mol de O₂ (Doran)' },
    crecimiento: { nombre: 'Crecimiento μ·X (estequiometría)' },
  },
};

export function SUST(par: Record<string, number | string | null>): SustratoItem {
  const key = String(par.sustrato || 'glucosa');
  if (key === 'otro') {
    return {
      ...BD.sustratos.otro,
      C: Number(par.sC),
      H: Number(par.sH),
      O: Number(par.sO),
      dHc: -Number(par.sHc),
    };
  }
  return (BD.sustratos[key as keyof typeof BD.sustratos] as SustratoItem) || BD.sustratos.glucosa;
}

export const VALORES_ILUSTRATIVOS: Record<string, number | string> = {
  Vw: 50,
  Di: 40,
  Ht: 60,
  De: 12.7,
  e: 1.65,
  Dc: 22,
  N: 8,
  p: 3,
  rpm: 300,
  Dimp: 13.3,
  aire: 1,
  OUR: 100,
  Yxs: 0.5,
  phi: 1,
  Qotros: 0,
  Rfo: 3.5,
  Rfi: 1.76,
  Tobj: 30,
  Tin: 10,
  Tout: 15,
  Np: 0,
  Cmm: 0,
  hoC: 0.9,
  bAl: 1.8,
  bBe: 0.5,
  bDe: 0.2,
  HcXg: 21.2,
  sC: 6,
  sH: 12,
  sO: 6,
  sHc: 2805,
  mu: 0.2,
  Xb: 20,
  curv: 1,
  evap: 0,
  Yin: 0.005,
  amb: 0,
  Uamb: 5,
  Tamb: 25,
  sustrato: 'glucosa',
  impulsor: 'rushton',
  material: 'ss316',
  metodo: 'estequiometria',
  kpar: 17,
  eta: 0.6,
  SK: 3,
  dz: 0.5,
  rhob: 0,
  cpb: 0,
  kb: 0,
  mub: 0,
  muwr: 0,
  Pvol: 0,
  Qman: 0,
  ncir: 1,
  Qdisp: 0,
  T0: 35,
  caudal: 5,
};

export const CAMPOS: Record<string, { etiqueta: string; unidad: string; min: number; max: number; paso: number }> = {
  Vw: { etiqueta: 'Volumen de trabajo', unidad: 'L', min: 1, max: 300000, paso: 1 },
  Di: { etiqueta: 'Diámetro interno del tanque', unidad: 'cm', min: 15, max: 800, paso: 0.5 },
  Ht: { etiqueta: 'Altura del tanque', unidad: 'cm', min: 25, max: 2000, paso: 0.5 },
  De: { etiqueta: 'Diámetro exterior de la tubería', unidad: 'mm', min: 3, max: 200, paso: 0.1 },
  e: { etiqueta: 'Espesor de pared de la tubería', unidad: 'mm', min: 0.3, max: 30, paso: 0.05 },
  Dc: { etiqueta: 'Diámetro de la hélice', unidad: 'cm', min: 5, max: 800, paso: 0.5 },
  L: { etiqueta: 'Longitud del serpentín', unidad: 'm', min: 0.1, max: 5000, paso: 0.05 },
  N: { etiqueta: 'Número de vueltas', unidad: 'vueltas', min: 1, max: 400, paso: 0.25 },
  p: { etiqueta: 'Paso entre vueltas', unidad: 'cm', min: 0.5, max: 100, paso: 0.1 },
  rpm: { etiqueta: 'Velocidad de agitación', unidad: 'rpm', min: 20, max: 1000, paso: 5 },
  aire: { etiqueta: 'Aireación', unidad: 'vvm', min: 0.05, max: 3, paso: 0.05 },
  OUR: { etiqueta: 'Consumo de oxígeno (OUR)', unidad: 'mmol/(L·h)', min: 1, max: 500, paso: 1 },
  Yxs: { etiqueta: 'Rendimiento biomasa/sustrato', unidad: 'g/g', min: 0.05, max: 1, paso: 0.01 },
  Dimp: { etiqueta: 'Diámetro del impulsor', unidad: 'cm', min: 3, max: 400, paso: 0.1 },
  phi: { etiqueta: 'Fracción de agitación que se vuelve calor (φ)', unidad: '0–1', min: 0, max: 1, paso: 0.05 },
  Qotros: { etiqueta: 'Otras cargas de calor', unidad: 'W', min: 0, max: 50000000, paso: 1 },
  Rfo: { etiqueta: 'Ensuciamiento exterior (caldo)', unidad: '×10⁻⁴ m²·K/W', min: 0, max: 50, paso: 0.1 },
  Rfi: { etiqueta: 'Ensuciamiento interior (agua)', unidad: '×10⁻⁴ m²·K/W', min: 0, max: 50, paso: 0.1 },
  rhob: { etiqueta: 'Densidad del caldo ρ', unidad: 'kg/m³', min: 0, max: 2000, paso: 1 },
  cpb: { etiqueta: 'Calor específico del caldo cp', unidad: 'kJ/(kg·K)', min: 0, max: 10, paso: 0.01 },
  kb: { etiqueta: 'Conductividad del caldo k', unidad: 'W/(m·K)', min: 0, max: 2, paso: 0.01 },
  mub: { etiqueta: 'Viscosidad del caldo μ', unidad: 'Pa·s', min: 0, max: 5, paso: 0.001 },
  muwr: { etiqueta: 'Relación μw/μ (0 = estimar)', unidad: '–', min: 0, max: 10, paso: 0.01 },
  Pvol: { etiqueta: 'Potencia de agitación dada (0 = calcular)', unidad: 'W/m³', min: 0, max: 20000, paso: 1 },
  Qman: { etiqueta: 'Calor metabólico dado (método manual)', unidad: 'kW', min: 0, max: 50000, paso: 1 },
  ncir: { etiqueta: 'Circuitos de agua en paralelo', unidad: '–', min: 1, max: 100, paso: 1 },
  Qdisp: { etiqueta: 'Caudal de agua disponible (0 = no evaluar)', unidad: 'm³/h', min: 0, max: 5000, paso: 0.1 },
  kpar: { etiqueta: 'Conductividad de la pared (solo material "Otro")', unidad: 'W/(m·K)', min: 0.1, max: 500, paso: 0.1 },
  eta: { etiqueta: 'Eficiencia de la bomba (η)', unidad: '0–1', min: 0.1, max: 1, paso: 0.01 },
  SK: { etiqueta: 'Pérdidas locales ΣK (codos, válvulas, entrada/salida)', unidad: '–', min: 0, max: 100, paso: 0.1 },
  dz: { etiqueta: 'Elevación neta del circuito (Δz)', unidad: 'm', min: -20, max: 20, paso: 0.1 },
  Np: { etiqueta: 'Número de potencia N_p (0 = usar el del impulsor)', unidad: '–', min: 0, max: 20, paso: 0.01 },
  Cmm: {
    etiqueta: 'Constante de Michel–Miller C (0 = curva Pg/P0 de Doran, Fig. 8.32)',
    unidad: '–',
    min: 0,
    max: 2,
    paso: 0.001,
  },
  hoC: { etiqueta: 'Constante C de h exterior (Nu = C·Re^0.62·Pr^0.33)', unidad: '–', min: 0.1, max: 3, paso: 0.001 },
  bAl: { etiqueta: 'Biomasa CHαOβNδ: α', unidad: '–', min: 0.5, max: 3, paso: 0.01 },
  bBe: { etiqueta: 'Biomasa: β', unidad: '–', min: 0, max: 2, paso: 0.01 },
  bDe: { etiqueta: 'Biomasa: δ', unidad: '–', min: 0, max: 1, paso: 0.01 },
  HcXg: { etiqueta: 'Calor de combustión de la biomasa', unidad: 'kJ/g', min: 5, max: 30, paso: 0.1 },
  sC: { etiqueta: 'Sustrato propio: átomos de C', unidad: '–', min: 1, max: 60, paso: 1 },
  sH: { etiqueta: 'Sustrato propio: átomos de H', unidad: '–', min: 0, max: 200, paso: 1 },
  sO: { etiqueta: 'Sustrato propio: átomos de O', unidad: '–', min: 0, max: 60, paso: 1 },
  sHc: { etiqueta: 'Sustrato propio: calor de combustión', unidad: 'kJ/mol', min: 50, max: 40000, paso: 1 },
  mu: { etiqueta: 'Crecimiento específico μ (método μ·X)', unidad: 'h⁻¹', min: 0.001, max: 1.5, paso: 0.01 },
  Xb: { etiqueta: 'Biomasa X (método μ·X)', unidad: 'g/L', min: 0.1, max: 200, paso: 0.1 },
  curv: { etiqueta: 'Corrección por curvatura de la hélice (1 = sí, 0 = no)', unidad: '–', min: 0, max: 1, paso: 1 },
  evap: { etiqueta: 'Incluir calor de evaporación (1 = sí, 0 = no)', unidad: '–', min: 0, max: 1, paso: 1 },
  Yin: { etiqueta: 'Humedad del aire de entrada', unidad: 'kg/kg', min: 0, max: 0.05, paso: 0.001 },
  amb: { etiqueta: 'Incluir intercambio con el ambiente (1 = sí, 0 = no)', unidad: '–', min: 0, max: 1, paso: 1 },
  Uamb: { etiqueta: 'U con el ambiente', unidad: 'W/(m²·K)', min: 0, max: 50, paso: 0.1 },
  Tamb: { etiqueta: 'Temperatura ambiente', unidad: '°C', min: -10, max: 50, paso: 0.5 },
  Tobj: { etiqueta: 'Temperatura de operación del cultivo', unidad: '°C', min: 10, max: 60, paso: 0.5 },
  Tin: { etiqueta: 'Temperatura de entrada del agua', unidad: '°C', min: 0, max: 40, paso: 0.5 },
  Tout: { etiqueta: 'Temperatura de salida del agua', unidad: '°C', min: 1, max: 55, paso: 0.5 },
};

export const GRUPOS = [
  { id: 'geo', titulo: 'Geometría', claves: ['Vw', 'Di', 'Ht', 'De', 'e', 'kpar', 'Dc', 'N', 'L', 'p'] },
  {
    id: 'proc',
    titulo: 'Proceso',
    claves: ['rpm', 'Dimp', 'Np', 'Cmm', 'aire', 'OUR', 'mu', 'Xb', 'Yxs', 'phi', 'Qotros', 'Pvol', 'Qman'],
  },
  {
    id: 'bio',
    titulo: 'Estequiometría: biomasa y sustrato propio',
    claves: ['bAl', 'bBe', 'bDe', 'HcXg', 'sC', 'sH', 'sO', 'sHc'],
  },
  {
    id: 'caldo',
    titulo: 'Propiedades del caldo (opcional; en 0 se usa agua de la base de datos)',
    claves: ['rhob', 'cpb', 'kb', 'mub', 'muwr'],
  },
  { id: 'term', titulo: 'Condiciones térmicas', claves: ['Tobj', 'Tin', 'Tout', 'Rfo', 'Rfi', 'hoC', 'curv'] },
  { id: 'extra', titulo: 'Evaporación y ambiente (opcional)', claves: ['evap', 'Yin', 'amb', 'Uamb', 'Tamb'] },
  { id: 'hid', titulo: 'Hidráulica y bombeo', claves: ['eta', 'SK', 'dz', 'ncir', 'Qdisp'] },
];

export const FORM: Record<string, string> = {
  Vw: 'h = 4·Vw/(π·Di²) · ṅO₂ = OUR·Vw/3600',
  Di: 'ho = Nu·k/Di · h = 4·Vw/(π·Di²)',
  Ht: 'h (nivel) ≤ Ht',
  kpar: 'Rpared = De·ln(De/di)/(2k) (solo si el material es Otro)',
  De: 'di = De − 2e · Ao = π·De·L',
  e: 'di = De − 2e · Rpared = De·ln(De/di)/(2k)',
  Dc: 'Lvuelta = √[(π·Dc)² + p²] · De = Re·√(di/Dc)',
  N: 'L = N·Lvuelta',
  L: 'N = L/Lvuelta',
  p: 'p ≥ De · H = (N−1)·p + De',
  rpm: 'P0 = Np·ρ·N³·Dimp⁵ · Re = ρ·N·Dimp²/μ',
  Dimp: 'P0 = Np·ρ·N³·Dimp⁵ · Dimp < 0,7·Di',
  aire: 'Qg = vvm·Vw/60000 · Pg = 0,706·(P0²·N·Dimp³/Qg^0,56)^0,45',
  OUR: 'ṅO₂ = OUR·Vw/3600 · Qmet = YQ/O₂·ṅO₂',
  Yxs: 'y = Yxs·Msust/Mbiom · ΔH = ΔHc(sust) + n·ΔHc(NH₃) − y·M·ΔHc(biom)',
  phi: 'Qagit = φ·Pg',
  Qotros: 'Q = Qmet + Qagit + Qotros',
  rhob: 'Re = ρ·N·Dimp²/μ',
  cpb: 'Pr = cp·μ/k',
  kb: 'ho = Nu·k/Di',
  mub: 'Re = ρ·N·Dimp²/μ · Pr = cp·μ/k',
  muwr: 'Nu = 0,9·Re^0,62·Pr^0,33·(μ/μw)^0,14',
  Pvol: 'Qagit = φ·Pvol·Vw',
  Qman: 'Q = Qmet + Qagit + Qotros',
  ncir: 'ṁc = ṁ/ncir · v = 4ṁc/(ρπdi²)',
  Qdisp: 'R = ṁdisp/ṁreq · Tsal,disp = Tent + Q/(ṁdisp·cp)',
  eta: 'Pb = ΔP·(ṁ/ρ)/η',
  SK: 'ΔPloc = ΣK·ρv²/2',
  dz: 'ΔPz = ρ·g·Δz',
  Tobj: 'ΔT1 = Tc − Tsal · ΔT2 = Tc − Tent · ΔTlm',
  Tin: 'ṁ = Q/[cp·(Tsal − Tent)] · ΔTlm',
  Tout: 'ṁ = Q/[cp·(Tsal − Tent)] · ΔTlm',
  Rfo: '1/Uo = … + Rf,o + (De/di)·Rf,i · Rf = 1/hf',
  Rfi: '1/Uo = … + Rf,o + (De/di)·Rf,i · Rf = 1/hf (Doran 9.25; 2,5 kW/m²K → 4 ×10⁻⁴)',
};

export const FSEL: Record<string, string> = {
  sustrato: 'ΔHc, C, H, O → balance elemental y ΔH',
  impulsor: 'Np → P0 = Np·ρ·N³·Dimp⁵',
  material: 'k(T) → Rpared = De·ln(De/di)/(2k)',
  metodo: 'Qmet = YQ/O₂·ṅO₂ (YQ/O₂ = −ΔH/a o 460 kJ/mol)',
};

export const COMPONENTES: Record<string, { nombre: string; params: string[] }> = {
  shell: { nombre: 'Cuerpo del tanque', params: ['Di', 'Ht', 'Vw'] },
  lid: { nombre: 'Tapa superior', params: ['Di'] },
  motor: { nombre: 'Motor y reductor', params: [] },
  shaft: { nombre: 'Eje de agitación', params: ['Ht'] },
  impeller: { nombre: 'Impulsores (turbina Rushton)', params: ['Di'] },
  baffle: { nombre: 'Deflectores', params: ['Di'] },
  medium: { nombre: 'Medio de cultivo', params: ['Vw', 'Tobj'] },
  tprobe: { nombre: 'Sensor de temperatura', params: ['Tobj'] },
  phprobe: { nombre: 'Sensor de pH', params: [] },
  inlet: { nombre: 'Entrada del medio', params: ['Vw'] },
  outlet: { nombre: 'Salida del medio', params: ['Vw'] },
  drain: { nombre: 'Drenaje de fondo', params: [] },
  coil: { nombre: 'Serpentín helicoidal', params: ['De', 'Dc', 'N', 'p', 'L'] },
  cin: { nombre: 'Entrada del refrigerante', params: ['Tin'] },
  cout: { nombre: 'Salida del refrigerante', params: ['Tout'] },
  support: { nombre: 'Soportes del serpentín', params: ['N', 'p'] },
};

export const ORDEN_COMPONENTES = [
  'coil',
  'cin',
  'cout',
  'support',
  'impeller',
  'shaft',
  'baffle',
  'medium',
  'shell',
  'lid',
  'motor',
  'tprobe',
  'phprobe',
  'inlet',
  'outlet',
  'drain',
];

export const META_POR_DEFECTO: Record<string, string> = {
  Np: 'Pagit',
  Cmm: 'Pagit',
  hoC: 'ho',
  bAl: 'Qmet',
  bBe: 'Qmet',
  bDe: 'Qmet',
  HcXg: 'Qmet',
  sC: 'Qmet',
  sH: 'Qmet',
  sO: 'Qmet',
  sHc: 'Qmet',
  mu: 'Qmet',
  Xb: 'Qmet',
  curv: 'hi',
  evap: 'Q',
  Yin: 'Q',
  amb: 'Q',
  Uamb: 'Q',
  Tamb: 'Q',
  Vw: 'Qmet',
  Di: 'ho',
  De: 'vel',
  e: 'U',
  kpar: 'U',
  Dc: 'Nteo',
  p: 'Nteo',
  rpm: 'Pagit',
  Dimp: 'Pagit',
  aire: 'Pagit',
  OUR: 'Q',
  Yxs: 'Qmet',
  phi: 'Qagit',
  Qotros: 'Q',
  Pvol: 'Qagit',
  Qman: 'Q',
  rhob: 'Rei',
  cpb: 'caudal',
  kb: 'ho',
  mub: 'Rei',
  muwr: 'ho',
  ncir: 'vel',
  Qdisp: 'caudal',
  eta: 'Pbomba',
  SK: 'dPtot',
  dz: 'dPtot',
  Tobj: 'Areq',
  Tin: 'caudal',
  Tout: 'caudal',
  Rfo: 'U',
  Rfi: 'U',
  Ht: 'Q',
};

export const SUB_COLORS_FLAT: Record<string, string> = {
  glucosa: '#f5a524',
  glicerol: '#d9a45b',
  etanol: '#5db7ff',
  metanol: '#b58cff',
  sacarosa: '#f2d36b',
  amoniaco: '#6be0a0',
  otro: '#b8b8b8',
};

export const NOMBRES_FLAT: Record<string, string> = {
  coil: 'Serpentín',
  cin: 'Entrada de agua',
  cout: 'Salida de agua',
  support: 'Soportes',
  impeller: 'Impulsor',
  shaft: 'Eje',
  baffle: 'Deflectores',
  medium: 'Medio',
  shell: 'Tanque',
  lid: 'Tapa',
  motor: 'Motor',
  tprobe: 'Sonda T',
  phprobe: 'Sonda pH',
  inlet: 'Entrada de aire',
  outlet: 'Salida de gas',
  drain: 'Drenaje',
};

export function propAgua(T: number): PropFluido {
  const f = BD.agua.filas;
  const tc = Math.min(f[f.length - 1][0], Math.max(f[0][0], T));
  let i = 0;
  while (i < f.length - 2 && tc > f[i + 1][0]) i++;
  const a = f[i];
  const b = f[i + 1];
  const t = (tc - a[0]) / (b[0] - a[0]);
  const l = (j: number) => a[j] + (b[j] - a[j]) * t;
  const cp = l(2);
  const k = l(3);
  const mu = l(4);
  return { rho: l(1), cp, k, mu, Pr: (mu * cp) / k };
}

export function kPared(mat: string, Tc: number, kdada: number): number {
  if (mat === 'otro') return kdada;
  const matItem = BD.materiales[mat as keyof typeof BD.materiales] as MaterialItem;
  const t = matItem.kT;
  const T = Tc + 273.15;
  let i = 0;
  while (i < t.length - 2 && T > t[i + 1][0]) i++;
  const a = t[i];
  const b = t[i + 1];
  return a[1] + ((b[1] - a[1]) * (T - a[0])) / (b[0] - a[0]);
}

export function estequiometria(par: Record<string, number | string | null>): EstequiometriaResult {
  const s = SUST(par);
  const B = BD.biomasa;
  const al = Number(par.bAl ?? 1.8);
  const be = Number(par.bBe ?? 0.5);
  const de = Number(par.bDe ?? 0.2);
  const HcXg = Number(par.HcXg ?? 21.2);
  const Ms = 12.011 * s.C + 1.008 * s.H + 15.999 * s.O;
  const Mx = 12.011 + 1.008 * al + 15.999 * be + 14.007 * de;
  const Yxs = Number(par.Yxs);
  const y = (Yxs * Ms) / Mx;
  const n = de * y;
  const d = s.C - y;
  const e = (s.H + 3 * n - al * y) / 2;
  const a = (be * y + 2 * d + e - s.O) / 2;
  const dH = s.dHc + n * B.dHcNH3 + y * Mx * HcXg;
  return { y, n, d, e, a, dH, Mx, kJmolO2: -dH / a, ok: d >= 0 && e >= 0 && a > 0 };
}
