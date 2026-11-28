"""Pruebas unitarias para verificar la paridad exacta con la versión HTML."""

import math
import unittest

from biorreactor_py.calculos import (
    calcular,
    dt_media_log,
    longitud_helice,
    resolver_despeje,
    sincronizar,
    validar,
)
from biorreactor_py.datos import VALORES_ILUSTRATIVOS, estequiometria, k_pared, prop_agua
from biorreactor_py.render import js_sig4, render_calc_html, render_flat_svg_inner, render_kpis
from biorreactor_py.server import compute_payload, estado_payload


class TestBiorreactorPython(unittest.TestCase):
    def setUp(self) -> None:
        self.par = sincronizar({**VALORES_ILUSTRATIVOS, "L": 0}, "N")

    def test_propiedades_y_estequiometria(self) -> None:
        w = prop_agua(12.5)
        self.assertAlmostEqual(w["rho"], 999.4, places=2)
        self.assertAlmostEqual(k_pared("ss316", 23.79, 17), 13.34, delta=0.05)
        est = estequiometria(self.par)
        self.assertTrue(est["ok"])
        self.assertAlmostEqual(est["a"], 2.1552, delta=0.001)

    def test_calculo_ilustrativo_paridad_html(self) -> None:
        c = calcular(self.par)
        self.assertTrue(c["ok"])
        self.assertAlmostEqual(c["Q"], 768.42, delta=0.3)
        self.assertAlmostEqual(c["caudalLmin"], 2.203, delta=0.01)
        self.assertAlmostEqual(c["vel"], 0.529, delta=0.005)
        self.assertAlmostEqual(c["U"], 926.7, delta=1.0)
        self.assertAlmostEqual(c["Areq"], 0.04771, delta=0.0005)
        self.assertAlmostEqual(c["Lreq"], 1.196, delta=0.005)
        self.assertEqual(c["Nreal"], 2)
        self.assertAlmostEqual(c["S"], 1.157, delta=0.005)
        self.assertAlmostEqual(c["Twe"], 24.94, delta=0.1)
        self.assertAlmostEqual(c["L"], 5.534, delta=0.01)
        self.assertAlmostEqual(c["A"], 0.2208, delta=0.001)
        self.assertTrue(all(v["ok"] for v in c["verif"]))

    def test_sincronizacion_n_l(self) -> None:
        L = longitud_helice(8, 0.22, 0.03)
        self.assertAlmostEqual(L, 5.534, delta=0.005)
        p2 = sincronizar({**self.par, "L": 10.0}, "L")
        self.assertAlmostEqual(p2["N"], 10.0 / math.sqrt((math.pi * 0.22) ** 2 + 0.03 ** 2), places=6)

    def test_validacion_errores(self) -> None:
        bad = {**self.par, "Tout": 35}
        v = validar(bad)
        self.assertTrue(any(e["campo"] == "Tout" for e in v["errores"]))

        bad_vw = {**self.par, "Vw": 500}
        v2 = validar(bad_vw)
        self.assertTrue(any(e["campo"] == "Vw" for e in v2["errores"]))

    def test_despeje_biseccion(self) -> None:
        r = resolver_despeje(self.par, "De", "vel", 1.0)
        self.assertTrue(r["ok"])
        self.assertAlmostEqual(r["comprobado"], 1.0, delta=1e-4)

        r_ncir = resolver_despeje(self.par, "ncir", "vel", 0.3)
        self.assertTrue(r_ncir["ok"])
        self.assertTrue(r_ncir["redondeo"])
        self.assertEqual(r_ncir["x"], 2)

        r_fail = resolver_despeje(self.par, "De", "vel", 1e8)
        self.assertFalse(r_fail["ok"])

    def test_render_svg_kpis_y_html(self) -> None:
        c = calcular(self.par)
        svg = render_flat_svg_inner(self.par)
        self.assertIn('data-part="coil"', svg["svgInner"])
        self.assertIn('data-part="impeller"', svg["svgInner"])
        kpis = render_kpis(self.par, c)
        self.assertEqual(len(kpis), 6)
        self.assertEqual(kpis[0]["val"], "768")
        calc_html = render_calc_html(self.par, c)
        self.assertIn("1. Calor metabólico", calc_html)
        self.assertIn("6. Verificaciones de congruencia", calc_html)
        self.assertEqual(js_sig4(110423.4), "1.104e+5")
        self.assertEqual(js_sig4(768.42), "768.4")
        self.assertAlmostEqual(dt_media_log(15.0, 15.0), 15.0)

    def test_server_payloads(self) -> None:
        est = estado_payload()
        self.assertTrue(est["inicial"]["valid"])
        err_p = compute_payload({**self.par, "Tout": None})
        self.assertFalse(err_p["valid"])
        self.assertGreater(len(err_p["errores"]), 0)


if __name__ == "__main__":
    unittest.main()
