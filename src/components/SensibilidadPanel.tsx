import { useMemo, useState } from 'react';
import { calcular, SENS_KEYS, type ParamMap } from '../engine/calculos';
import { CAMPOS } from '../engine/datos';
import { parseDecimalInput } from '../helpers';

interface SensibilidadPanelProps {
  par: ParamMap;
}

function sig4(x: number): string {
  if (!Number.isFinite(x)) return '—';
  const n = Number(Number(x).toPrecision(4));
  return String(n);
}

function defaultRange(par: ParamMap, key: string): { min: string; max: string } {
  const c = Number(par[key] ?? 0);
  if (key === 'Tin') {
    const tout = Number(par.Tout ?? 20);
    const lo = c - 8;
    const hi = Math.min(c + 8, tout - 0.5);
    return { min: sig4(lo), max: sig4(hi > lo ? hi : lo + 1) };
  }
  const lo = c > 0 ? c * 0.5 : 0;
  const hi = c > 0 ? c * 1.5 : 10;
  return { min: sig4(lo), max: sig4(hi > lo ? hi : lo + 1) };
}

export function SensibilidadPanel({ par }: SensibilidadPanelProps) {
  const [sensKey, setSensKey] = useState<string>('rpm');
  const [minStr, setMinStr] = useState<string>(() => defaultRange(par, 'rpm').min);
  const [maxStr, setMaxStr] = useState<string>(() => defaultRange(par, 'rpm').max);

  const handleKeyChange = (nextKey: string) => {
    setSensKey(nextKey);
    const r = defaultRange(par, nextKey);
    setMinStr(r.min);
    setMaxStr(r.max);
  };

  const chart = useMemo(() => {
    const lo = parseDecimalInput(minStr);
    const hi = parseDecimalInput(maxStr);
    if (lo === null || hi === null || !(hi > lo)) {
      return { validRange: false as const, hasPoints: false as const };
    }

    const xs: number[] = [];
    const A: number[] = [];
    const U: number[] = [];

    for (let i = 0; i <= 24; i++) {
      const x = lo + ((hi - lo) * i) / 24;
      const r = calcular({ ...par, [sensKey]: x }, { sinGeom: true });
      xs.push(x);
      A.push(r.ok && typeof r.Areq === 'number' ? r.Areq : NaN);
      U.push(r.ok && typeof r.U === 'number' ? r.U : NaN);
    }

    const finiteA = A.filter(Number.isFinite);
    const finiteU = U.filter(Number.isFinite);
    if (!finiteA.length || !finiteU.length) {
      return { validRange: true as const, hasPoints: false as const };
    }

    const W = 520;
    const H = 260;
    const m = { l: 52, r: 52, t: 12, b: 40 };
    const pw = W - m.l - m.r;
    const ph = H - m.t - m.b;

    const ext = (arr: number[]): [number, number] => {
      const v = arr.filter(Number.isFinite);
      let l = Math.min(...v);
      let h = Math.max(...v);
      if (h - l < 1e-9 * Math.max(1, Math.abs(h))) {
        l -= 1;
        h += 1;
      }
      const d = (h - l) * 0.08;
      return [l - d, h + d];
    };

    const [a0, a1] = ext(A);
    const [u0, u1] = ext(U);
    const X = (v: number) => m.l + ((v - lo) / (hi - lo)) * pw;
    const YA = (v: number) => m.t + ph - ((v - a0) / (a1 - a0)) * ph;
    const YU = (v: number) => m.t + ph - ((v - u0) / (u1 - u0)) * ph;

    const buildPath = (arr: number[], Y: (v: number) => number) => {
      let d = '';
      let on = false;
      arr.forEach((v, idx) => {
        if (!Number.isFinite(v)) {
          on = false;
          return;
        }
        d += `${on ? 'L' : 'M'}${X(xs[idx]).toFixed(1)} ${Y(v).toFixed(1)}`;
        on = true;
      });
      return d;
    };

    const ticks = Array.from({ length: 6 }, (_, i) => ({
      i,
      y: m.t + (ph * i) / 5,
      x: m.l + (pw * i) / 5,
      leftLabel: sig4(a1 - ((a1 - a0) * i) / 5),
      rightLabel: sig4(u1 - ((u1 - u0) * i) / 5),
      bottomLabel: sig4(lo + ((hi - lo) * i) / 5),
    }));

    return {
      validRange: true as const,
      hasPoints: true as const,
      W,
      H,
      m,
      pw,
      ph,
      pathA: buildPath(A, YA),
      pathU: buildPath(U, YU),
      ticks,
    };
  }, [par, sensKey, minStr, maxStr]);

  const field = CAMPOS[sensKey];

  return (
    <div id="sens">
      <p className="hint">
        Efecto de una variable sobre el área requerida y U. Las demás se mantienen en los valores del panel Parámetros.
      </p>
      <div className="vrow">
        <label className="vrow-field">
          <span>Variable</span>
          <select id="sK" value={sensKey} onChange={(e) => handleKeyChange(e.target.value)}>
            {SENS_KEYS.map((k) => (
              <option key={k} value={k}>
                {CAMPOS[k].etiqueta} ({CAMPOS[k].unidad})
              </option>
            ))}
          </select>
        </label>
        <label className="vrow-bound">
          <span>mín</span>
          <input
            id="sMin"
            type="text"
            inputMode="decimal"
            size={7}
            value={minStr}
            onChange={(e) => setMinStr(e.target.value)}
          />
        </label>
        <label className="vrow-bound">
          <span>máx</span>
          <input
            id="sMax"
            type="text"
            inputMode="decimal"
            size={7}
            value={maxStr}
            onChange={(e) => setMaxStr(e.target.value)}
          />
        </label>
      </div>
      <div id="sChart">
        {!chart.validRange ? (
          <p className="hint">Escribe un rango válido (máx &gt; mín).</p>
        ) : !chart.hasPoints ? (
          <p className="hint">Sin resultados válidos en ese rango.</p>
        ) : (
          <>
            <svg viewBox={`0 0 ${chart.W} ${chart.H}`} className="sens-svg" role="img" aria-label={`Gráfica de sensibilidad para ${field.etiqueta}`}>
              {chart.ticks.map((t) => (
                <g key={t.i}>
                  <line
                    x1={chart.m.l}
                    x2={chart.m.l + chart.pw}
                    y1={t.y}
                    y2={t.y}
                    stroke="currentColor"
                    opacity={0.15}
                  />
                  <text x={chart.m.l - 6} y={t.y + 4} textAnchor="end" fontSize="11" fill="currentColor">
                    {t.leftLabel}
                  </text>
                  <text x={chart.m.l + chart.pw + 6} y={t.y + 4} fontSize="11" fill="currentColor" opacity={0.7}>
                    {t.rightLabel}
                  </text>
                  <text x={t.x} y={chart.H - chart.m.b + 16} textAnchor="middle" fontSize="11" fill="currentColor">
                    {t.bottomLabel}
                  </text>
                </g>
              ))}
              <path d={chart.pathA} fill="none" stroke="var(--anatomy-blue, #2f80ed)" strokeWidth={2.2} />
              <path d={chart.pathU} fill="none" stroke="var(--anatomy-red, #e5533d)" strokeWidth={2.2} />
              <text x={chart.m.l + chart.pw / 2} y={chart.H - 4} textAnchor="middle" fontSize="12" fill="currentColor">
                {field.etiqueta} ({field.unidad})
              </text>
            </svg>
            <p className="hint">
              <b style={{ color: 'var(--anatomy-blue, #2f80ed)' }}>━</b> Área requerida (m², eje izq.) ·{' '}
              <b style={{ color: 'var(--anatomy-red, #e5533d)' }}>━</b> U (W/m²·K, eje der.). Los huecos son combinaciones inválidas.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
