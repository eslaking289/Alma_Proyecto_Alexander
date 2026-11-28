export interface FieldMeta {
  etiqueta: string;
  unidad: string;
  min: number;
  max: number;
  paso: number;
}

export interface GroupMeta {
  id: string;
  titulo: string;
  claves: string[];
}

export interface MetaOption {
  id: string;
  et: string;
  u: string;
}

export interface AppMeta {
  BD: {
    agua: { fuente: string; filas: number[][] };
    materiales: { fuente: string; [key: string]: unknown };
    sustratos: { fuente: string; [key: string]: unknown };
    impulsores: { fuente: string; [key: string]: unknown };
    agitacion: { fuente: string; [key: string]: unknown };
    metodos: Record<string, { nombre: string }>;
  };
  VALORES_ILUSTRATIVOS: Record<string, number | string | null>;
  CAMPOS: Record<string, FieldMeta>;
  GRUPOS: GroupMeta[];
  FORM: Record<string, string>;
  FSEL: Record<string, string>;
  COMPONENTES: Record<string, { nombre: string; params: string[] }>;
  ORDEN_COMPONENTES: string[];
  METAS: MetaOption[];
  NO_DESPEJABLES: string[];
  META_POR_DEFECTO: Record<string, string>;
}

export interface ValidationItem {
  campo: string;
  msg: string;
}

export interface KpiItem {
  i: number;
  label: string;
  val: string;
  unit: string;
  pct?: number;
}

export interface FlatScene {
  subColor: string;
  medium: { x: number; y: number; width: number; height: number };
  baffles: Array<{ x: number; y: number; width: number; height: number }>;
  supportD: string;
  coilD: string;
  coilSw: number;
  shaftD: string;
  impellers: Array<{ y: number; x: number; w: number; cxL: number; cxR: number }>;
  inletD: string;
  tprobeD: string;
  phprobeD: string;
  cinD: string;
  coutD: string;
  coolSw: number;
  outletD: string;
  drainD: string;
  drainKnob: { cx: number; cy: number; r: number };
  lid: { x: number; y: number; width: number; height: number };
  motor: { x: number; y: number; width: number; height: number };
  shell: { x: number; y: number; width: number; height: number };
  labels: Array<{ id: string; ax: number; ay: number; lx: number; ly: number; ld: string; text: string }>;
}

export interface CalcRow {
  k: string;
  f: string;
  sub: string;
  v: string;
}

export interface CalcVerif {
  ok: boolean;
  t: string;
  v: string;
  msg: string;
}

export interface PresetCase {
  n: string;
  p: Record<string, number | string>;
}

export interface CalcData {
  ok: boolean;
  errores?: string[];
  resCards?: Array<{ label: string; val: string }>;
  sections?: Array<{ title: string; rows: CalcRow[] }>;
  statusAttr?: string;
  statusTxt?: string;
  Nreal?: number;
  warn?: string[];
  verif?: CalcVerif[];
  dbAgua?: string[];
  dbMat?: string[];
}

export interface CalcularResponse {
  ok: boolean;
  valid: boolean;
  par: Record<string, number | string | null>;
  errores: ValidationItem[];
  avisos: ValidationItem[];
  resultados?: {
    Nreal: number;
    verif: CalcVerif[];
  };
  flatScene?: FlatScene;
  subColor?: string;
  kpis?: KpiItem[];
  sysLines?: string[];
  readout?: string;
  calcData?: CalcData;
}

export interface DespejarResponse {
  ok: boolean;
  msg?: string;
  x?: number;
  comprobado?: number;
  redondeo?: boolean;
  meta?: MetaOption;
  campo?: FieldMeta;
  soluciones?: number;
  otras?: number[];
}

export interface EstadoResponse {
  meta: AppMeta;
  inicial: CalcularResponse;
}
