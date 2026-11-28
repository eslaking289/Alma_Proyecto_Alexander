#!/usr/bin/env bash
set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$DIR/../.." && pwd)"

x86_64-w64-mingw32-windres \
  --preprocessor=x86_64-w64-mingw32-gcc-win32 \
  --preprocessor-arg=-E \
  --preprocessor-arg=-xc \
  --preprocessor-arg=-DRC_INVOKED \
  "$DIR/resource.rc" \
  -O coff \
  -o "$DIR/resource.res"

x86_64-w64-mingw32-gcc-win32 \
  -O2 -s -Wall -Wextra -Wno-unknown-pragmas \
  -mwindows -municode \
  "$DIR/biorreactor.c" \
  "$DIR/resource.res" \
  -I"$DIR" \
  -o "$ROOT/public/Biorreactor_REDS.exe" \
  -lole32 -luuid -lshell32 -lshlwapi -lgdi32 -luser32 -lkernel32

rm -f "$DIR/resource.res"
ls -lh "$ROOT/public/Biorreactor_REDS.exe"
