# Biorreactor con serpentín helicoidal · REDS

Herramienta interactiva de diseño térmico e hidráulico de un biorreactor con serpentín helicoidal para fermentación aeróbica. Funciona **100 % en el cliente** (sin backend ni conexión a internet) con cálculo en tiempo real, validación de coherencia, despeje inverso por bisección, esquema técnico interactivo y aplicación nativa para Windows.

## Descarga directa para Windows (`.exe` nativo)

- **Descarga directa (en la app desplegada):** [`/Biorreactor_REDS.exe`](./public/Biorreactor_REDS.exe)
- **URL directa de la app:** https://ais-pre-exbtixxdrkmm2sdzjo7cfn-335545302845.us-west1.run.app/Biorreactor_REDS.exe
- **Desde la interfaz web:** haz clic en el botón **Descargar .EXE** de la barra superior o abre **Opciones Windows** para ver también el enlace directo, el paquete `.zip` portátil y el `.html` autónomo.

### Qué incluye `Biorreactor_REDS.exe`

- Binario nativo de **Windows 64 bits (x86-64 GUI)** ligero (~391 KB), sin instalador ni dependencias externas.
- Lleva incrustados el HTML autónomo completo, el ícono multirresolución (`256×256` a `16×16`), manifiesto DPI `PerMonitorV2` y `WebView2Loader.dll`.
- Al abrirse en Windows 10/11 extrae sus recursos locales en `%LOCALAPPDATA%\BiorreactorREDS\` y abre una ventana nativa con **WebView2** (con respaldo automático hacia Microsoft Edge o Google Chrome en modo `--app=` si WebView2 Runtime no está presente).

## Otras formas de uso sin conexión

1. **Instalación PWA (Edge / Chrome):** abre la aplicación web y selecciona *Instalar app* desde el navegador o la barra superior para fijarla en el Menú Inicio y usarla sin internet.
2. **Paquete portátil (`.zip`):** desde **Opciones Windows → Paquete .zip** obtienes `Biorreactor_REDS_Windows.zip` con el HTML único, `Abrir_App_Windows.bat` y `Crear_Acceso_Directo.bat`.
3. **HTML único:** descarga `Biorreactor_REDS.html` directamente desde **Opciones Windows → Solo HTML único** y ábrelo en cualquier navegador.

## Estructura del proyecto

- `src/`: aplicación React + TypeScript con el motor de cálculo térmico/hidráulico (`src/engine/`), panel de despeje (`src/components/DespejePanel.tsx`), esquema SVG interactivo (`src/components/FlatSchematic.tsx`) y modal de descarga Windows (`src/components/WindowsAppModal.tsx`).
- `public/Biorreactor_REDS.exe`: ejecutable nativo precompilado servido directamente en `/Biorreactor_REDS.exe`.
- `public/assets/aistudio/Biorreactor_v6_1_REDS_copy_90d95ffd.html`: versión HTML autónoma embebida en el ejecutable y en el paquete portátil.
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

El script regenera `public/Biorreactor_REDS.exe` listo para su distribución y descarga directa.
