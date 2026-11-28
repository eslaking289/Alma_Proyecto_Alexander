"""Generación de SVG 2D (#flat), KPIs, ficha del sistema y datos/HTML de cálculos en Python."""

import html
import math
from typing import Any, Dict, List, Optional

from .datos import BD, NOMBRES_FLAT, SUB_COLORS_FLAT


def js_sig4(x: float) -> str:
    """Equivalente a: const t = Number(x).toPrecision(4); return t.includes('e') ? t : String(parseFloat(t));"""
    if not math.isfinite(x):
        return "—"
    if x == 0:
        return "0"
    ax = abs(x)
    exp = math.floor(math.log10(ax))
    if exp < -6 or exp >= 4:
        mant = x / (10 ** exp)
        mant_r = round(mant, 3)
        if abs(mant_r) >= 10:
            mant_r /= 10.0
            exp += 1
        sign = "+" if exp >= 0 else "-"
        return f"{mant_r:.3f}e{sign}{abs(exp)}"
    dec = max(0, 3 - exp)
    val = round(x, dec)
    if val == 0:
        return "0"
    formatted = f"{val:.{dec}f}"
    if "." in formatted:
        formatted = formatted.rstrip("0").rstrip(".")
    return "0" if formatted == "-0" else formatted


def fmt_mx(v: Any, d: int = 1, min_d: Optional[int] = None) -> str:
    if not isinstance(v, (int, float)) or not math.isfinite(v):
        return "—"
    if min_d is not None:
        return f"{v:,.{d}f}"
    rounded = round(v, d)
    if rounded == 0:
        rounded = 0.0
    if d == 0:
        return f"{int(round(rounded)):,}"
    s = f"{rounded:,.{d}f}"
    if "." in s:
        s = s.rstrip("0").rstrip(".")
    return s


def build_flat_scene(par: Dict[str, Any]) -> Dict[str, Any]:
    Di = float(par["Di"])
    Ht = float(par["Ht"])
    k = min(220.0 / Di, 320.0 / Ht)
    W = Di * k
    H = Ht * k
    cx = 190.0
    x0 = cx - W / 2.0
    y0 = 76.0
    yb = y0 + H
    xr = x0 + W

    hl = min(Ht * 0.92, (par["Vw"] * 1000.0) / (math.pi / 4.0 * Di * Di)) * k
    yl = yb - hl
    R = max(6.0, min((par["Dc"] / 2.0) * k, W / 2.0 - 12.0))
    sw = min(5.5, max(2.5, par["De"] * 0.1 * k))
    tn = max(1.0, float(par["N"]))
    ct = min(tn * par["p"] * k, hl * 0.84)
    ys = yb - 14.0
    n = math.ceil(tn * 28.0)
    out = xr + 18.0

    d_parts: List[str] = []
    for i in range(n + 1):
        th = 2.0 * math.pi * tn * i / n
        px = cx + R * math.cos(th)
        py = ys - (ct * i) / n
        d_parts.append(f"{'L' if i else 'M'}{px:.1f} {py:.1f}")
    coil_d = "".join(d_parts)

    xs = cx + R
    ye = ys - ct
    xe = cx + R * math.cos(2.0 * math.pi * tn)

    a = x0 + W * 0.15
    b = x0 + W * 0.85
    bw = max(3.0, W * 0.05)
    w = max(16.0, par["Dimp"] * k)
    dx = x0 + W * 0.25

    sup_d = "".join(f"M{xs} {ys - ct * f}H{xr - 2}" for f in (0.25, 0.55, 0.85))
    impellers = [
        {"y": yb - hl * 0.17, "x": cx - w / 2.0, "w": w, "cxL": cx - w / 2.0, "cxR": cx + w / 2.0},
        {"y": yb - hl * 0.55, "x": cx - w / 2.0, "w": w, "cxL": cx - w / 2.0, "cxR": cx + w / 2.0},
    ]

    anchors = [
        ["medium", xr, yl + hl * 0.15],
        ["baffle", xr - bw / 2.0 - 2.0, y0 + H * 0.3],
        ["support", xr - 6.0, ys - ct * 0.55],
        ["coil", xs, ys - ct * 0.4],
        ["shaft", cx, y0 - 40.0],
        ["impeller", cx + w / 2.0, yb - hl * 0.55],
        ["inlet", a, y0 + H * 0.35],
        ["tprobe", x0 + W * 0.3, yl + hl * 0.2],
        ["phprobe", x0 + W * 0.4, yl + hl * 0.15],
        ["cin", xr + 8.0, yb - 7.0],
        ["cout", xr + 8.0, y0 - 18.0],
        ["outlet", b, y0 - 30.0],
        ["drain", dx, yb + 16.0],
        ["lid", xr + 5.0, y0 - 3.0],
        ["motor", cx + 20.0, y0 - 42.0],
        ["shell", xr, y0 + H * 0.5],
    ]

    lx = xr + 38.0
    prev = y0 - 60.0
    labels = []
    for pid, ax, ay in sorted(anchors, key=lambda item: item[2]):
        ly = max(prev + 16.0, ay)
        prev = ly
        labels.append(
            {
                "id": pid,
                "ax": ax,
                "ay": ay,
                "lx": lx,
                "ly": ly,
                "ld": f"M{ax} {ay}L{lx - 5} {ly - 3}",
                "text": NOMBRES_FLAT[pid],
            }
        )

    return {
        "subColor": SUB_COLORS_FLAT.get(par.get("sustrato", "glucosa"), "#f5a524"),
        "medium": {"x": x0, "y": yl, "width": W, "height": hl},
        "baffles": [
            {"x": x0 + 2, "y": y0 + 12, "width": bw, "height": H - 14},
            {"x": xr - 2 - bw, "y": y0 + 12, "width": bw, "height": H - 14},
        ],
        "supportD": sup_d,
        "coilD": coil_d,
        "coilSw": sw,
        "shaftD": f"M{cx} {y0 - 30}V{yb - 24}",
        "impellers": impellers,
        "inletD": f"M{a} {y0 - 40}V{yb - 10}H{cx - 10}M{a - 5} {y0 - 33}l5 6l5 -6",
        "tprobeD": f"M{x0 + W * 0.3} {y0 - 14}V{yl + hl * 0.45}",
        "phprobeD": f"M{x0 + W * 0.4} {y0 - 14}V{yl + hl * 0.3}",
        "cinD": f"M{xs} {ys}V{yb - 7}H{out}",
        "coutD": f"M{xe} {ye}V{y0 - 18}H{out}",
        "coolSw": sw * 0.8,
        "outletD": f"M{b} {y0 - 7}V{y0 - 34}M{b - 5} {y0 - 28}l5 -6l5 6",
        "drainD": f"M{dx} {yb}V{yb + 22}",
        "drainKnob": {"cx": dx, "cy": yb + 28, "r": 6},
        "lid": {"x": x0 - 5, "y": y0 - 7, "width": W + 10, "height": 7},
        "motor": {"x": cx - 20, "y": y0 - 52, "width": 40, "height": 22},
        "shell": {"x": x0, "y": y0, "width": W, "height": H},
        "labels": labels,
    }


def render_flat_svg_inner(par: Dict[str, Any], selected_id: Optional[str] = None) -> Dict[str, Any]:
    sc = build_flat_scene(par)
    m = sc["medium"]
    b1, b2 = sc["baffles"]
    imps = "".join(
        f'<g data-part="impeller"><rect class="sl" x="{im["x"]}" y="{im["y"] - 3}" width="{im["w"]}" height="6"/>'
        f'<path class="ln" d="M{im["cxL"]} {im["y"] - 9}V{im["y"] + 9}M{im["cxR"]} {im["y"] - 9}V{im["y"] + 9}"/></g>'
        for im in sc["impellers"]
    )
    ins = (
        f'<rect class="liq" data-part="medium" x="{m["x"]}" y="{m["y"]}" width="{m["width"]}" height="{m["height"]}"/>'
        f'<rect class="sl" data-part="baffle" x="{b1["x"]}" y="{b1["y"]}" width="{b1["width"]}" height="{b1["height"]}"/>'
        f'<rect class="sl" data-part="baffle" x="{b2["x"]}" y="{b2["y"]}" width="{b2["width"]}" height="{b2["height"]}"/>'
        f'<path class="ln" data-part="support" style="stroke-width:3" d="{sc["supportD"]}"/>'
        f'<path class="coil" data-part="coil" style="stroke-width:{sc["coilSw"]}" d="{sc["coilD"]}"/><path class="fl" d="{sc["coilD"]}"/>'
        f'<path class="ln" data-part="shaft" style="stroke-width:3.5" d="{sc["shaftD"]}"/>'
        f'{imps}'
        f'<path class="ln" data-part="inlet" style="stroke-width:3" d="{sc["inletD"]}"/>'
        f'<path class="ln" data-part="tprobe" style="stroke-width:3" d="{sc["tprobeD"]}"/>'
        f'<path class="ln" data-part="phprobe" style="stroke-width:3" d="{sc["phprobeD"]}"/>'
    )
    dk = sc["drainKnob"]
    ext = (
        f'<path class="coil" data-part="cin" style="stroke-width:{sc["coolSw"]}" d="{sc["cinD"]}"/><path class="fl" d="{sc["cinD"]}"/>'
        f'<path class="coil" data-part="cout" style="stroke-width:{sc["coolSw"]}" d="{sc["coutD"]}"/><path class="fl" d="{sc["coutD"]}"/>'
        f'<path class="ln" data-part="outlet" style="stroke-width:3" d="{sc["outletD"]}"/>'
        f'<path class="ln" data-part="drain" style="stroke-width:4" d="{sc["drainD"]}"/><circle class="sl" data-part="drain" cx="{dk["cx"]}" cy="{dk["cy"]}" r="{dk["r"]}"/>'
    )
    ld = sc["lid"]
    mt = sc["motor"]
    sh = sc["shell"]
    top = (
        f'<rect class="sl" data-part="lid" x="{ld["x"]}" y="{ld["y"]}" width="{ld["width"]}" height="{ld["height"]}" rx="2"/>'
        f'<rect class="sl" data-part="motor" x="{mt["x"]}" y="{mt["y"]}" width="{mt["width"]}" height="{mt["height"]}" rx="3"/>'
    )
    shell = f'<rect class="shell" data-part="shell" x="{sh["x"]}" y="{sh["y"]}" width="{sh["width"]}" height="{sh["height"]}" rx="3"/>'
    labs = "".join(
        f'<path class="ld" d="{lb["ld"]}"/><circle cx="{lb["ax"]}" cy="{lb["ay"]}" r="1.6" fill="var(--anatomy-mid)"/>'
        f'<text class="lb{" sel" if selected_id == lb["id"] else ""}" data-part="{lb["id"]}" x="{lb["lx"]}" y="{lb["ly"]}">{html.escape(lb["text"])}</text>'
        for lb in sc["labels"]
    )
    return {
        "svgInner": f'<g class="in">{ins}</g>{ext}{shell}{top}<g class="lbs">{labs}</g>',
        "subColor": sc["subColor"],
    }


def render_kpis(par: Dict[str, Any], res: Dict[str, Any]) -> List[Dict[str, Any]]:
    ok = bool(res.get("ok"))

    def g(key: str) -> str:
        if not ok:
            return "—"
        v = res[key]
        return fmt_mx(v, 2 if v < 10 else 0)

    return [
        {"i": 1, "label": "Calor a retirar", "val": g("Q"), "unit": "W"},
        {"i": 2, "label": "Longitud del tubo", "val": g("L"), "unit": "m"},
        {"i": 3, "label": "Área instalada", "val": g("A"), "unit": "m²"},
        {"i": 4, "label": "U global", "val": g("U"), "unit": "W/m²K"},
        {"i": 5, "label": "Velocidad del agua", "val": g("vel"), "unit": "m/s"},
        {
            "i": 6,
            "label": "Verificación",
            "val": ("Cumple" if res["A"] >= res["Areq"] else "Revisar") if ok else "—",
            "unit": "área vs. requerida",
            "pct": min(100.0, (res["A"] / res["Areq"]) * 100.0) if (ok and res["Areq"]) else 0.0,
        },
    ]


def render_sys_lines(par: Dict[str, Any]) -> List[str]:
    return [
        f"//Tanque Ø{fmt_mx(par['Di'])} × {fmt_mx(par['Ht'])} cm",
        f"//Volumen {fmt_mx(par['Vw'], 0)} L · {fmt_mx(par['rpm'], 0)} rpm",
        f"//Sustrato: {par['sustrato']}",
        f"//Impulsor: {par['impulsor']}",
        f"//Serpentín {fmt_mx(par['N'], 2)} vueltas · Ø{fmt_mx(par['Dc'])} cm",
        f"//Tubo {fmt_mx(par['De'])} mm · paso {fmt_mx(par['p'])} cm",
    ]


def render_readout(par: Dict[str, Any], res: Dict[str, Any]) -> str:
    if not res.get("ok"):
        return "revisa los parámetros"
    return f"Ø{fmt_mx(par['Di'], 1, 1)}×{fmt_mx(par['Ht'], 1, 1)} cm · {fmt_mx(par['Vw'], 0, 0)} L · {fmt_mx(par['rpm'], 0, 0)} rpm · Q {fmt_mx(res['Q'], 0, 0)} W"


def build_calc_data(par: Dict[str, Any], c: Dict[str, Any]) -> Dict[str, Any]:
    if not c.get("ok"):
        return {"ok": False, "errores": [e["msg"] for e in c.get("errores", [])]}

    g = c["geo"]
    e = c["est"]
    P = par
    sus = BD["sustratos"][P["sustrato"]]
    B = BD["biomasa"]
    s = js_sig4

    def row(k: str, f_str: str, sub: str, v: str) -> Dict[str, str]:
        return {"k": k, "f": f_str, "sub": sub, "v": v}

    def p(val: float) -> str:
        if not math.isfinite(val):
            return "—"
        return f"{val:g}"

    Ms = 12.011 * sus["C"] + 1.008 * sus["H"] + 15.999 * sus["O"]
    Ni = P["rpm"] / 60.0
    Np = BD["impulsores"][P["impulsor"]]["Np"]
    base = (c["P0"] * c["P0"] * Ni * (g["Dimp"] ** 3)) / (c["Qg"] ** BD["agitacion"]["e"])
    kO2 = BD["fermentacion"]["kJporMolO2"] if P["metodo"] == "o2" else e["kJmolO2"]
    dTw = P["Tout"] - P["Tin"]
    w = c["w"]
    cd = c["caldo"]

    if c["Rei"] >= 3000:
        nuSub = f"({s(c['f'])}/8)×({s(c['Rei'])} − 1000)×{s(w['Pr'])} ÷ [1 + 12,7×√({s(c['f'])}/8)×(({s(w['Pr'])})^(2/3) − 1)]"
    elif c["Rei"] < 2300:
        nuSub = "Re < 2300: flujo laminar, Nu = 3,66"
    else:
        nuSub = "2300 ≤ Re < 3000: mezcla lineal entre 3,66 y Gnielinski(3000)"

    def pr(x: float) -> str:
        return f"{fmt_mx((x / c['Rtot']) * 100.0, 0, 0)} %"

    qmet_sub = f"valor dado: {p(P['Qman'])} kW" if P["metodo"] == "manual" else f"{s(kO2)} × {s(c['mol'])} × 1000"
    pagit_sub = f"{p(P['phi'])} × {s(c['Pagit'])}" + (" (dada)" if P["Pvol"] > 0 else "")

    if c["Rei"] >= 4000:
        f_formula = "f = [0,79·ln(Re) − 1,64]⁻²"
        f_sub = f"[0,79 × ln({s(c['Rei'])}) − 1,64]⁻²"
    elif c["Rei"] <= 2300:
        f_formula = "f = 64/Re"
        f_sub = f"64 ÷ {s(c['Rei'])}"
    else:
        f_formula = "interpolación 64/2300 → f(4000)"
        f_sub = "lineal entre ambos"

    res_cards = [
        {"label": "Calor a retirar", "val": f"{s(c['Q'])} W"},
        {"label": "Caudal de agua", "val": f"{s(c['caudalLmin'])} L/min"},
        {"label": "Velocidad en el tubo", "val": f"{s(c['vel'])} m/s"},
        {"label": "Coeficiente global U", "val": f"{s(c['U'])} W/(m²·K)"},
        {"label": "Área requerida", "val": f"{s(c['Areq'])} m²"},
        {"label": "Longitud de tubo", "val": f"{s(c['Lreq'])} m"},
        {"label": "Vueltas (enteras)", "val": str(c["Nreal"])},
        {"label": "Suficiencia S", "val": s(c["S"])},
    ]

    sections = [
        {
            "title": "1. Calor metabólico",
            "rows": [
                row("Oxígeno consumido", "ṅO₂ = OUR·Vw/3600", f"{p(P['OUR'])} × {p(P['Vw'])} ÷ 1000 ÷ 3600", f"{s(c['mol'])} mol/s"),
                row("Biomasa formada", "y = Yxs·Msust/Mbiom", f"{p(P['Yxs'])} × {s(Ms)} ÷ {B['M']}", f"{s(e['y'])} mol"),
                row("CO₂ liberado", "d = C − y", f"{sus['C']} − {s(e['y'])}", f"{s(e['d'])} mol"),
                row("NH₃ consumido", "n = 0,2·y", f"0,2 × {s(e['y'])}", f"{s(e['n'])} mol"),
                row("H₂O formada", "e = (H + 3n − 1,8y)/2", f"({sus['H']} + 3×{s(e['n'])} − 1,8×{s(e['y'])}) ÷ 2", f"{s(e['e'])} mol"),
                row("O₂ consumido", "a = (0,5y + 2d + e − O)/2", f"(0,5×{s(e['y'])} + 2×{s(e['d'])} + {s(e['e'])} − {sus['O']}) ÷ 2", f"{s(e['a'])} mol"),
                row("Entalpía de reacción", "ΔH = ΔHc(sust) + n·ΔHc(NH₃) − y·M·ΔHc(biom)", f"({sus['dHc']}) + {s(e['n'])}×({B['dHcNH3']}) − {s(e['y'])}×{B['M']}×({B['dHcg']})", f"{s(e['dH'])} kJ/mol"),
                row("Calor por mol de O₂", "YQ/O₂ = −ΔH / a", f"−({s(e['dH'])}) ÷ {s(e['a'])}", f"{s(e['kJmolO2'])} kJ/mol (Doran: {BD['fermentacion']['kJporMolO2']})"),
                row("Calor metabólico", "Qmet = YQ/O₂·ṅO₂·1000", qmet_sub, f"{s(c['Qmet'])} W"),
            ],
        },
        {
            "title": "2. Agitación y carga total",
            "rows": [
                row("Re de agitación", "Re = ρ·N·Dimp²/μ", f"{s(cd['rho'])} × {s(Ni)} × ({s(g['Dimp'])})² ÷ {s(cd['mu'])}", s(c["ReA"])),
                row("Potencia sin aire", "P0 = Np·ρ·N³·Dimp⁵", f"{Np} × {s(cd['rho'])} × ({s(Ni)})³ × ({s(g['Dimp'])})⁵", f"{s(c['P0'])} W"),
                row("Caudal de aire", "Qg = vvm·Vw/1000/60", f"{p(P['aire'])} × {p(P['Vw'])} ÷ 1000 ÷ 60", f"{s(c['Qg'])} m³/s"),
                row("Base de Michel-Miller", "P0²·N·Dimp³ / Qg^0,56", f"({s(c['P0'])})² × {s(Ni)} × ({s(g['Dimp'])})³ ÷ ({s(c['Qg'])})^0,56", s(base)),
                row("Potencia con aire", "Pg = 0,706·(base)^0,45", f"0,706 × ({s(base)})^0,45", f"{s(c['Pg'])} W"),
                row("Calor de agitación", "Qagit = φ·P", pagit_sub, f"{s(c['Qagit'])} W"),
                row("Carga total de diseño", "Q = Qmet + Qagit + Qotros", f"{s(c['Qmet'])} + {s(c['Qagit'])} + {s(c['Qotros'])}", f"{s(c['Q'])} W"),
                row("Calentamiento si falla el enfriamiento", "dT/dt = Q/(M·cp)·3600", f"{s(c['Q'])} ÷ ({s(c['masa'])} × {s(cd['cp'])}) × 3600", f"{s(c['dTdt'])} K/h"),
            ],
        },
        {
            "title": "3. Agua de enfriamiento: caudal y velocidad",
            "rows": [
                row("Gasto másico", "ṁ = Q/(cp·ΔTw)", f"{s(c['Q'])} ÷ ({s(w['cp'])} × {s(dTw)})", f"{s(c['mdot'])} kg/s"),
                row("Caudal volumétrico", "Qv = ṁ/ρ·60000", f"{s(c['mdot'])} ÷ {s(w['rho'])} × 60000", f"{s(c['caudalLmin'])} L/min"),
                row("Diámetro interior", "di = De − 2e", f"{p(P['De'])} − 2×{p(P['e'])}", f"{s(c['di'] * 1000)} mm"),
                row("Velocidad", "v = 4ṁ/(ρ·π·di²)", f"4 × {s(c['mdot'])} ÷ ({s(w['rho'])} × π × ({s(c['di'])})²)", f"{s(c['vel'])} m/s (rango 0,5–2,5)"),
                row("Re del agua", "Re = 4ṁ/(π·di·μ)", f"4 × {s(c['mdot'])} ÷ (π × {s(c['di'])} × {s(w['mu'])})", s(c["Rei"])),
                row("Pr del agua", "Pr = μ·cp/k", f"{s(w['mu'])} × {s(w['cp'])} ÷ {s(w['k'])}", s(w["Pr"])),
                row("Factor de fricción", f_formula, f_sub, s(c["f"])),
                row("Caída de presión por fricción", "ΔP = f·(L/di)·ρ·v²/2", f"{s(c['f'])} × ({s(c['Linst'])} ÷ {s(c['di'])}) × {s(w['rho'])} × ({s(c['vel'])})² ÷ 2", f"{s(c['dPfric'] / 1000)} kPa"),
                row("Pérdidas locales", "ΔPloc = ΣK·ρv²/2", f"{p(P['SK'])} × {s(w['rho'])} × ({s(c['vel'])})² ÷ 2", f"{s(c['dPloc'] / 1000)} kPa"),
                row("Elevación", "ΔPz = ρ·g·Δz", f"{s(w['rho'])} × 9,80665 × {p(P['dz'])}", f"{s(c['dPel'] / 1000)} kPa"),
                row("ΔP total", "ΔPfric + ΔPloc + ΔPz", f"{s(c['dPfric'] / 1000)} + {s(c['dPloc'] / 1000)} + {s(c['dPel'] / 1000)}", f"{s(c['dPtot'] / 1000)} kPa"),
                row("Potencia hidráulica de bomba", "Pb = ΔP·(ṁ/ρ)/η", f"{s(c['dPtot'])} × ({s(c['mdot'])} ÷ {s(w['rho'])}) ÷ {p(P['eta'])}", f"{s(c['Pbomba'])} W"),
            ],
        },
        {
            "title": "4. Coeficientes de transferencia",
            "rows": [
                row("Nu interior", "Gnielinski (tubo recto)", nuSub, s(c["Nui"])),
                row("h interior", "hi = Nu·k/di", f"{s(c['Nui'])} × {s(w['k'])} ÷ {s(c['di'])}", f"{s(c['hi'])} W/(m²·K)"),
                row("Número de Dean (indicador)", "De = Re·√(di/Dc)", f"{s(c['Rei'])} × √({s(c['di'])} ÷ {s(g['Dc'])})", s(c["Dean"])),
                row("Temperatura de pared (iterada)", "Twe = Tc − U·ΔTlm·(Rext+Rf,o)", f"{p(P['Tobj'])} − {s(c['U'])} × {s(c['dtlm'])} × ({s(c['Rext'] + c['Rfo'])})", f"{s(c['Twe'])} °C exterior · {s(c['Twi'])} °C interior"),
                row("Nu exterior (caldo)", "0,9·Re^0,62·Pr^0,33·(μ/μw)^0,14", f"0,9 × ({s(c['ReA'])})^0,62 × ({s(cd['Pr'])})^0,33 × {s(c['visc'])}", s(c["Nuo"])),
                row("h exterior", "ho = Nu·k/DT", f"{s(c['Nuo'])} × {s(cd['k'])} ÷ {s(g['Di'])}", f"{s(c['ho'])} W/(m²·K)"),
                row("R interior", "De/(di·hi)", f"{s(g['De'])} ÷ ({s(c['di'])} × {s(c['hi'])})", f"{s(c['Rint'])} m²·K/W ({pr(c['Rint'])})"),
                row(f"R pared ({BD['materiales'][P['material']]['nombre']}, k a {s((c['Twe'] + c['Twi']) / 2)} °C = {s(c['kp'])})", "De·ln(De/di)/(2k)", f"{s(g['De'])} × ln({s(g['De'])} ÷ {s(c['di'])}) ÷ (2 × {s(c['kp'])})", f"{s(c['Rpar'])} m²·K/W ({pr(c['Rpar'])})"),
                row("R exterior", "1/ho", f"1 ÷ {s(c['ho'])}", f"{s(c['Rext'])} m²·K/W ({pr(c['Rext'])})"),
                row("Coeficiente global", "1/Uo = suma de resistencias", f"1 ÷ ({s(c['Rint'])} + {s(c['Rpar'])} + {s(c['Rext'])} + {s(c['Rfo'] + (g['De'] / c['di']) * c['Rfi'])} ensuciamiento)", f"{s(c['U'])} W/(m²·K)"),
            ],
        },
        {
            "title": "5. Diseño del serpentín",
            "rows": [
                row("Diferencias en extremos", "ΔT1 = Tc − Tsal; ΔT2 = Tc − Tent", f"{p(P['Tobj'])} − {p(P['Tout'])};  {p(P['Tobj'])} − {p(P['Tin'])}", f"{s(c['dT1'])} K y {s(c['dT2'])} K"),
                row("Media logarítmica", "ΔTlm = (ΔT2 − ΔT1)/ln(ΔT2/ΔT1)", f"({s(c['dT2'])} − {s(c['dT1'])}) ÷ ln({s(c['dT2'])} ÷ {s(c['dT1'])})", f"{s(c['dtlm'])} K"),
                row("Área requerida", "Ao = Q/(Uo·ΔTlm)", f"{s(c['Q'])} ÷ ({s(c['U'])} × {s(c['dtlm'])})", f"{s(c['Areq'])} m²"),
                row("Longitud requerida", "L = Ao/(π·De)", f"{s(c['Areq'])} ÷ (π × {s(g['De'])})", f"{s(c['Lreq'])} m"),
                row("Longitud de una vuelta", "√[(π·Dc)² + p²]", f"√[(π × {s(g['Dc'])})² + ({s(g['p'])})²]", f"{s(c['Lvuelta'])} m"),
                row("Vueltas teóricas y reales", "N = L/Lvuelta; Nreal = ⌈N⌉", f"{s(c['Lreq'])} ÷ {s(c['Lvuelta'])}", f"{s(c['Nteo'])} → {c['Nreal']}"),
                row("Longitud y área instaladas", "Linst = Nreal·Lvuelta; Ainst = π·De·Linst", f"{c['Nreal']} × {s(c['Lvuelta'])};  π × {s(g['De'])} × {s(c['Linst'])}", f"{s(c['Linst'])} m · {s(c['Ainst'])} m²"),
                row("Capacidad y suficiencia", "Qcap = Uo·Ainst·ΔTlm; S = Qcap/Q", f"{s(c['U'])} × {s(c['Ainst'])} × {s(c['dtlm'])};  ÷ {s(c['Q'])}", f"{s(c['Qcap'])} W · S = {s(c['S'])}"),
                row("Altura del serpentín", "H = (Nreal − 1)·p + De", f"({c['Nreal']} − 1) × {s(g['p'])} + {s(g['De'])}", f"{s(c['Hserp'] * 100)} cm (nivel {s(g['Hl'] * 100)} cm)"),
                row("Serpentín actual del panel", "A = π·De·L", f"π × {s(g['De'])} × {s(c['L'])}", f"{s(c['A'])} m²"),
            ],
        },
    ]

    status_attr = "coherente" if (c["suficiente"] and not c["warn"]) else ("revisar" if c["suficiente"] else "inconsistente")
    status_txt = "El serpentín actual alcanza el área requerida." if c["suficiente"] else "El serpentín actual es insuficiente."

    return {
        "ok": True,
        "resCards": res_cards,
        "sections": sections,
        "statusAttr": status_attr,
        "statusTxt": status_txt,
        "Nreal": c["Nreal"],
        "warn": c["warn"],
        "verif": c["verif"],
        "dbAgua": [f"{r[0]} · {r[1]} · {r[2]} · {r[3]} · {r[4]}" for r in BD["agua"]["filas"]],
        "dbMat": [f"{BD['materiales'][m]['nombre']}: {' · '.join(f'{x[0]} K → {x[1]}' for x in BD['materiales'][m]['kT'])}" for m in ("ss316", "ss304", "cobre", "acero")],
    }


def render_calc_html(par: Dict[str, Any], c: Dict[str, Any]) -> str:
    data = build_calc_data(par, c)
    if not data["ok"]:
        errs = "".join(f"<li>{html.escape(m)}</li>" for m in data["errores"])
        return f'<p class="hint">Los cálculos se muestran cuando todos los valores son válidos.</p><ul class="errs">{errs}</ul>'

    cards_html = "".join(f'<div><span>{html.escape(x["label"])}</span><b>{html.escape(x["val"])}</b></div>' for x in data["resCards"])
    sec_html_parts = []
    for idx, sec in enumerate(data["sections"]):
        rows_html = "".join(
            f'<div class="row"><span class="k">{html.escape(r["k"])}</span><code class="f">{html.escape(r["f"])}<span class="sub">{html.escape(r["sub"])}</span></code><span class="v">{html.escape(r["v"])}</span></div>'
            for r in sec["rows"]
        )
        extra = ""
        if idx == 4:
            warn_html = f'<ul class="errs">{"".join(f"<li>{html.escape(m)}</li>" for m in data["warn"])}</ul>' if data["warn"] else ""
            extra = (
                f'<p class="status" data-s="{data["statusAttr"]}">{html.escape(data["statusTxt"])}</p>'
                f'<button class="btn" id="btnApply" type="button">Usar las vueltas calculadas</button>{warn_html}'
            )
        sec_html_parts.append(f'<section><h4>{html.escape(sec["title"])}</h4>{rows_html}{extra}</section>')

    chk_html = "".join(
        f'<li data-ok="{str(x["ok"]).lower()}"><b>{"✓" if x["ok"] else "✗"}</b> {html.escape(x["t"])} <span>{html.escape(x["v"])}</span></li>'
        for x in data["verif"]
    )
    agua_dbt = "".join(f"<code>{html.escape(x)}</code>" for x in data["dbAgua"])
    mat_dbt = "".join(f"<code>{html.escape(x)}</code>" for x in data["dbMat"])

    return f"""
      <div class="res">{cards_html}</div>
      <p class="hint">Cada fila muestra la fórmula, la sustitución término a término y el resultado. ΔH negativo = reacción exotérmica; el calor liberado es −ΔH.</p>
      {"".join(sec_html_parts)}
      <section><h4>6. Verificaciones de congruencia</h4>
        <ul class="chk">{chk_html}</ul>
      </section>
      <details><summary>Base de datos local (sin internet)</summary>
        <p class="hint">{html.escape(BD['agua']['fuente'])}. Columnas: T °C · ρ kg/m³ · cp J/(kg·K) · k W/(m·K) · μ Pa·s</p>
        <div class="dbt">{agua_dbt}</div>
        <p class="hint">{html.escape(BD['materiales']['fuente'])}</p>
        <div class="dbt">{mat_dbt}</div>
      </details>
      <details open><summary>Supuestos y fuentes</summary><ul class="sup">
        <li>Estado estacionario: el serpentín retira Qmet + Qagit + Qotros. El caldo se trata como agua a la temperatura del cultivo, mezclado; μw se evalúa a la temperatura de pared iterada y k de la pared depende de esa temperatura.</li>
        <li>Correlaciones del lado del agua de tubo recto (Gnielinski); no se aplica corrección por curvatura de la hélice y el número de Dean solo se informa.</li>
        <li>h exterior: Nu = 0,9·Re^0,62·Pr^0,33 con Re del impulsor, Doran Ec. 9.36 (±20 % sin aire; Doran advierte que no se desarrolló para fermentadores).</li>
        <li>Bombeo: potencia hidráulica estimada, no sustituye la curva de la bomba. Se omiten: cinética de Monod y OTR, balance transitorio completo, pérdidas al ambiente y evaporación.</li>
        <li>Fuentes locales: agua ({html.escape(BD['agua']['fuente'])}); materiales ({html.escape(BD['materiales']['fuente'])}); sustratos ({html.escape(BD['sustratos']['fuente'])}); impulsores ({html.escape(BD['impulsores']['fuente'])}); agitación con aire ({html.escape(BD['agitacion']['fuente'])}). Los valores marcados "verificar" debes confirmarlos en el libro.</li>
        <li>En el dibujo, el color del líquido solo identifica el sustrato.</li>
      </ul></details>"""
