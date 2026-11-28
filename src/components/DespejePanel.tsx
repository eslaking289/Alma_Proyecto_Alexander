import { useState } from 'react';
import { fmtSolverVal, parseDecimalInput } from '../helpers';
import type { DespejarResponse, FieldMeta, MetaOption } from '../types';

interface DespejePanelProps {
  fieldKey: string;
  fieldMeta: FieldMeta;
  metas: MetaOption[];
  defaultMetaId: string;
  par: Record<string, number | string | null>;
  onUseValue: (fieldKey: string, value: number) => void;
  onErrorToast: (msg: string) => void;
}

export function DespejePanel({
  fieldKey,
  fieldMeta,
  metas,
  defaultMetaId,
  par,
  onUseValue,
  onErrorToast,
}: DespejePanelProps) {
  const [metaId, setMetaId] = useState(defaultMetaId);
  const [targetRaw, setTargetRaw] = useState('');
  const [loRaw, setLoRaw] = useState('');
  const [hiRaw, setHiRaw] = useState('');
  const [result, setResult] = useState<DespejarResponse | null>(null);
  const [busy, setBusy] = useState(false);

  const selectedMeta = metas.find((m) => m.id === metaId) || metas[0];

  const runSolver = async () => {
    setBusy(true);
    try {
      const resp = await fetch('/api/despejar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          par,
          k: fieldKey,
          metaId,
          target: parseDecimalInput(targetRaw),
          lo: parseDecimalInput(loRaw),
          hi: parseDecimalInput(hiRaw),
        }),
      });
      const data: DespejarResponse = await resp.json();
      setResult(data);
      if (!data.ok && data.msg) {
        onErrorToast(data.msg);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="dpanel" id={`dp-${fieldKey}`}>
      <p className="hint">
        Escribe el resultado que debe cumplirse y se calcula {fieldMeta.etiqueta.toLowerCase()} con los demás datos de esta pestaña.
      </p>
      <label>
        Resultado que debe cumplirse
        <select className="dmeta" value={metaId} onChange={(e) => setMetaId(e.target.value)}>
          {metas.map((m) => (
            <option key={m.id} value={m.id}>
              {m.et} ({m.u})
            </option>
          ))}
        </select>
      </label>
      <div className="inp">
        <input
          className="dval"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          placeholder="valor"
          aria-label={`Valor objetivo para ${fieldMeta.etiqueta}`}
          value={targetRaw}
          onChange={(e) => setTargetRaw(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              void runSolver();
            }
          }}
        />
        <span className="u dunit">{selectedMeta?.u}</span>
      </div>
      <details>
        <summary>Intervalo de búsqueda (opcional)</summary>
        <div className="inp">
          <input
            className="dlo"
            type="text"
            inputMode="decimal"
            placeholder={String(fieldMeta.min)}
            aria-label="Límite inferior"
            value={loRaw}
            onChange={(e) => setLoRaw(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void runSolver();
              }
            }}
          />
          <input
            className="dhi"
            type="text"
            inputMode="decimal"
            placeholder={String(fieldMeta.max)}
            aria-label="Límite superior"
            value={hiRaw}
            onChange={(e) => setHiRaw(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void runSolver();
              }
            }}
          />
        </div>
      </details>
      <button className="btn dgo" type="button" disabled={busy} onClick={() => void runSolver()}>
        Despejar
      </button>
      <div className="dout" role="status">
        {result && !result.ok && (
          <p className="status" data-s="inconsistente">
            {result.msg}
          </p>
        )}
        {result && result.ok && typeof result.x === 'number' && typeof result.comprobado === 'number' && (
          <>
            <p className="status" data-s="coherente">
              {fieldMeta.etiqueta} = <b>{fmtSolverVal(result.x)} {fieldMeta.unidad}</b> (comprobación: {fmtSolverVal(result.comprobado)} {result.meta?.u}).
            </p>
            {result.redondeo && <p className="hint">Se redondeó hacia arriba a un número entero.</p>}
            {(result.soluciones || 0) > 1 && (
              <p className="hint">
                Hay {result.soluciones} soluciones en el intervalo; se muestra la menor. Otras cerca de: {(result.otras || []).map(fmtSolverVal).join(', ')} {fieldMeta.unidad}.
              </p>
            )}
            <button
              className="btn duse"
              type="button"
              onClick={() => onUseValue(fieldKey, Number(fmtSolverVal(result.x!)))}
            >
              Usar este valor
            </button>
          </>
        )}
      </div>
    </div>
  );
}
