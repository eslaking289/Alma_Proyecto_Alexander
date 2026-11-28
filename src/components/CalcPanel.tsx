import type { AppMeta, CalcData } from '../types';

interface CalcPanelProps {
  calcData: CalcData | null;
  meta: AppMeta | null;
  onApplyTurns: (nReal: number) => void;
}

export function CalcPanel({ calcData, meta, onApplyTurns }: CalcPanelProps) {
  if (!calcData) {
    return (
      <div id="calc">
        <p className="hint">Calculando…</p>
      </div>
    );
  }

  if (!calcData.ok) {
    return (
      <div id="calc">
        <p className="hint">Los cálculos se muestran cuando todos los valores son válidos.</p>
        <ul className="errs">
          {(calcData.errores || []).map((msg, idx) => (
            <li key={idx}>{msg}</li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div id="calc">
      <div className="res">
        {(calcData.resCards || []).map((card, idx) => (
          <div key={idx}>
            <span>{card.label}</span>
            <b>{card.val}</b>
          </div>
        ))}
      </div>
      <p className="hint">
        Cada fila muestra la fórmula, la sustitución término a término y el resultado. ΔH negativo = reacción exotérmica; el calor liberado es −ΔH.
      </p>
      {(calcData.sections || []).map((sec, secIdx) => (
        <section key={sec.title}>
          <h4>{sec.title}</h4>
          {sec.rows.map((r, rIdx) => (
            <div className="row" key={rIdx}>
              <span className="k">{r.k}</span>
              <code className="f">
                {r.f}
                <span className="sub">{r.sub}</span>
              </code>
              <span className="v">{r.v}</span>
            </div>
          ))}
          {secIdx === 4 && (
            <>
              <p className="status" data-s={calcData.statusAttr}>
                {calcData.statusTxt}
              </p>
              <button
                className="btn"
                id="btnApply"
                type="button"
                onClick={() => onApplyTurns(calcData.Nreal || 1)}
              >
                Usar las vueltas calculadas
              </button>
              {calcData.warn && calcData.warn.length > 0 && (
                <ul className="errs">
                  {calcData.warn.map((m, wIdx) => (
                    <li key={wIdx}>{m}</li>
                  ))}
                </ul>
              )}
            </>
          )}
        </section>
      ))}
      <section>
        <h4>6. Verificaciones de congruencia</h4>
        <ul className="chk">
          {(calcData.verif || []).map((x, idx) => (
            <li key={idx} data-ok={x.ok ? 'true' : 'false'}>
              <b>{x.ok ? '✓' : '✗'}</b> {x.t} <span>{x.v}</span>
            </li>
          ))}
        </ul>
      </section>
      {meta && (
        <>
          <details>
            <summary>Base de datos local (sin internet)</summary>
            <p className="hint">
              {meta.BD.agua.fuente}. Columnas: T °C · ρ kg/m³ · cp J/(kg·K) · k W/(m·K) · μ Pa·s
            </p>
            <div className="dbt">
              {(calcData.dbAgua || []).map((rowText, idx) => (
                <code key={idx}>{rowText}</code>
              ))}
            </div>
            <p className="hint">{meta.BD.materiales.fuente}</p>
            <div className="dbt">
              {(calcData.dbMat || []).map((rowText, idx) => (
                <code key={idx}>{rowText}</code>
              ))}
            </div>
          </details>
          <details open>
            <summary>Supuestos y fuentes</summary>
            <ul className="sup">
              <li>
                Estado estacionario: el serpentín retira Qmet + Qagit + Qotros. El caldo se trata como agua a la temperatura del cultivo, mezclado; μw se evalúa a la temperatura de pared iterada y k de la pared depende de esa temperatura.
              </li>
              <li>
                Correlaciones del lado del agua de tubo recto (Gnielinski); no se aplica corrección por curvatura de la hélice y el número de Dean solo se informa.
              </li>
              <li>
                h exterior: Nu = 0,9·Re^0,62·Pr^0,33 con Re del impulsor, Doran Ec. 9.36 (±20 % sin aire; Doran advierte que no se desarrolló para fermentadores).
              </li>
              <li>
                Bombeo: potencia hidráulica estimada, no sustituye la curva de la bomba. Se omiten: cinética de Monod y OTR, balance transitorio completo, pérdidas al ambiente y evaporación.
              </li>
              <li>
                Fuentes locales: agua ({meta.BD.agua.fuente}); materiales ({meta.BD.materiales.fuente}); sustratos ({meta.BD.sustratos.fuente}); impulsores ({meta.BD.impulsores.fuente}); agitación con aire ({meta.BD.agitacion.fuente}). Los valores marcados &quot;verificar&quot; debes confirmarlos en el libro.
              </li>
              <li>En el dibujo, el color del líquido solo identifica el sustrato.</li>
            </ul>
          </details>
        </>
      )}
    </div>
  );
}
