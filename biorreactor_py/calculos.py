"""Cálculos de transferencia de calor, hidráulica, estequiometría, validación y despeje."""

import math
from typing import Any, Callable, Dict, List, Optional

from .datos import BD, CAMPOS, estequiometria, k_pared, prop_agua


def _es_num(v: Any) -> bool:
    if isinstance(v, bool) or not isinstance(v, (int, float)):
        return False
    return math.isfinite(v)


def longitud_helice(N: float, Dc: float, p: float) -> float:
    return N * math.sqrt((math.pi * Dc) ** 2 + p ** 2)


def vueltas_desde_longitud(L: float, Dc: float, p: float) -> float:
    return L / math.sqrt((math.pi * Dc) ** 2 + p ** 2)


def area_serpentin(De: float, L: float) -> float:
    return math.pi * De * L


def dt_media_log(dT1: float, dT2: float) -> float:
    if not (dT1 > 0) or not (dT2 > 0):
        return float("nan")
    if abs(dT1 - dT2) < 1e-9 * max(dT1, dT2):
        return dT1
    return (dT1 - dT2) / math.log(dT1 / dT2)


def sincronizar(par: Dict[str, Any], editado: str) -> Dict[str, Any]:
    q = dict(par)
    Dc = q["Dc"] / 100.0
    p = q["p"] / 100.0
    if editado == "L":
        q["N"] = vueltas_desde_longitud(q["L"], Dc, p)
    else:
        q["L"] = longitud_helice(q["N"], Dc, p)
    return q


def geometria(par: Dict[str, Any]) -> Dict[str, float]:
    Di = par["Di"] / 100.0
    Ht = par["Ht"] / 100.0
    De = par["De"] / 1000.0
    Dc = par["Dc"] / 100.0
    p = par["p"] / 100.0
    Vw = par["Vw"] / 1000.0
    Hl = (4.0 * Vw) / (math.pi * Di * Di)
    Dimp = par["Dimp"] / 100.0
    Wb = Di / 10.0
    Rc = Dc / 2.0
    Rr = Rc + 1.8 * De
    z0 = max(0.08 * Di, De)
    altura = par["N"] * p
    return {
        "Di": Di,
        "Ht": Ht,
        "De": De,
        "Dc": Dc,
        "p": p,
        "Vw": Vw,
        "Hl": Hl,
        "Dimp": Dimp,
        "Wb": Wb,
        "Rc": Rc,
        "Rr": Rr,
        "z0": z0,
        "altura": altura,
        "zTop": z0 + altura,
        "holgura": 0.01,
    }


def validar(par: Dict[str, Any], sin_geom: bool = False) -> Dict[str, Any]:
    errores: List[Dict[str, str]] = []
    avisos: List[Dict[str, str]] = []

    def err(campo: str, msg: str) -> None:
        errores.append({"campo": campo, "msg": msg})

    def avi(campo: str, msg: str) -> None:
        avisos.append({"campo": campo, "msg": msg})

    for cid, c in CAMPOS.items():
        v = par.get(cid)
        if not _es_num(v):
            err(cid, f"{c['etiqueta']}: escribe un número.")
        elif v < c["min"] or v > c["max"]:
            err(cid, f"{c['etiqueta']}: usa un valor entre {c['min']} y {c['max']} {c['unidad']}.")

    if errores:
        return {"errores": errores, "avisos": avisos, "geo": None}

    g = geometria(par)

    def gerr(campo: str, msg: str) -> None:
        if not sin_geom:
            err(campo, msg)

    def mm(m: float) -> str:
        return f"{m * 1000:.1f}"

    def cm(m: float) -> str:
        return f"{m * 100:.1f}"

    if g["Hl"] > g["Ht"]:
        gerr("Vw", f"El volumen no cabe: llenaría {cm(g['Hl'])} cm y el tanque mide {cm(g['Ht'])} cm.")
    elif g["Hl"] / g["Ht"] > 0.8:
        avi("Vw", "El nivel supera el 80 % de la altura: queda poco espacio de cabeza.")

    if g["Dc"] <= g["De"]:
        gerr("Dc", "El diámetro de la hélice debe ser mayor que el de la tubería.")
    if g["p"] < g["De"]:
        gerr("p", f"El paso ({cm(g['p'])} cm) es menor que el diámetro exterior ({mm(g['De'])} mm): las vueltas se solapan.")
    elif g["p"] < 1.5 * g["De"]:
        avi("p", "Paso menor que 1,5 veces el diámetro exterior: poco espacio de circulación entre espiras.")

    dcMin = g["Dimp"] + g["De"] + 2 * g["holgura"]
    dcMax = 2 * (g["Di"] / 2 - g["Wb"] - g["holgura"] - 2.3 * g["De"])
    if g["Dc"] < dcMin:
        gerr("Dc", f"La hélice toca el impulsor (diámetro = {cm(g['Dimp'])} cm). Usa un diámetro de hélice mayor que {cm(dcMin)} cm.")
    if g["Dc"] > dcMax:
        gerr("Dc", f"La hélice (con su tramo de entrada) choca con los deflectores. Usa un diámetro de hélice menor que {cm(dcMax)} cm.")
    if g["zTop"] + g["De"] / 2 > g["Hl"]:
        gerr("N", f"El serpentín mide {cm(g['zTop'] + g['De'] / 2)} cm de alto y el nivel es {cm(g['Hl'])} cm: queda fuera del medio.")

    if par["Dimp"] > 0.7 * par["Di"]:
        err("Dimp", f"El impulsor es demasiado grande: usa un diámetro menor que 0,7·Di ({0.7 * par['Di']:.1f} cm).")

    bp = sum(1 for x in (par["rhob"], par["cpb"], par["kb"], par["mub"]) if x > 0)
    if 0 < bp < 4:
        err("mub", "Propiedades del caldo incompletas: escribe ρ, cp, k y μ, o deja las cuatro en 0 para usar agua de la base de datos.")
    if par["metodo"] == "manual" and not (par["Qman"] > 0):
        err("Qman", "El método manual necesita el calor metabólico en kW (mayor que 0).")
    if par["metodo"] != "manual" and not estequiometria(par)["ok"]:
        err("Yxs", "El rendimiento es demasiado alto para este sustrato: el balance de carbono no cierra.")
    if par["e"] * 2 >= par["De"]:
        err("e", "El espesor es demasiado grande: no queda diámetro interior.")
    if par["Tin"] >= par["Tout"]:
        err("Tout", "El agua se calienta al pasar: la salida debe ser mayor que la entrada.")
    if par["Tout"] >= par["Tobj"]:
        err("Tout", "La salida del agua debe ser menor que la temperatura del cultivo.")

    return {"errores": errores, "avisos": avisos, "geo": g}


def f_pet(Re: float) -> float:
    return 1.0 / ((0.79 * math.log(Re) - 1.64) ** 2)


def f_darcy(Re: float) -> float:
    if Re <= 2300:
        return 64.0 / Re
    if Re >= 4000:
        return f_pet(Re)
    f1 = 64.0 / 2300.0
    f2 = f_pet(4000.0)
    return f1 + ((f2 - f1) * (Re - 2300.0)) / 1700.0


def nu_g(Re: float, Pr: float) -> float:
    f = f_pet(Re)
    return ((f / 8.0) * (Re - 1000.0) * Pr) / (1.0 + 12.7 * math.sqrt(f / 8.0) * (Pr ** (2.0 / 3.0) - 1.0))


def nu_interno(Re: float, Pr: float) -> float:
    if Re < 2300:
        return 3.66
    if Re < 3000:
        w = (Re - 2300.0) / 700.0
        return (1.0 - w) * 3.66 + w * nu_g(3000.0, Pr)
    return nu_g(Re, Pr)


def calcular(par: Dict[str, Any], sin_geom: bool = False) -> Dict[str, Any]:
    v = validar(par, sin_geom=sin_geom)
    if v["errores"]:
        return {"ok": False, "errores": v["errores"], "avisos": v["avisos"]}

    g = v["geo"]
    warn: List[str] = []

    mol = (par["OUR"] * par["Vw"]) / 1000.0 / 3600.0
    est = estequiometria(par)
    Qo2 = mol * BD["fermentacion"]["kJporMolO2"] * 1000.0
    Qest = mol * est["kJmolO2"] * 1000.0
    if par["metodo"] == "manual":
        Qmet = par["Qman"] * 1000.0
    elif par["metodo"] == "o2":
        Qmet = Qo2
    else:
        Qmet = Qest

    # Agitación
    usaB = par["rhob"] > 0 and par["cpb"] > 0 and par["kb"] > 0 and par["mub"] > 0
    if usaB:
        caldo = {
            "rho": par["rhob"],
            "cp": par["cpb"] * 1000.0,
            "k": par["kb"],
            "mu": par["mub"],
            "Pr": (par["mub"] * par["cpb"] * 1000.0) / par["kb"],
        }
    else:
        caldo = prop_agua(par["Tobj"])

    Ni = par["rpm"] / 60.0
    Np = BD["impulsores"][par["impulsor"]]["Np"]
    ReA = (caldo["rho"] * Ni * (g["Dimp"] ** 2)) / caldo["mu"]
    P0 = Np * caldo["rho"] * (Ni ** 3) * (g["Dimp"] ** 5)
    Qg = (par["aire"] * par["Vw"]) / 1000.0 / 60.0
    M = BD["agitacion"]
    Pg = M["C"] * (((P0 * P0 * Ni * (g["Dimp"] ** 3)) / (Qg ** M["e"])) ** M["m"])
    Pagit = (par["Pvol"] * par["Vw"]) / 1000.0 if par["Pvol"] > 0 else Pg
    Qagit = par["phi"] * Pagit
    Qotros = par["Qotros"]
    Q = Qmet + Qagit + Qotros
    masa = (caldo["rho"] * par["Vw"]) / 1000.0
    dTdt = (Q / (masa * caldo["cp"])) * 3600.0

    # Agua
    w = prop_agua((par["Tin"] + par["Tout"]) / 2.0)
    mdot = Q / (w["cp"] * (par["Tout"] - par["Tin"]))
    caudalLmin = (mdot / w["rho"]) * 1000.0 * 60.0
    di = g["De"] - (2.0 * par["e"]) / 1000.0
    Af = (math.pi * di * di) / 4.0
    mc = mdot / par["ncir"]
    vel = mc / (w["rho"] * Af)
    Rei = (4.0 * mc) / (math.pi * di * w["mu"])
    f = f_darcy(Rei)

    # Coeficientes
    dT1 = par["Tobj"] - par["Tout"]
    dT2 = par["Tobj"] - par["Tin"]
    dtlm = dt_media_log(dT1, dT2)
    Nui = nu_interno(Rei, w["Pr"])
    hi = (Nui * w["k"]) / di
    Dean = Rei * math.sqrt(di / g["Dc"])
    Rfo = par["Rfo"] * 1e-4
    Rfi = par["Rfi"] * 1e-4
    Nub = 0.9 * (ReA ** 0.62) * (caldo["Pr"] ** 0.33)

    kp = k_pared(par["material"], (par["Tobj"] + (par["Tin"] + par["Tout"]) / 2.0) / 2.0, par["kpar"])
    visc = 1.0
    Twe = float(par["Tobj"])
    Twi = float(par["Tobj"])
    Nuo = Nub
    ho = 0.0
    Rint = 0.0
    Rpar = 0.0
    Rext = 0.0
    Rtot = 0.0
    U = 0.0

    for _ in range(6):
        Nuo = Nub * visc
        ho = (Nuo * caldo["k"]) / g["Di"]
        Rint = g["De"] / (di * hi)
        Rpar = (g["De"] * math.log(g["De"] / di)) / (2.0 * kp)
        Rext = 1.0 / ho
        Rtot = Rint + Rpar + Rext + Rfo + (g["De"] / di) * Rfi
        U = 1.0 / Rtot
        flujo = U * dtlm
        Twe = par["Tobj"] - flujo * (Rext + Rfo)
        Twi = Twe - flujo * Rpar
        kp = k_pared(par["material"], (Twe + Twi) / 2.0, par["kpar"])
        if par["muwr"] > 0:
            visc = (1.0 / par["muwr"]) ** 0.14
        elif usaB:
            visc = 1.0
        else:
            visc = (caldo["mu"] / prop_agua(Twe)["mu"]) ** 0.14

    # Diseño
    Areq = Q / (U * dtlm)
    Lreq = Areq / (math.pi * g["De"])
    Lvuelta = math.sqrt((math.pi * g["Dc"]) ** 2 + g["p"] ** 2)
    Nteo = Lreq / Lvuelta
    Nreal = math.ceil(Nteo - 1e-9)
    Linst = Nreal * Lvuelta
    Ainst = math.pi * g["De"] * Linst
    Qcap = U * Ainst * dtlm
    S = Qcap / Q

    dPfric = (f * (Linst / par["ncir"] / di) * w["rho"] * vel * vel) / 2.0
    qd = (w["rho"] * vel * vel) / 2.0
    dPloc = par["SK"] * qd
    dPel = w["rho"] * 9.80665 * par["dz"]
    dPtot = dPfric + dPloc + dPel
    Pbomba = (dPtot * (mdot / w["rho"])) / par["eta"]

    verif: List[Dict[str, Any]] = []
    mCont = w["rho"] * vel * Af * par["ncir"]
    Qagua = mdot * w["cp"] * (par["Tout"] - par["Tin"])
    dOpt = math.sqrt((4.0 * mc) / (w["rho"] * math.pi * 1.5))

    verif.append({
        "ok": abs(mCont - mdot) / mdot < 1e-6,
        "t": "Continuidad: ρ·v·A reproduce el gasto másico",
        "v": f"{mCont * 1000:.4g} g/s vs {mdot * 1000:.4g} g/s",
        "msg": "El caudal no es congruente con la velocidad (continuidad).",
    })
    verif.append({
        "ok": abs(Qagua - Q) / Q < 1e-6,
        "t": "Balance de energía del agua: ṁ·cp·ΔT = Q",
        "v": f"{Qagua:.5g} W vs {Q:.5g} W",
        "msg": "El agua no retira la carga de calor calculada.",
    })
    verif.append({
        "ok": 0.5 <= vel <= 2.5,
        "t": "Velocidad del agua entre 0,5 y 2,5 m/s",
        "v": f"{vel:.2f} m/s",
        "msg": f"Velocidad del agua incongruente con el caudal: {vel:.2f} m/s (rango 0,5–2,5). Para ≈1,5 m/s el diámetro interior sería ≈ {dOpt * 1000:.1f} mm, o aumenta los circuitos en paralelo (hoy {par['ncir']}).",
    })
    if par["Qdisp"] > 0:
        md = (par["Qdisp"] / 3600.0) * w["rho"]
        Rfl = md / mdot
        Tsd = par["Tin"] + Q / (md * w["cp"])
        verif.append({
            "ok": Rfl >= 1,
            "t": "Caudal disponible ≥ requerido (R = ṁdisp/ṁreq)",
            "v": f"R = {Rfl:.2f} · Tsal,disp = {Tsd:.1f} °C",
            "msg": f"El caudal disponible ({par['Qdisp']} m³/h) es menor que el requerido ({(mdot / w['rho'] * 3600):.1f} m³/h): el agua saldría a {Tsd:.1f} °C.",
        })
    verif.append({
        "ok": dPtot > 0,
        "t": "ΔP total positivo (el circuito requiere bomba)",
        "v": f"{dPtot / 1000:.2f} kPa",
        "msg": "ΔP total ≤ 0: la elevación Δz compensa las pérdidas; revisa Δz y ΣK.",
    })
    verif.append({
        "ok": Qcap >= Q * (1 - 1e-9),
        "t": "Capacidad instalada ≥ carga (S ≥ 1)",
        "v": f"S = {S:.3f}",
        "msg": "El serpentín instalado no cubre la carga.",
    })
    verif.append({
        "ok": par["Tin"] < Twe < par["Tobj"],
        "t": "Temperatura de pared entre el agua y el caldo",
        "v": f"{Twe:.1f} °C",
        "msg": "Temperatura de pared fuera del intervalo físico: revisa las temperaturas.",
    })

    Hserp = (Nreal - 1) * g["p"] + g["De"]
    L = longitud_helice(par["N"], g["Dc"], g["p"])
    A = area_serpentin(g["De"], L)

    if vel < 0.5 or vel > 2.5:
        warn.append(f"La velocidad del agua ({vel:.2f} m/s) está fuera de 0,5–2,5 m/s: cambia el diámetro interior o reparte el caudal en circuitos en paralelo.")
    if Rei < 3000 or w["Pr"] < 0.5 or w["Pr"] > 2000:
        warn.append(f"Re del agua = {round(Rei)}: Gnielinski se usa fuera de su rango (Re 3000–5×10⁶); el resultado es orientativo.")
    if ReA < 1e4:
        warn.append(f"Re de agitación = {round(ReA)}: menor que 10 000, el régimen no es turbulento y Np y la correlación de h exterior pueden no aplicar.")
    if Hserp + 2 * g["De"] > g["Hl"]:
        warn.append(f"El serpentín necesario ({Hserp * 100:.1f} cm de alto más holguras) no cabe en el nivel de líquido ({g['Hl'] * 100:.1f} cm): aumenta Dc, el paso o usa tubería más gruesa.")

    return {
        "ok": True,
        "avisos": v["avisos"],
        "warn": warn,
        "geo": g,
        "est": est,
        "mol": mol,
        "Qo2": Qo2,
        "Qest": Qest,
        "Qmet": Qmet,
        "ReA": ReA,
        "P0": P0,
        "Pg": Pg,
        "Qg": Qg,
        "Qagit": Qagit,
        "Qotros": Qotros,
        "Q": Q,
        "masa": masa,
        "dTdt": dTdt,
        "mdot": mdot,
        "caudalLmin": caudalLmin,
        "di": di,
        "Af": Af,
        "vel": vel,
        "Rei": Rei,
        "f": f,
        "dPfric": dPfric,
        "Nui": Nui,
        "hi": hi,
        "Dean": Dean,
        "Nuo": Nuo,
        "ho": ho,
        "kp": kp,
        "Rfo": Rfo,
        "Rfi": Rfi,
        "Rext": Rext,
        "Rpar": Rpar,
        "Rint": Rint,
        "Rtot": Rtot,
        "U": U,
        "dT1": dT1,
        "dT2": dT2,
        "dtlm": dtlm,
        "Areq": Areq,
        "Lreq": Lreq,
        "Lvuelta": Lvuelta,
        "Nteo": Nteo,
        "Nreal": Nreal,
        "Nreq": Nreal,
        "Linst": Linst,
        "Ainst": Ainst,
        "Qcap": Qcap,
        "S": S,
        "Hserp": Hserp,
        "L": L,
        "A": A,
        "suficiente": A >= Areq,
        "w": w,
        "caldo": caldo,
        "mc": mc,
        "usaB": usaB,
        "Pagit": Pagit,
        "qd": qd,
        "dPloc": dPloc,
        "dPel": dPel,
        "dPtot": dPtot,
        "Pbomba": Pbomba,
        "verif": verif,
        "Twe": Twe,
        "Twi": Twi,
        "visc": visc,
        "mCont": mCont,
        "Qagua": Qagua,
    }


METAS: List[Dict[str, Any]] = [
    {"id": "Q", "et": "Carga total de calor Q", "u": "kW", "f": lambda c: c["Q"] / 1000.0},
    {"id": "Qmet", "et": "Calor metabólico", "u": "kW", "f": lambda c: c["Qmet"] / 1000.0},
    {"id": "Qagit", "et": "Calor de agitación", "u": "kW", "f": lambda c: c["Qagit"] / 1000.0},
    {"id": "Pagit", "et": "Potencia de agitación", "u": "kW", "f": lambda c: c["Pagit"] / 1000.0},
    {"id": "caudal", "et": "Caudal de agua requerido", "u": "m³/h", "f": lambda c: (c["mdot"] / c["w"]["rho"]) * 3600.0},
    {"id": "vel", "et": "Velocidad del agua en el tubo", "u": "m/s", "f": lambda c: c["vel"]},
    {"id": "Rei", "et": "Re del agua", "u": "–", "f": lambda c: c["Rei"]},
    {"id": "hi", "et": "h interior (agua)", "u": "W/(m²·K)", "f": lambda c: c["hi"]},
    {"id": "ho", "et": "h exterior (caldo)", "u": "W/(m²·K)", "f": lambda c: c["ho"]},
    {"id": "U", "et": "Coeficiente global U", "u": "W/(m²·K)", "f": lambda c: c["U"]},
    {"id": "dtlm", "et": "ΔT media logarítmica", "u": "K", "f": lambda c: c["dtlm"]},
    {"id": "Twe", "et": "Temperatura de pared exterior", "u": "°C", "f": lambda c: c["Twe"]},
    {"id": "Areq", "et": "Área requerida", "u": "m²", "f": lambda c: c["Areq"]},
    {"id": "Lreq", "et": "Longitud de tubo requerida", "u": "m", "f": lambda c: c["Lreq"]},
    {"id": "Nteo", "et": "Vueltas teóricas", "u": "–", "f": lambda c: c["Nteo"]},
    {"id": "dPtot", "et": "Caída de presión total", "u": "kPa", "f": lambda c: c["dPtot"] / 1000.0},
    {"id": "Pbomba", "et": "Potencia hidráulica de bomba", "u": "W", "f": lambda c: c["Pbomba"]},
    {"id": "dTdt", "et": "Calentamiento si falla el enfriamiento", "u": "K/h", "f": lambda c: c["dTdt"]},
]

NO_DESPEJABLES = ["L", "N"]


def resolver_despeje(
    par: Dict[str, Any],
    k: str,
    meta_id: str,
    target: Optional[float],
    lo: Optional[float] = None,
    hi: Optional[float] = None,
) -> Dict[str, Any]:
    m = next((x for x in METAS if x["id"] == meta_id), None)
    C = CAMPOS.get(k)
    if not m or not C:
        return {"ok": False, "msg": "Elige una variable y una meta."}
    if target is None or not _es_num(target):
        return {"ok": False, "msg": "Escribe el valor de la meta como número."}

    lo_val = float(lo) if (lo is not None and _es_num(lo)) else float(C["min"])
    hi_val = float(hi) if (hi is not None and _es_num(hi)) else float(C["max"])
    if not (lo_val < hi_val):
        return {"ok": False, "msg": "El límite inferior debe ser menor que el superior."}

    fn: Callable[[Dict[str, Any]], float] = m["f"]

    def ev(x: float) -> float:
        p2 = dict(par)
        p2[k] = x
        r = calcular(p2, sin_geom=True)
        return fn(r) if r["ok"] else float("nan")

    lo2 = max(hi_val * 1e-6, (C.get("paso", 1e-3) or 1e-3) / 10.0) if lo_val <= 0 else lo_val
    geo = lo2 > 0 and (hi_val / lo2) > 20
    n = 160
    pts = [lo2 * ((hi_val / lo2) ** (i / n)) if geo else lo2 + ((hi_val - lo2) * i) / n for i in range(n + 1)]
    val = [ev(x) for x in pts]
    fin = [v for v in val if math.isfinite(v)]
    if not fin:
        p2 = dict(par)
        p2[k] = min(hi_val, max(lo2, float(par[k])))
        r = calcular(p2, sin_geom=True)
        extra = (" " + r["errores"][0]["msg"]) if r.get("errores") else ""
        return {"ok": False, "msg": "Con estos datos el cálculo no es válido en todo el intervalo." + extra}

    if max(fin) - min(fin) < 1e-12 * max(1.0, abs(fin[0])):
        return {"ok": False, "msg": f"{C['etiqueta']} no afecta a \"{m['et']}\" con la configuración actual (por ejemplo, un dato opcional desactivado)."}

    raices = []
    prev = -1
    for i in range(n + 1):
        if not math.isfinite(val[i]):
            continue
        d = val[i] - target
        if d == 0:
            raices.append([pts[i], pts[i]])
        elif prev >= 0 and (val[prev] - target) * d < 0:
            raices.append([pts[prev], pts[i]])
        prev = i

    if not raices:
        return {
            "ok": False,
            "msg": f"Ninguna {C['etiqueta'].lower()} entre {lo2:.4g} y {hi_val:g} {C['unidad']} da {target:g} {m['u']}. Con ese intervalo, \"{m['et']}\" va de {min(fin):.4g} a {max(fin):.4g} {m['u']}.",
        }

    a, b = raices[0]
    if a != b:
        for _ in range(100):
            mid = (a + b) / 2.0
            fm = ev(mid) - target
            fa = ev(a) - target
            if not math.isfinite(fm):
                b = mid
                continue
            if fa * fm <= 0:
                b = mid
            else:
                a = mid

    x = (a + b) / 2.0
    redondeo = False
    if k == "ncir":
        x = math.ceil(x - 1e-9)
        redondeo = True

    comprobado = ev(x)
    otras = [(r[0] + r[1]) / 2.0 for r in raices[1:]]
    return {
        "ok": True,
        "x": x,
        "comprobado": comprobado,
        "redondeo": redondeo,
        "meta": {"id": m["id"], "et": m["et"], "u": m["u"]},
        "campo": C,
        "soluciones": len(raices),
        "otras": otras,
    }
