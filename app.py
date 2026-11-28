"""Punto de entrada para ejecutar la versión Python del Biorreactor REDS."""

import argparse
from biorreactor_py.server import run_server


def main() -> None:
    parser = argparse.ArgumentParser(description="Biorreactor con serpentín helicoidal · REDS (Python)")
    parser.add_argument("--host", default="0.0.0.0", help="Host de escucha (por defecto 0.0.0.0)")
    parser.add_argument("--port", type=int, default=8000, help="Puerto HTTP (por defecto 8000)")
    args = parser.parse_args()
    run_server(host=args.host, port=args.port)


if __name__ == "__main__":
    main()
