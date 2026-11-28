# Ejecutable nativo `.exe` para Windows

El ejecutable nativo compilado ya se encuentra listo en `/public/Biorreactor_REDS.exe` y también puede descargarse directamente desde la aplicación pulsando **App .EXE Windows** → **Descargar Biorreactor_REDS.exe**.

## Arquitectura de `windows-app/native/`

- `biorreactor.c`: aplicación Win32 GUI nativa en C (`-mwindows`) compatible con WebView2 (Microsoft Edge integrado en Windows 10/11) y respaldo automático hacia Edge/Chrome en modo `--app=` si el equipo no tiene WebView2 Runtime.
- `resource.rc` y `app.manifest`: incrustan dentro del propio `.exe` el ícono multi-resolución (`app.ico`), el manifiesto DPI `PerMonitorV2`, `WebView2Loader.dll` oficial y el HTML autónomo completo.
- `build.sh`: script reproducible para recompilar con `mingw-w64`:

```bash
bash windows-app/native/build.sh
```
