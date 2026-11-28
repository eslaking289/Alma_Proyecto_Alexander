import { useMemo, useState } from 'react';
import { calcular, doranPar, PRESETS, PUB } from '../engine/calculos';

interface VerificacionPanelProps {
  onLoadPreset: (presetParams: Record<string, number | string>) => void;
}

function sig4(x: number): string {
  if (!Number.isFinite(x)) return '—';
  const n = Number(Number(x).toPrecision(4));
  return String(n);
}

export function VerificacionPanel({ onLoadPreset }: VerificacionPanelProps) {
  const [presetIndex, setPresetIndex] = useState(0);

  const doranRows = useMemo(() => {
    const r = calcular(doranPar(), { sinGeom: true });
    return PUB.map(([id, et, u, pub, fn]) => {
      const val = r.ok ? fn(r) : NaN;
      const diffPct = ((val - pub) / pub) * 100;
      const tone =
        !Number.isFinite(diffPct)
          ? 'var(--anatomy-muted)'
          : Math.abs(diffPct) < 10
            ? 'var(--anatomy-green, #2fa36b)'
            : Math.abs(diffPct) < 25
              ? '#d9a441'
              : 'var(--anatomy-red, #e5533d)';
      return { id, et, u, pub, val, diffPct, tone };
    });
  }, []);

  const handleLoad = () => {
    const preset = PRESETS[presetIndex];
    if (!preset) return;
    onLoadPreset(preset.p);
  };

  return (
    <div id="ver">
      <h4>Verificación: Problema 9.13 (Doran, 2013)</h4>
      <p className="hint">
        Se calcula siempre con los datos del enunciado, sin tocar tus parámetros. Los valores publicados se tomaron del libro de referencia; diferencias por tablas de agua, constantes de h exterior y correlaciones son esperables.
      </p>
      <table className="vt">
        <thead>
          <tr>
            <th>Magnitud</th>
            <th>Publicado</th>
            <th>Calculado</th>
            <th>Diferencia</th>
          </tr>
        </thead>
        <tbody>
          {doranRows.map((row) => (
            <tr key={row.id}>
              <td>
                {row.et} ({row.u})
              </td>
              <td>{row.pub}</td>
              <td>{sig4(row.val)}</td>
              <td style={{ color: row.tone, fontWeight: 600 }}>
                {Number.isFinite(row.diffPct)
                  ? `${row.diffPct > 0 ? '+' : ''}${row.diffPct.toFixed(1)} %`
                  : '—'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h4 style={{ marginTop: 16 }}>Casos precargados</h4>
      <div className="vrow">
        <select
          id="pK"
          aria-label="Seleccionar caso precargado"
          value={presetIndex}
          onChange={(e) => setPresetIndex(Number(e.target.value))}
        >
          {PRESETS.map((preset, idx) => (
            <option key={preset.n} value={idx}>
              {preset.n}
            </option>
          ))}
        </select>
        <button className="btn btn-acc" id="btnPre" type="button" onClick={handleLoad}>
          Cargar en el panel
        </button>
      </div>
    </div>
  );
}
