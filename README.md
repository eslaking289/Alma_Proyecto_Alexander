# Biorreactor con serpentín helicoidal · REDS

Aplicación interactiva de diseño térmico e hidráulico de un biorreactor con serpentín helicoidal para fermentación aeróbica. Funciona **100 % en el cliente** (sin backend ni conexión a internet) con cálculo en tiempo real, análisis de sensibilidad, verificación contra el Problema 9.13 de Doran (2013), despeje inverso por bisección, esquema técnico interactivo y ejecutable nativo para Windows.

## Descarga directa (GitHub y ejecutable Windows)

- **Ejecutable nativo Windows (.exe, descarga directa en GitHub):** [Descargar `Biorreactor_REDS.exe` (Windows 64 bits · ~405 KB)](./public/Biorreactor_REDS.exe?raw=true)
- **HTML autónomo v8.1 (descarga directa en GitHub):** [Descargar `Biorreactor_v8_1_REDS_1a728045.html`](./public/assets/aistudio/Biorreactor_v8_1_REDS_1a728045.html?raw=true)
- **Link directo externo al `.exe` compilado:** https://ais-pre-exbtixxdrkmm2sdzjo7cfn-335545302845.us-west1.run.app/Biorreactor_REDS.exe

> **Nota para URL absoluta en GitHub:** una vez subido a tu repositorio de GitHub, el enlace directo en formato `raw.githubusercontent.com` sigue la forma:
> `https://raw.githubusercontent.com/<USUARIO>/<REPOSITORIO>/main/public/Biorreactor_REDS.exe`

### Qué incluye `Biorreactor_REDS.exe`

- Binario nativo de **Windows 64 bits (x86-64 GUI)** ligero (~405 KB), sin instalador ni dependencias externas.
- Lleva incrustados el HTML autónomo completo (v8.1), el ícono multirresolución (`256×256` a `16×16`), manifiesto DPI `PerMonitorV2` y `WebView2Loader.dll`.
- Al abrirse en Windows 10/11 extrae sus recursos locales en `%LOCALAPPDATA%\BiorreactorREDS\` y abre una ventana nativa con **WebView2** (con respaldo automático hacia Microsoft Edge o Google Chrome en modo `--app=` si WebView2 Runtime no está presente).

## Estructura del proyecto

- `src/`: aplicación React + TypeScript con el motor de cálculo térmico/hidráulico (`src/engine/`), panel de despeje (`src/components/DespejePanel.tsx`), gráfica de sensibilidad (`src/components/SensibilidadPanel.tsx`), verificación Doran y casos precargados (`src/components/VerificacionPanel.tsx`) y esquema SVG interactivo (`src/components/FlatSchematic.tsx`).
- `public/Biorreactor_REDS.exe`: ejecutable nativo precompilado para descarga directa desde este repositorio.
- `public/assets/aistudio/Biorreactor_v8_1_REDS_1a728045.html`: versión HTML autónoma embebida en el ejecutable.
- `windows-app/native/`: código fuente Win32 C (`biorreactor.c`), script de recursos (`resource.rc`), manifiesto (`app.manifest`), ícono (`app.ico`) y script de compilación (`build.sh`).

## Desarrollo local y pruebas

```bash
npm install
npm run dev
```

Verificación de tipos, compilación y pruebas unitarias:

```bash
npm run lint
npm run build
npx tsx --test src/helpers.test.ts src/engine/calculos.test.ts
```

## Recompilar el ejecutable nativo `.exe` (desde Linux con `mingw-w64`)

Requiere `mingw-w64` (`x86_64-w64-mingw32-gcc-win32`, `x86_64-w64-mingw32-windres`):

```bash
bash windows-app/native/build.sh
```

El script regenera `public/Biorreactor_REDS.exe` listo para su distribución en GitHub.
