"""Servidor HTTP en Python estándar (sin dependencias externas)."""

import json
import math
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any, Dict, Optional

from .calculos import METAS, NO_DESPEJABLES, calcular, resolver_despeje, sincronizar, validar
from .datos import (
    BD,
    CAMPOS,
    COMPONENTES,
    FORM,
    FSEL,
    GRUPOS,
    META_POR_DEFECTO,
    ORDEN_COMPONENTES,
    VALORES_ILUSTRATIVOS,
)
from .render import (
    build_calc_data,
    build_flat_scene,
    render_calc_html,
    render_flat_svg_inner,
    render_kpis,
    render_readout,
    render_sys_lines,
)
from .standalone_html import STANDALONE_HTML


def _sanitize_json(obj: Any) -> Any:
    if isinstance(obj, float):
        return obj if math.isfinite(obj) else None
    if isinstance(obj, dict):
        return {k: _sanitize_json(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [_sanitize_json(v) for v in obj]
    return obj


def _normalize_par(raw_par: Dict[str, Any], edited: str = "N") -> Dict[str, Any]:
    par: Dict[str, Any] = dict(VALORES_ILUSTRATIVOS)
    for k, v in (raw_par or {}).items():
        if k in CAMPOS:
            if v is None or isinstance(v, bool):
                par[k] = float("nan")
            elif isinstance(v, (int, float)):
                par[k] = float(v)
            else:
                try:
                    par[k] = float(str(v).strip().replace(",", "."))
                except ValueError:
                    par[k] = float("nan")
        else:
            par[k] = v

    if (
        isinstance(par.get("Dc"), (int, float))
        and math.isfinite(par["Dc"])
        and par["Dc"] > 0
        and isinstance(par.get("p"), (int, float))
        and math.isfinite(par["p"])
        and par["p"] > 0
    ):
        if edited == "L" and isinstance(par.get("L"), (int, float)) and math.isfinite(par["L"]):
            par = sincronizar(par, "L")
        elif isinstance(par.get("N"), (int, float)) and math.isfinite(par["N"]):
            par = sincronizar(par, "N")

    if isinstance(par.get("Tobj"), (int, float)) and math.isfinite(par["Tobj"]):
        par["T0"] = par["Tobj"] + 5.0
    return par


def compute_payload(raw_par: Dict[str, Any], edited: str = "N", sel: Optional[str] = None) -> Dict[str, Any]:
    par = _normalize_par(raw_par, edited=edited)
    v = validar(par)
    if v["errores"]:
        res_err = {"ok": False, "errores": v["errores"], "avisos": v["avisos"]}
        return _sanitize_json(
            {
                "ok": False,
                "valid": False,
                "par": par,
                "errores": v["errores"],
                "avisos": v["avisos"],
                "calcData": build_calc_data(par, res_err),
                "calcHtml": render_calc_html(par, res_err),
            }
        )

    res = calcular(par)
    if res.get("ok"):
        par["caudal"] = res["caudalLmin"]
    flat = render_flat_svg_inner(par, selected_id=sel)
    return _sanitize_json(
        {
            "ok": True,
            "valid": True,
            "par": par,
            "errores": [],
            "avisos": res.get("avisos", []),
            "resultados": res,
            "flatScene": build_flat_scene(par),
            "flatSvgInner": flat["svgInner"],
            "subColor": flat["subColor"],
            "kpis": render_kpis(par, res),
            "sysLines": render_sys_lines(par),
            "readout": render_readout(par, res),
            "calcData": build_calc_data(par, res),
            "calcHtml": render_calc_html(par, res),
        }
    )


def estado_payload() -> Dict[str, Any]:
    init_par = sincronizar({**VALORES_ILUSTRATIVOS, "L": 0}, "N")
    inicial = compute_payload(init_par, edited="N")
    metas_meta = [{"id": m["id"], "et": m["et"], "u": m["u"]} for m in METAS]
    return _sanitize_json(
        {
            "meta": {
                "BD": BD,
                "VALORES_ILUSTRATIVOS": init_par,
                "CAMPOS": CAMPOS,
                "GRUPOS": GRUPOS,
                "FORM": FORM,
                "FSEL": FSEL,
                "COMPONENTES": COMPONENTES,
                "ORDEN_COMPONENTES": ORDEN_COMPONENTES,
                "METAS": metas_meta,
                "NO_DESPEJABLES": NO_DESPEJABLES,
                "META_POR_DEFECTO": META_POR_DEFECTO,
            },
            "inicial": inicial,
        }
    )


class BiorreactorHandler(BaseHTTPRequestHandler):
    def log_message(self, format: str, *args: Any) -> None:  # noqa: A002
        return

    def _send_json(self, payload: Any, status: int = 200) -> None:
        body = json.dumps(payload, ensure_ascii=False, allow_nan=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _send_html(self, html_str: str, status: int = 200) -> None:
        body = html_str.encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _read_json_body(self) -> Dict[str, Any]:
        length = int(self.headers.get("Content-Length", "0") or "0")
        raw = self.rfile.read(length) if length > 0 else b"{}"
        return json.loads(raw.decode("utf-8"))

    def do_GET(self) -> None:
        path = self.path.split("?", 1)[0]
        if path in ("/", "/index.html"):
            self._send_html(STANDALONE_HTML)
        elif path == "/api/health":
            self._send_json({"status": "ok"})
        elif path == "/api/estado":
            self._send_json(estado_payload())
        else:
            self._send_json({"error": "Not found"}, status=404)

    def do_POST(self) -> None:
        path = self.path.split("?", 1)[0]
        try:
            body = self._read_json_body()
        except Exception:
            self._send_json({"ok": False, "error": "JSON inválido"}, status=400)
            return

        if path == "/api/calcular":
            par = body.get("par") or {}
            edited = body.get("edited") or "N"
            sel = body.get("sel")
            self._send_json(compute_payload(par, edited=edited, sel=sel))
        elif path == "/api/despejar":
            par = _normalize_par(body.get("par") or {}, edited="N")
            k = body.get("k", "")
            meta_id = body.get("metaId", "")
            target = body.get("target")
            lo = body.get("lo")
            hi = body.get("hi")
            self._send_json(_sanitize_json(resolver_despeje(par, k, meta_id, target, lo, hi)))
        else:
            self._send_json({"error": "Not found"}, status=404)


def run_server(host: str = "0.0.0.0", port: int = 8000) -> None:
    server = ThreadingHTTPServer((host, port), BiorreactorHandler)
    print(f"Servidor Python de Biorreactor escuchando en http://{host}:{port}", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
