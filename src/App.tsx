import { useCallback, useEffect, useRef, useState } from 'react';
import { CalcPanel } from './components/CalcPanel';
import { DespejePanel } from './components/DespejePanel';
import { FlatSchematic } from './components/FlatSchematic';
import { computeAppState, getAppMeta } from './engine/render';
import { fmtInputVal, parseDecimalInput } from './helpers';
import type {
  AppMeta,
  CalcData,
  CalcularResponse,
  FlatScene,
  KpiItem,
  ValidationItem,
} from './types';

interface ToastItem {
  id: number;
  kind: 'bad' | 'warn';
  text: string;
}

export default function App() {
  const [meta] = useState<AppMeta>(() => getAppMeta());
  const [inputs, setInputs] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    Object.keys(meta.CAMPOS).forEach((k) => {
      init[k] = fmtInputVal(meta.VALORES_ILUSTRATIVOS[k], k);
    });
    return init;
  });
  const [par, setPar] = useState<Record<string, number | string | null>>(() => ({ ...meta.VALORES_ILUSTRATIVOS }));
  const [view, setView] = useState<'cut' | 'glass' | 'closed'>('cut');
  const [labels, setLabels] = useState(true);
  const [paused, setPaused] = useState(false);
  const [selectedPart, setSelectedPart] = useState<string | null>(null);
  const [openDespeje, setOpenDespeje] = useState<Record<string, boolean>>({});

  const initialCalc = useRef<CalcularResponse | null>(null);
  if (initialCalc.current === null) {
    initialCalc.current = computeAppState(meta.VALORES_ILUSTRATIVOS, 'N');
  }

  const [flatScene, setFlatScene] = useState<FlatScene | null>(() => initialCalc.current?.flatScene ?? null);
  const [kpis, setKpis] = useState<KpiItem[]>(() => initialCalc.current?.kpis ?? []);
  const [sysLines, setSysLines] = useState<string[]>(() => initialCalc.current?.sysLines ?? []);
  const [readout, setReadout] = useState(() => initialCalc.current?.readout ?? '');
  const [calcData, setCalcData] = useState<CalcData | null>(() => initialCalc.current?.calcData ?? null);
  const [errores, setErrores] = useState<ValidationItem[]>(() => initialCalc.current?.errores ?? []);
  const [avisos, setAvisos] = useState<ValidationItem[]>(() => initialCalc.current?.avisos ?? []);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const anchorRef = useRef<'N' | 'L'>('N');
  const shownRef = useRef<{ bad: Set<string>; warn: Set<string> }>({ bad: new Set(), warn: new Set() });
  const toastIdRef = useRef(1);
  const calcContainerRef = useRef<HTMLDivElement | null>(null);

  const pushToasts = useCallback((kind: 'bad' | 'warn', msgs: string[]) => {
    const newOnes: ToastItem[] = [];
    msgs.forEach((m) => {
      if (shownRef.current[kind].has(m)) return;
      const id = toastIdRef.current++;
      newOnes.push({
        id,
        kind,
        text: (kind === 'bad' ? 'Error: ' : 'Aviso: ') + m,
      });
    });
    shownRef.current[kind] = new Set(msgs);
    if (newOnes.length > 0) {
      setToasts((prev) => [...prev, ...newOnes].slice(-4));
      newOnes.forEach((item) => {
        window.setTimeout(() => {
          setToasts((prev) => prev.filter((t) => t.id !== item.id));
        }, kind === 'bad' ? 9000 : 12000);
      });
    }
  }, []);

  const flashToast = useCallback((kind: 'bad' | 'warn', msg: string) => {
    const id = toastIdRef.current++;
    setToasts((prev) => [...prev, { id, kind, text: (kind === 'bad' ? 'Error: ' : 'Aviso: ') + msg }].slice(-4));
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 9000);
  }, []);

  const applyComputeResult = useCallback(
    (data: CalcularResponse, editedKey?: string) => {
      setErrores(data.errores || []);
      setAvisos(data.avisos || []);
      pushToasts(
        'bad',
        (data.errores || []).map((e) => e.msg),
      );

      if (data.par) {
        setInputs((prev) => {
          const next = { ...prev };
          (['N', 'L'] as const).forEach((o) => {
            if (o !== editedKey) {
              const v = data.par[o];
              if (typeof v === 'number' && Number.isFinite(v)) {
                next[o] = fmtInputVal(v, o);
              }
            }
          });
          return next;
        });
      }

      if (data.calcData) {
        setCalcData(data.calcData);
      }

      if (!data.valid) {
        return;
      }

      if (data.flatScene) setFlatScene(data.flatScene);
      if (data.kpis) setKpis(data.kpis);
      if (data.sysLines) setSysLines(data.sysLines);
      if (data.readout) setReadout(data.readout);

      const warns = (data.resultados?.verif || [])
        .filter((x) => !x.ok && x.msg)
        .map((x) => x.msg);
      pushToasts('warn', warns);
    },
    [pushToasts],
  );

  const runCompute = useCallback(
    (nextPar: Record<string, number | string | null>, edited: string) => {
      const data = computeAppState(nextPar, edited);
      applyComputeResult(data, edited);
    },
    [applyComputeResult],
  );

  useEffect(() => {
    const isLight = window.matchMedia('(prefers-color-scheme: light)').matches;
    const theme = isLight ? 'light' : 'dark';
    document.body.className = 'iso';
    document.body.dataset.theme = theme;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', theme === 'light' ? '#ebe7de' : '#141414');
  }, []);

  const handleFieldInput = (k: string, raw: string) => {
    setInputs((prev) => ({ ...prev, [k]: raw }));
    const parsed = parseDecimalInput(raw);
    if (k === 'L') anchorRef.current = 'L';
    else if (k === 'N') anchorRef.current = 'N';
    const edited = k === 'L' || k === 'N' ? k : anchorRef.current;
    const nextPar = { ...par, [k]: parsed };
    setPar(nextPar);
    runCompute(nextPar, edited);
  };

  const handleSelectChange = (k: string, value: string) => {
    const nextPar = { ...par, [k]: value };
    setPar(nextPar);
    runCompute(nextPar, anchorRef.current);
  };

  const handleSetParametros = (patch: Record<string, number | string>) => {
    const edited = 'L' in patch && !('N' in patch) ? 'L' : 'N';
    anchorRef.current = edited;
    const nextPar = { ...par, ...patch };
    const data = computeAppState(nextPar, edited);
    setPar(data.par ?? nextPar);
    setInputs((prev) => {
      const next = { ...prev };
      Object.entries(patch).forEach(([k, v]) => {
        if (typeof v === 'number' && k in meta.CAMPOS) next[k] = fmtInputVal(v, k);
      });
      return next;
    });
    applyComputeResult(data, edited);
  };

  const handleReset = () => {
    anchorRef.current = 'N';
    const initPar = { ...meta.VALORES_ILUSTRATIVOS };
    setPar(initPar);
    const nextInputs: Record<string, string> = {};
    Object.keys(meta.CAMPOS).forEach((k) => {
      nextInputs[k] = fmtInputVal(initPar[k], k);
    });
    setInputs(nextInputs);
    runCompute(initPar, 'N');
  };

  const toggleTheme = () => {
    const next = document.body.dataset.theme === 'light' ? 'dark' : 'light';
    document.body.dataset.theme = next;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', next === 'light' ? '#ebe7de' : '#141414');
  };

  const errMap: Record<string, { kind: 'bad' | 'warn'; msg: string }> = {};
  avisos.forEach((a) => {
    if (!errMap[a.campo]) errMap[a.campo] = { kind: 'warn', msg: a.msg };
  });
  errores.forEach((e) => {
    errMap[e.campo] = { kind: 'bad', msg: e.msg };
  });

  const activeReadout =
    selectedPart && meta.COMPONENTES[selectedPart] ? meta.COMPONENTES[selectedPart].nombre : readout;

  return (
    <>
      <div id="toasts" role="alert" aria-live="assertive">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="toast"
            data-k={t.kind}
            onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
          >
            {t.text}
          </div>
        ))}
      </div>
      <div className="app">
        <header className="top">
          <div className="top-title">
            <h1>Biorreactor con serpentín helicoidal</h1>
            <p>Diseño de serpentín para fermentación aeróbica</p>
          </div>
          <div className="top-actions">
            <button className="btn" id="btnPrint" type="button" onClick={() => window.print()}>
              Imprimir
            </button>
            <button className="btn" id="btnTheme" type="button" onClick={toggleTheme}>
              Claro / oscuro
            </button>
          </div>
        </header>

        <div id="kpis">
          {kpis.length > 0 && (
            <>
              <div className="kpi" data-i="1">
                <span>{kpis[0].label}</span>
                <b>{kpis[0].val}</b>
                <i>{kpis[0].unit}</i>
              </div>
              <div className="kl">
                {kpis.slice(1).map((t) => (
                  <div
                    key={t.i}
                    className="kpi"
                    data-i={t.i}
                    style={t.i === 6 ? ({ '--v': `${(t.pct || 0).toFixed(0)}%` } as React.CSSProperties) : undefined}
                  >
                    <span>{t.label}</span>
                    <b>{t.val}</b>
                    <i>{t.unit}</i>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        <section id="sys">
          <h2>Información del sistema.</h2>
          {sysLines.map((line, idx) => (
            <p key={idx}>{line}</p>
          ))}
        </section>

        <div className="layout">
          <section className="stage">
            <figure className="iso-figure">
              <div className="iso-plate stagecard">
                <div className="iso-plate-corners" aria-hidden="true">
                  <span className="iso-plate-corner" data-corner="fig">
                    Vista del tanque
                  </span>
                  <span className="iso-plate-corner" data-corner="title">
                    Corte lateral
                  </span>
                  <span className="iso-plate-corner" data-corner="hint">
                    Toca un componente
                  </span>
                  <span className="iso-plate-corner" data-corner="readout" data-readout="">
                    {activeReadout}
                  </span>
                </div>
                <div id="fig">
                  <FlatSchematic
                    scene={flatScene}
                    view={view}
                    labels={labels}
                    paused={paused}
                    selectedPart={selectedPart}
                    onSelectPart={(id) => setSelectedPart((prev) => (prev === id ? null : id))}
                  />
                </div>
              </div>
              <figcaption className="iso-legend">
                <span className="iso-keys">
                  <span className="iso-key">
                    <svg className="iso-swatch" viewBox="0 0 16 10">
                      <path d="M1.5 5h13" style={{ stroke: 'var(--anatomy-blue)', strokeWidth: 2 }} />
                    </svg>
                    Refrigerante frío
                  </span>
                  <span className="iso-key">
                    <svg className="iso-swatch" viewBox="0 0 16 10">
                      <path d="M1.5 5h13" style={{ stroke: 'var(--anatomy-red)', strokeWidth: 2 }} />
                    </svg>
                    Medio caliente
                  </span>
                  <span className="iso-key">
                    <svg className="iso-swatch" viewBox="0 0 16 10">
                      <path d="M1.5 5h13" style={{ strokeDasharray: '3 2.5' }} />
                    </svg>
                    Calor hacia el serpentín
                  </span>
                </span>
              </figcaption>
            </figure>

            <div className="bar">
              <div className="seg" role="group" aria-label="Vista del tanque">
                {(
                  [
                    ['cut', 'Corte'],
                    ['glass', 'Transparente'],
                    ['closed', 'Cerrado'],
                  ] as const
                ).map(([v, label]) => (
                  <button
                    key={v}
                    type="button"
                    data-view={v}
                    aria-pressed={view === v ? 'true' : 'false'}
                    onClick={() => setView(v)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  className="btn"
                  id="btnLabels"
                  type="button"
                  aria-pressed={labels ? 'true' : 'false'}
                  onClick={() => setLabels((prev) => !prev)}
                >
                  Etiquetas
                </button>
                <button
                  className="btn"
                  id="btnPause"
                  type="button"
                  aria-pressed={paused ? 'true' : 'false'}
                  onClick={() => setPaused((prev) => !prev)}
                >
                  {paused ? 'Reanudar' : 'Pausar'}
                </button>
              </div>
            </div>
          </section>

          <section className="side">
            <div className="panel" data-tab="par">
              <p className="ill">
                Los valores iniciales son ilustrativos para poder dibujar el modelo. No son resultados experimentales.
              </p>
              <div id="banner" hidden={errores.length === 0}>
                {errores.length > 0 &&
                  `Hay ${errores.length} ${errores.length === 1 ? 'valor' : 'valores'} por corregir. La ilustración conserva la última configuración válida y los cálculos esperan.`}
              </div>
              <div id="form">
                {meta.GRUPOS.map((g) => (
                  <fieldset key={g.id}>
                    <legend>{g.titulo}</legend>
                    {g.claves.map((k) => {
                      const c = meta.CAMPOS[k];
                      const err = errMap[k];
                      const isExpanded = !!openDespeje[k];
                      return (
                        <div
                          key={k}
                          className={`field${err ? ` ${err.kind}` : ''}`}
                          data-k={k}
                        >
                          <label htmlFor={`n-${k}`}>{c.etiqueta}</label>
                          {meta.FORM[k] && <code className="pf">{meta.FORM[k]}</code>}
                          <div className="inp">
                            <input
                              id={`n-${k}`}
                              type="text"
                              inputMode="decimal"
                              autoComplete="off"
                              data-k={k}
                              value={inputs[k] ?? ''}
                              onChange={(e) => handleFieldInput(k, e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  calcContainerRef.current?.scrollIntoView({ behavior: 'smooth' });
                                }
                              }}
                            />
                            <span className="u">{c.unidad}</span>
                            {!meta.NO_DESPEJABLES.includes(k) && (
                              <button
                                className="dsp"
                                type="button"
                                data-d={k}
                                aria-expanded={isExpanded ? 'true' : 'false'}
                                title="Despejar este dato a partir de un resultado conocido"
                                onClick={() =>
                                  setOpenDespeje((prev) => ({ ...prev, [k]: !prev[k] }))
                                }
                              >
                                ⇄ despejar
                              </button>
                            )}
                          </div>
                          {k === 'L' && (
                            <span className="note">
                              Se calcula con L = N·√[(π·Dc)² + p²]. También puedes escribirla y se ajustan las vueltas.
                            </span>
                          )}
                          {k === 'Vw' && (
                            <span className="note">
                              Volumen de trabajo; el nivel de líquido sale de Vw y Di.
                            </span>
                          )}
                          <div className="err" id={`e-${k}`} role="alert" data-kind={err?.kind}>
                            {err?.msg || ''}
                          </div>
                          {isExpanded && (
                            <DespejePanel
                              fieldKey={k}
                              fieldMeta={c}
                              metas={meta.METAS}
                              defaultMetaId={meta.META_POR_DEFECTO[k] || 'Q'}
                              par={par}
                              onUseValue={(fk, val) => handleSetParametros({ [fk]: val })}
                              onErrorToast={(msg) => flashToast('bad', msg)}
                            />
                          )}
                        </div>
                      );
                    })}
                  </fieldset>
                ))}
                <fieldset>
                  <legend>Materiales y método</legend>
                  {(
                    [
                      ['sustrato', 'Sustrato', meta.BD.sustratos],
                      ['impulsor', 'Tipo de impulsor', meta.BD.impulsores],
                      ['material', 'Material de la pared', meta.BD.materiales],
                      ['metodo', 'Método de calor metabólico', meta.BD.metodos],
                    ] as const
                  ).map(([k, label, obj]) => (
                    <div className="field" key={k}>
                      <label htmlFor={`s-${k}`}>{label}</label>
                      {meta.FSEL[k] && <code className="pf">{meta.FSEL[k]}</code>}
                      <div className="inp">
                        <select
                          id={`s-${k}`}
                          data-s={k}
                          value={String(par[k] ?? '')}
                          onChange={(e) => handleSelectChange(k, e.target.value)}
                        >
                          {Object.entries(obj)
                            .filter(([id]) => id !== 'fuente' && id !== 'estado')
                            .map(([id, item]) => (
                              <option key={id} value={id}>
                                {(item as { nombre: string }).nombre}
                              </option>
                            ))}
                        </select>
                      </div>
                    </div>
                  ))}
                </fieldset>
                <button
                  className="btn"
                  id="btnCalc"
                  type="button"
                  onClick={() => calcContainerRef.current?.scrollIntoView({ behavior: 'smooth' })}
                >
                  Calcular
                </button>
              </div>
              <button className="btn" id="btnReset" type="button" onClick={handleReset}>
                Restablecer valores ilustrativos
              </button>
            </div>

            <div className="panel" data-tab="calc" ref={calcContainerRef}>
              <CalcPanel
                calcData={calcData}
                meta={meta}
                par={par}
                onApplyTurns={(nReal) => handleSetParametros({ N: Math.min(400, Math.max(1, nReal)) })}
                onLoadPreset={(presetParams) =>
                  handleSetParametros({ ...meta.VALORES_ILUSTRATIVOS, ...presetParams, L: 0 } as Record<string, number | string>)
                }
              />
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
