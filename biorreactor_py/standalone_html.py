"""HTML autocontenido servido directamente por el servidor Python standalone."""

STANDALONE_HTML = r"""<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Biorreactor con serpentín helicoidal · REDS</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;700&family=JetBrains+Mono&family=Space+Mono&family=Instrument+Sans:wght@300;400&family=Courier+Prime:wght@400;700&display=swap" rel="stylesheet">
<style>
.iso{
  --anatomy-page:#141414;--anatomy-card:#1a1a1a;--anatomy-text:#b5b5b5;--anatomy-strong:#f2efe8;--anatomy-muted:#7a7a7a;
  --anatomy-paper:var(--anatomy-card);--anatomy-face:color-mix(in srgb,var(--anatomy-card),#fff 5%);--anatomy-top:color-mix(in srgb,var(--anatomy-card),#fff 7%);
  --anatomy-hi:#f2efe8;--anatomy-mid:#8a8a8a;--anatomy-lo:#5a5a5a;--anatomy-faint:#2e2e2e;--anatomy-lit:#ffffff;
  --anatomy-red:#ff6b6b;--anatomy-green:#6be0a0;--anatomy-blue:#6b9bff;
  --anatomy-weight:.6px;--anatomy-mono:"JetBrains Mono",ui-monospace,monospace;
  --acc:#ee7d6f;--st:#f2efe8;--fillp:transparent;--sw:1.1;--cold:#ee7d6f;--liqo:.16;--flow:#fff;--mono:"JetBrains Mono",ui-monospace,monospace;
}
.iso[data-theme="light"]{
  --anatomy-page:#ebe7de;--anatomy-card:#f4f1ea;--anatomy-text:#4a4a4a;--anatomy-strong:#151515;--anatomy-muted:#8a867c;
  --anatomy-hi:#151515;--anatomy-mid:#6e6a60;--anatomy-lo:#b5b0a3;--anatomy-faint:#d9d4c6;--anatomy-lit:#000000;
  --anatomy-red:#e5484d;--anatomy-green:#30a46c;--anatomy-blue:#3e63dd;
  --acc:#d8483a;--st:#151515;--cold:#d8483a;--flow:#d8483a;
}
*{box-sizing:border-box}
html{color-scheme:dark}body[data-theme="light"]{color-scheme:light}
body{margin:0;background:var(--anatomy-page);color:var(--anatomy-text);font:14px/1.5 "Space Grotesk","Helvetica Neue",Arial,sans-serif;-webkit-font-smoothing:antialiased;-webkit-tap-highlight-color:transparent}
button{font:inherit;color:inherit}
.app{max-width:1360px;margin:0 auto;padding:10px 12px 40px}
.top{display:grid;grid-template-columns:1fr auto 1fr;gap:12px;align-items:center;margin:6px 0 12px;padding:0}
.top::before{content:"";height:14px;width:60%;background:repeating-linear-gradient(90deg,var(--acc) 0 9px,transparent 9px 13px)}
.top>div{border:1.5px solid var(--anatomy-strong);border-radius:999px;padding:6px 28px;text-align:center}
.top h1{font-size:13px;margin:0;color:var(--anatomy-strong);font-weight:600;letter-spacing:.08em;text-transform:uppercase;font-family:var(--mono)}
.top p{margin:0;font-size:10px;color:var(--anatomy-muted);text-transform:uppercase;letter-spacing:.12em}
.top .btn{justify-self:end}
.btn{background:transparent;border:1px solid var(--anatomy-strong);border-radius:0;padding:7px 11px;min-height:36px;cursor:pointer;font-size:10.5px;font-family:var(--mono);text-transform:uppercase;letter-spacing:.08em}
.btn[aria-pressed="true"]{border-color:var(--acc);color:var(--anatomy-strong)}
.layout{display:block}.layout>*{min-width:0}
.iso-figure{margin:0}
.iso-plate{position:relative;border:1px solid var(--anatomy-strong);border-radius:0;background:transparent;box-shadow:none;margin:0}
.iso-plate.stagecard{padding:40px 6px 44px}
.iso-plate-corners{position:absolute;inset:14px 14px;pointer-events:none}
.iso-plate-corner{position:absolute;color:var(--anatomy-muted);font-family:var(--mono);font-size:10.5px;line-height:1;letter-spacing:.08em;text-transform:uppercase;white-space:nowrap}
.iso-plate-corner[data-corner="fig"]{top:0;left:0;color:var(--anatomy-text)}
.iso-plate-corner[data-corner="title"]{top:0;right:0;color:var(--acc)}
.iso-plate-corner[data-corner="hint"]{bottom:0;left:0}
.iso-plate-corner[data-corner="readout"]{right:0;bottom:0;color:var(--anatomy-text);font-variant-numeric:tabular-nums}
#fig{touch-action:manipulation}
.flat{display:block;width:100%;height:auto;max-height:80vh}
.flat [data-part]{cursor:pointer}
.flat .ln{fill:none;stroke:var(--st);stroke-width:var(--sw);stroke-linecap:round;stroke-linejoin:round}
.flat .sl{fill:var(--fillp);stroke:var(--st);stroke-width:var(--sw);stroke-linejoin:round}
.flat .shell{fill:none;stroke:var(--st);stroke-width:calc(var(--sw) * 1.6);pointer-events:stroke}
.flat[data-view="glass"] .shell{fill:color-mix(in srgb,var(--st),transparent 90%)}
.flat[data-view="closed"] .shell{fill:var(--anatomy-card)}
.flat[data-view="closed"] .in{pointer-events:none}
.flat .liq{fill:var(--sub);opacity:var(--liqo);stroke:none}
.flat .coil{fill:none;stroke:var(--cold);stroke-linecap:round;stroke-linejoin:round}
.flat .fl{fill:none;stroke:var(--flow);stroke-width:1.2;stroke-dasharray:2 9;stroke-linecap:round;pointer-events:none;animation:fdash 1.6s linear infinite}
@keyframes fdash{to{stroke-dashoffset:-11}}
.flat.paused *{animation-play-state:paused}
.flat .lb{font:10px var(--mono,ui-monospace,monospace);fill:var(--anatomy-text);letter-spacing:.03em;pointer-events:bounding-box}
.flat .ld,.flat .lbs circle{fill:none;stroke:var(--anatomy-mid);stroke-width:.6;pointer-events:none}
.flat.nolab .lbs{display:none}
.flat [data-part].sel,.flat [data-part].sel *{stroke:var(--acc)!important}
.flat text.sel{fill:var(--acc);stroke:none!important;font-weight:700}
.iso-legend{display:grid;gap:8px;margin-top:12px;color:var(--anatomy-muted);font-size:13px;line-height:1.55}
.iso-keys{display:flex;flex-wrap:wrap;gap:6px 18px}
.iso-key{display:inline-flex;align-items:center;gap:7px}
.iso-swatch{width:16px;height:10px;flex:none;overflow:visible}
.iso-swatch path{fill:none;stroke:var(--anatomy-hi);stroke-width:1;vector-effect:non-scaling-stroke;stroke-linejoin:round;stroke-linecap:round}
.bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;margin-top:10px}
.seg{display:inline-flex;border:1px solid var(--anatomy-strong);border-radius:0;overflow:hidden}
.seg button{background:transparent;border:0;padding:7px 11px;min-height:36px;cursor:pointer;font-family:var(--mono);text-transform:uppercase;letter-spacing:.08em;font-size:10.5px}
.seg button+button{border-left:1px solid var(--anatomy-strong)}
.seg button[aria-pressed="true"]{background:var(--anatomy-faint);color:var(--anatomy-strong)}
#kpis{display:flex;flex-direction:column;gap:8px;margin:0}
.kpi{border:1px solid var(--anatomy-strong);padding:10px 12px;flex:1}
.kpi span,.kpi i{display:block;font-style:normal;font-family:var(--mono);text-transform:uppercase;letter-spacing:.08em;font-size:10.5px}
.kpi b{font:700 30px/1.15 Arial,sans-serif;display:block;color:var(--anatomy-strong)}
.kpi[data-i="1"]{background:var(--acc)}.kpi[data-i="1"] *{color:#141414}
.kpi[data-i="6"]::after{content:"";display:block;height:10px;margin-top:6px;border:1px solid var(--anatomy-strong);background:linear-gradient(90deg,var(--acc) var(--v,0%),transparent 0)}
.panel,#sys{border:1px solid var(--anatomy-strong);border-radius:0;box-shadow:none;margin:0;padding:14px;background:transparent}
.panel{overflow:auto}
.panel[data-tab="par"]::before{content:"Parámetros"}
.panel[data-tab="calc"]::before{content:"Cálculos"}
.panel::before{display:block;color:var(--anatomy-muted);margin-bottom:8px;font-family:var(--mono);text-transform:uppercase;letter-spacing:.08em;font-size:10.5px}
.panel .field label{display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center;font-size:13px;color:var(--anatomy-strong);margin-bottom:4px}
#sys{display:block;border-color:var(--acc)}
#sys h2{color:var(--acc);font:700 32px/1 Arial,sans-serif;margin:0 0 12px}
#sys p{font:11px var(--mono);margin:3px 0}
.side{display:block}
.ill{border-left:2px solid var(--acc);padding:4px 10px;margin:0 0 12px;font-size:12.5px;color:var(--anatomy-muted)}
#banner{border:1px solid var(--anatomy-red);color:var(--anatomy-red);border-radius:0;padding:8px 10px;margin-bottom:12px;font-size:13px}
fieldset{border:1px solid var(--anatomy-strong);border-radius:0;margin:0 0 14px;padding:6px 12px 12px;min-width:0}
legend{padding:0 6px;font-family:var(--mono);text-transform:uppercase;letter-spacing:.08em;font-size:10.5px;color:var(--anatomy-muted)}
.field{padding:8px 0;border-bottom:1px solid var(--anatomy-faint)}.field:last-child{border-bottom:0}
.pf{display:block;font-size:11.5px;opacity:.75;margin:-1px 0 5px;line-height:1.4;white-space:normal}
.inp{display:flex;align-items:center;gap:8px}
.inp input{flex:1;min-width:0;background:var(--anatomy-card);color:var(--anatomy-strong);border:1px solid var(--anatomy-strong);border-radius:0;padding:8px 10px;min-height:40px;font:inherit;font-variant-numeric:tabular-nums}
.inp input:focus{outline:2px solid var(--acc);outline-offset:1px}
select{width:100%;padding:8px;background:var(--anatomy-card);color:var(--anatomy-strong);border:1px solid var(--anatomy-strong);border-radius:0;font:inherit}
.u{font-size:12px;color:var(--anatomy-muted);min-width:64px}
.note{display:block;font-size:12px;color:var(--anatomy-muted);margin-top:2px}
.err{font-size:12.5px;margin-top:3px}.err:empty{display:none}.err[data-kind="bad"]{color:var(--anatomy-red)}.err[data-kind="warn"]{color:var(--acc)}
.field.bad .inp input{border-color:var(--anatomy-red)}.field.warn .inp input{border-color:var(--acc)}
.dsp{margin-left:8px;background:transparent;border:1px solid var(--anatomy-faint);border-radius:0;color:var(--acc);font-size:11.5px;padding:3px 7px;cursor:pointer;white-space:nowrap}
.dsp[aria-expanded="true"]{background:var(--acc);color:var(--anatomy-page)}
.dpanel{margin:6px 0 2px;padding:8px 10px;border:1px dashed var(--anatomy-strong);border-radius:0;font-size:12.5px}
.dpanel label{display:block;margin-bottom:6px}.dpanel select{width:100%;margin-top:3px}.dpanel .inp{display:flex;gap:6px;margin-bottom:6px}.dpanel .btn{margin-top:4px}
#btnCalc{width:100%;margin-top:12px;padding:12px;font-weight:600}
.res{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-bottom:12px}
.res div{border:1px solid var(--anatomy-mid);padding:8px 10px}
.res span{display:block;font-size:.85em;color:var(--anatomy-muted)}
.res b{display:block;font-size:1.2em;color:var(--anatomy-strong);font-variant-numeric:tabular-nums}
.hint,.muted{color:var(--anatomy-muted)}
#calc h4{margin:16px 0 6px;font-size:12px;text-transform:uppercase;letter-spacing:.08em;color:var(--anatomy-muted);font-weight:600}
.row{display:grid;grid-template-columns:1fr auto;gap:2px 10px;padding:8px 0;border-bottom:1px solid var(--anatomy-faint)}
.row .k{color:var(--anatomy-strong)}.row .v{text-align:right;font-variant-numeric:tabular-nums;color:var(--anatomy-strong);font-weight:600}
.row .f{grid-column:1/-1;font:11.5px var(--mono);color:var(--anatomy-muted)}
.sub{display:block;margin-top:2px;opacity:.85;font-size:.92em;white-space:normal}
.status{margin:10px 0 0;padding:8px 10px;border-radius:0;border:1px solid var(--anatomy-strong)}
.status[data-s="coherente"]{border-color:var(--anatomy-green)}.status[data-s="revisar"]{border-color:var(--acc)}.status[data-s="inconsistente"]{border-color:var(--anatomy-red)}
.chk{list-style:none;padding:0;margin:6px 0}.chk li{padding:4px 0;font-size:13px}.chk li[data-ok="true"] b{color:#4caf7d}.chk li[data-ok="false"] b{color:var(--anatomy-red)}.chk span{opacity:.75;margin-left:6px}
.dbt{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12px;margin-bottom:8px}
details{margin-top:16px}summary{cursor:pointer;font-weight:600;color:var(--anatomy-strong)}
.sup{padding-left:18px;color:var(--anatomy-text)}.sup li{margin:5px 0}
.errs{padding-left:18px;color:var(--anatomy-red)}
#toasts{position:fixed;right:14px;bottom:14px;display:flex;flex-direction:column;gap:8px;z-index:50;max-width:min(380px,calc(100vw - 28px))}
.toast{background:var(--bg,#1b1f24);color:var(--fg,#e8e8e8);border:1px solid var(--anatomy-red);border-left-width:5px;border-radius:0;padding:10px 12px;font-size:13px;box-shadow:0 4px 18px rgba(0,0,0,.35);cursor:pointer}
.toast[data-k="warn"]{border-color:var(--acc)}
@media(min-width:980px){
  .app{display:grid;gap:10px;grid-template-columns:1.35fr .7fr 1.2fr;grid-template-areas:"top top top" "stage kpis par" "calc calc sys"}
  .layout,.side{display:contents}
  .top{grid-area:top}.stage{grid-area:stage}#kpis{grid-area:kpis}#sys{grid-area:sys}
  .panel[data-tab="par"]{grid-area:par;contain:size}.panel[data-tab="calc"]{grid-area:calc;max-height:380px}
}
@media(max-width:700px){.top{display:flex;flex-wrap:wrap}.top::before{display:none}.app>*{margin-bottom:10px}.inp{flex-wrap:wrap}.inp input{min-width:100px}.u{min-width:0}.dsp{margin-left:0}}
@media(prefers-reduced-motion:reduce){.flat .fl{animation:none}}
</style>
</head>
<body class="iso" data-theme="dark">
<div id="toasts" role="alert" aria-live="assertive"></div>
<div class="app">
  <header class="top">
    <div>
      <h1>Biorreactor con serpentín helicoidal</h1>
      <p>Diseño de serpentín para fermentación aeróbica</p>
    </div>
    <button class="btn" id="btnTheme" type="button">Claro / oscuro</button>
  </header>
  <div id="kpis"></div>
  <section id="sys"></section>
  <div class="layout">
    <section class="stage">
      <figure class="iso-figure">
        <div class="iso-plate stagecard">
          <div class="iso-plate-corners" aria-hidden="true">
            <span class="iso-plate-corner" data-corner="fig">Vista del tanque</span>
            <span class="iso-plate-corner" data-corner="title">Corte lateral</span>
            <span class="iso-plate-corner" data-corner="hint">Toca un componente</span>
            <span class="iso-plate-corner" data-corner="readout" data-readout></span>
          </div>
          <div id="fig">
            <svg id="flat" class="flat" viewBox="0 0 470 480" role="img" aria-label="Esquema lateral del biorreactor con serpentín helicoidal" data-view="cut"></svg>
          </div>
        </div>
        <figcaption class="iso-legend">
          <span class="iso-keys">
            <span class="iso-key"><svg class="iso-swatch" viewBox="0 0 16 10"><path d="M1.5 5h13" style="stroke:var(--anatomy-blue);stroke-width:2"/></svg>Refrigerante frío</span>
            <span class="iso-key"><svg class="iso-swatch" viewBox="0 0 16 10"><path d="M1.5 5h13" style="stroke:var(--anatomy-red);stroke-width:2"/></svg>Medio caliente</span>
            <span class="iso-key"><svg class="iso-swatch" viewBox="0 0 16 10"><path d="M1.5 5h13" style="stroke-dasharray:3 2.5"/></svg>Calor hacia el serpentín</span>
          </span>
        </figcaption>
      </figure>
      <div class="bar">
        <div class="seg" role="group" aria-label="Vista del tanque">
          <button type="button" data-view="cut" aria-pressed="true">Corte</button>
          <button type="button" data-view="glass" aria-pressed="false">Transparente</button>
          <button type="button" data-view="closed" aria-pressed="false">Cerrado</button>
        </div>
        <div style="display:flex;gap:8px">
          <button class="btn" id="btnLabels" type="button" aria-pressed="true">Etiquetas</button>
          <button class="btn" id="btnPause" type="button" aria-pressed="false">Pausar</button>
        </div>
      </div>
    </section>
    <section class="side">
      <div class="panel" data-tab="par">
        <p class="ill">Los valores iniciales son ilustrativos para poder dibujar el modelo. No son resultados experimentales.</p>
        <div id="banner" hidden></div>
        <div id="form"></div>
        <button class="btn" id="btnReset" type="button">Restablecer valores ilustrativos</button>
      </div>
      <div class="panel" data-tab="calc">
        <div id="calc"></div>
      </div>
    </section>
  </div>
</div>
<script type="module">
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

let meta = null;
const state = {
  par: {},
  goodPar: {},
  anchor: "N",
  edited: "N",
  view: "cut",
  labels: true,
  paused: false,
  sel: null,
  readout: "",
  invalid: false,
};
const shown = { bad: new Set(), warn: new Set() };

function notify(kind, list) {
  const box = $("#toasts");
  list.forEach((m) => {
    if (shown[kind].has(m)) return;
    const t = document.createElement("div");
    t.className = "toast";
    t.dataset.k = kind;
    t.textContent = (kind === "bad" ? "Error: " : "Aviso: ") + m;
    t.addEventListener("click", () => t.remove());
    box.appendChild(t);
    setTimeout(() => t.remove(), kind === "bad" ? 9000 : 12000);
    while (box.children.length > 4) box.firstChild.remove();
  });
  shown[kind] = new Set(list);
}

const fmtIn = (v, k) => (typeof v === "number" && Number.isFinite(v) ? String(Math.round(v * (k === "N" ? 100 : 1000)) / (k === "N" ? 100 : 1000)) : "");

function buildForm() {
  const { CAMPOS, GRUPOS, FORM, FSEL, BD, NO_DESPEJABLES } = meta;
  const groupsHtml = GRUPOS.map((g) => `<fieldset><legend>${g.titulo}</legend>${g.claves.map((k) => {
    const c = CAMPOS[k];
    const note = k === "L"
      ? `<span class="note">Se calcula con L = N·√[(π·Dc)² + p²]. También puedes escribirla y se ajustan las vueltas.</span>`
      : k === "Vw"
      ? `<span class="note">Volumen de trabajo; el nivel de líquido sale de Vw y Di.</span>`
      : "";
    return `<div class="field" data-k="${k}"><label for="n-${k}">${c.etiqueta}</label>${FORM[k] ? `<code class="pf">${FORM[k]}</code>` : ""}<div class="inp"><input id="n-${k}" type="text" inputmode="decimal" autocomplete="off" value="${fmtIn(state.par[k], k)}" data-k="${k}"><span class="u">${c.unidad}</span>${NO_DESPEJABLES.includes(k) ? "" : `<button class="dsp" type="button" data-d="${k}" aria-expanded="false" title="Despejar este dato a partir de un resultado conocido">⇄ despejar</button>`}</div>${note}<div class="err" id="e-${k}" role="alert"></div><div class="dpanel" id="dp-${k}" hidden></div></div>`;
  }).join("")}</fieldset>`).join("");

  const sel = (k, et, o) => `<div class="field"><label for="s-${k}">${et}</label>${FSEL[k] ? `<code class="pf">${FSEL[k]}</code>` : ""}<div class="inp"><select id="s-${k}" data-s="${k}">${Object.entries(o).filter(([id]) => id !== "fuente" && id !== "estado").map(([id, x]) => `<option value="${id}"${state.par[k] === id ? " selected" : ""}>${x.nombre}</option>`).join("")}</select></div></div>`;
  const selectsHtml = `<fieldset><legend>Materiales y método</legend>${sel("sustrato", "Sustrato", BD.sustratos)}${sel("impulsor", "Tipo de impulsor", BD.impulsores)}${sel("material", "Material de la pared", BD.materiales)}${sel("metodo", "Método de calor metabólico", BD.metodos)}</fieldset>`;

  $("#form").innerHTML = groupsHtml + selectsHtml + '<button class="btn" id="btnCalc" type="button">Calcular</button>';
  $$("#form input[type=text][data-k]").forEach((i) => i.addEventListener("input", () => onType(i.dataset.k, i.value)));
}

let timer = 0;
function onType(k, raw) {
  const txt = String(raw).trim().replace(",", ".");
  const v = txt === "" ? null : Number(txt);
  state.par[k] = Number.isFinite(v) ? v : null;
  if (k === "L") state.anchor = "L";
  else if (k === "N") state.anchor = "N";
  state.edited = k === "L" || k === "N" ? k : state.anchor;
  clearTimeout(timer);
  timer = setTimeout(syncAndCompute, 50);
}

async function syncAndCompute() {
  const resp = await fetch("/api/calcular", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ par: state.par, edited: state.edited, sel: state.sel }),
  });
  const data = await resp.json();
  applyResult(data);
}

function applyResult(data) {
  if (data.par) {
    for (const o of ["N", "L"]) {
      if (data.par[o] !== null && Number.isFinite(data.par[o])) {
        const inp = $(`#n-${o}`);
        if (inp && document.activeElement !== inp) inp.value = fmtIn(data.par[o], o);
        state.par[o] = data.par[o];
      }
    }
  }
  $$(".err").forEach((e) => (e.textContent = ""));
  $$(".field").forEach((f) => f.classList.remove("bad", "warn"));
  const mark = (list, cls) => (list || []).forEach((e) => {
    const el = $(`#e-${e.campo}`);
    if (el && !el.textContent) { el.textContent = e.msg; el.dataset.kind = cls; }
    $(`.field[data-k="${e.campo}"]`)?.classList.add(cls);
  });
  mark(data.avisos, "warn");
  mark(data.errores, "bad");
  notify("bad", (data.errores || []).map((e) => e.msg));

  const banner = $("#banner");
  if (!data.valid) {
    banner.hidden = false;
    banner.textContent = `Hay ${data.errores.length} ${data.errores.length === 1 ? "valor" : "valores"} por corregir. La ilustración conserva la última configuración válida y los cálculos esperan.`;
    state.invalid = true;
    $("#calc").innerHTML = data.calcHtml;
    return;
  }

  banner.hidden = true;
  state.invalid = false;
  state.goodPar = { ...data.par };
  state.readout = data.readout;

  const svg = $("#flat");
  svg.style.setProperty("--sub", data.subColor);
  svg.innerHTML = data.flatSvgInner;
  markSelection();

  $("#kpis").innerHTML = `<div class="kpi" data-i="1"><span>${data.kpis[0].label}</span><b>${data.kpis[0].val}</b><i>${data.kpis[0].unit}</i></div><div class="kl">${data.kpis.slice(1).map((t) => `<div class="kpi" data-i="${t.i}"${t.i === 6 ? ` style="--v:${t.pct.toFixed(0)}%"` : ""}><span>${t.label}</span><b>${t.val}</b><i>${t.unit}</i></div>`).join("")}</div>`;
  $("#sys").innerHTML = `<h2>Información del sistema.</h2>${data.sysLines.map((l) => `<p>${l}</p>`).join("")}`;
  $("#calc").innerHTML = data.calcHtml;

  const warns = (data.resultados?.verif || []).filter((x) => !x.ok && x.msg).map((x) => x.msg);
  notify("warn", warns);

  $("#btnApply")?.addEventListener("click", () => {
    const nReal = data.resultados.Nreal;
    setParametros({ N: Math.min(400, Math.max(1, nReal)) });
  });
}

function markSelection() {
  const svg = $("#flat");
  $$("[data-part].sel", svg).forEach((e) => e.classList.remove("sel"));
  if (state.sel) $$(`[data-part="${state.sel}"]`, svg).forEach((e) => e.classList.add("sel"));
  const r = $("[data-readout]");
  if (r) {
    r.textContent = state.sel && meta.COMPONENTES[state.sel] ? meta.COMPONENTES[state.sel].nombre : state.readout;
  }
}

function setParametros(obj) {
  state.par = { ...state.par, ...obj };
  state.edited = obj && "L" in obj && !("N" in obj) ? "L" : "N";
  for (const [k, v] of Object.entries(obj)) {
    const inp = $(`#n-${k}`);
    if (inp) inp.value = fmtIn(v, k);
    const sel = $(`#s-${k}`);
    if (sel) sel.value = v;
  }
  syncAndCompute();
}

function abrirDespeje(k) {
  const box = $(`#dp-${k}`), btn = $(`.dsp[data-d="${k}"]`);
  if (!box.hidden) { box.hidden = true; btn.setAttribute("aria-expanded", "false"); return; }
  const { METAS, CAMPOS, META_POR_DEFECTO } = meta;
  const m0 = META_POR_DEFECTO[k] || "Q";
  box.innerHTML = `<p class="hint">Escribe el resultado que debe cumplirse y se calcula ${CAMPOS[k].etiqueta.toLowerCase()} con los demás datos de esta pestaña.</p>
    <label>Resultado que debe cumplirse<select class="dmeta">${METAS.map((m) => `<option value="${m.id}"${m.id === m0 ? " selected" : ""}>${m.et} (${m.u})</option>`).join("")}</select></label>
    <div class="inp"><input class="dval" type="text" inputmode="decimal" autocomplete="off" placeholder="valor"><span class="u dunit"></span></div>
    <details><summary>Intervalo de búsqueda (opcional)</summary><div class="inp"><input class="dlo" type="text" inputmode="decimal" placeholder="${CAMPOS[k].min}"><input class="dhi" type="text" inputmode="decimal" placeholder="${CAMPOS[k].max}"></div></details>
    <button class="btn dgo" type="button" data-d="${k}">Despejar</button><div class="dout" role="status"></div>`;
  const unit = () => { box.querySelector(".dunit").textContent = METAS.find((m) => m.id === box.querySelector(".dmeta").value).u; };
  box.querySelector(".dmeta").addEventListener("change", unit);
  unit();
  box.hidden = false;
  btn.setAttribute("aria-expanded", "true");
  box.querySelector(".dval").focus();
}

async function correrDespeje(k) {
  const box = $(`#dp-${k}`), out = box.querySelector(".dout");
  const num = (sel) => { const t = box.querySelector(sel).value.trim().replace(",", "."); return t === "" ? null : Number(t); };
  const resp = await fetch("/api/despejar", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      par: state.par,
      k,
      metaId: box.querySelector(".dmeta").value,
      target: num(".dval"),
      lo: num(".dlo"),
      hi: num(".dhi"),
    }),
  });
  const r = await resp.json();
  if (!r.ok) {
    out.innerHTML = `<p class="status" data-s="inconsistente">${r.msg}</p>`;
    notify("bad", [r.msg]);
    return;
  }
  const f = (v) => String(parseFloat(Number(v).toPrecision(5)));
  out.innerHTML = `<p class="status" data-s="coherente">${r.campo.etiqueta} = <b>${f(r.x)} ${r.campo.unidad}</b> (comprobación: ${f(r.comprobado)} ${r.meta.u}).</p>
    ${r.redondeo ? `<p class="hint">Se redondeó hacia arriba a un número entero.</p>` : ""}
    ${r.soluciones > 1 ? `<p class="hint">Hay ${r.soluciones} soluciones en el intervalo; se muestra la menor. Otras cerca de: ${r.otras.map(f).join(", ")} ${r.campo.unidad}.</p>` : ""}
    <button class="btn duse" type="button" data-d="${k}" data-v="${Number(f(r.x))}">Usar este valor</button>`;
}

async function init() {
  document.body.dataset.theme = matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  const resp = await fetch("/api/estado");
  const initData = await resp.json();
  meta = initData.meta;
  state.par = { ...initData.inicial.par };
  state.goodPar = { ...initData.inicial.par };
  buildForm();
  applyResult(initData.inicial);

  $("#form").addEventListener("change", (ev) => {
    const x = ev.target.closest("select[data-s]");
    if (x) { state.par[x.dataset.s] = x.value; syncAndCompute(); }
  });
  $("#form").addEventListener("click", (ev) => {
    if (ev.target.closest("#btnCalc")) { $("#calc").scrollIntoView({ behavior: "smooth" }); return; }
    const b = ev.target.closest("button[data-d]");
    if (!b) return;
    const k = b.dataset.d;
    if (b.classList.contains("dsp")) abrirDespeje(k);
    else if (b.classList.contains("dgo")) correrDespeje(k);
    else if (b.classList.contains("duse")) setParametros({ [k]: Number(b.dataset.v) });
  });
  $("#form").addEventListener("keydown", (ev) => {
    if (ev.key === "Enter" && ev.target.matches(".dval,.dlo,.dhi")) {
      ev.preventDefault();
      correrDespeje(ev.target.closest(".dpanel").id.slice(3));
    }
  });
  $("#btnTheme").addEventListener("click", () => {
    document.body.dataset.theme = document.body.dataset.theme === "light" ? "dark" : "light";
  });
  $("#btnReset").addEventListener("click", () => {
    state.anchor = "N";
    state.edited = "N";
    setParametros(meta.VALORES_ILUSTRATIVOS);
  });
  $$("[data-view]").forEach((b) => b.addEventListener("click", () => {
    state.view = b.dataset.view;
    $$("[data-view]").forEach((x) => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
    $("#flat").dataset.view = state.view;
  }));
  $("#btnLabels").addEventListener("click", (e) => {
    state.labels = !state.labels;
    e.currentTarget.setAttribute("aria-pressed", String(state.labels));
    $("#flat").classList.toggle("nolab", !state.labels);
  });
  $("#btnPause").addEventListener("click", (e) => {
    state.paused = !state.paused;
    e.currentTarget.setAttribute("aria-pressed", String(state.paused));
    e.currentTarget.textContent = state.paused ? "Reanudar" : "Pausar";
    $("#flat").classList.toggle("paused", state.paused);
  });
  $("#flat").addEventListener("click", (e) => {
    const t = e.target.closest("[data-part]");
    if (!t) return;
    const id = t.dataset.part;
    state.sel = state.sel === id ? null : id;
    markSelection();
  });
}

init();
</script>
</body>
</html>
"""
