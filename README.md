# Biorreactor REDS

Aplicación web para diseño térmico e hidráulico de un biorreactor con serpentín helicoidal. Incluye PWA, motor de cálculo y host nativo para Windows.

## Descargas

- [Ejecutable Windows x64](./public/Biorreactor_REDS.exe?raw=true)
- [HTML autónomo](./public/assets/aistudio/Biorreactor_v8_1_REDS_1a728045.html?raw=true)

El host nativo requiere Windows x64 y WebView2 Runtime. El ejecutable no está firmado; SmartScreen puede mostrar una advertencia. Si descargaste el archivo de este repositorio, selecciona **Más información → Ejecutar de todas formas**. En equipos administrados esta opción puede estar bloqueada.

## Abrir sin EXE

Requiere Python 3.7 o posterior. Desde la carpeta del proyecto ejecuta:

```bash
python run.py
```

Se abrirá la aplicación en el navegador. Deja la ventana de terminal abierta y pulsa Ctrl+C para cerrarla. El lanzador usa la biblioteca estándar de Python y sirve la interfaz y los cálculos web existentes.

## Desarrollo

Requisitos: Node.js y npm.

```bash
npm install
npm run dev
npm run lint
npm run build
npm test
```

## Compilar para Windows

El código del host está en `windows-app/native/`. La compilación requiere MinGW-w64 x64, windres y el SDK WebView2. Consulta `windows-app/native/build.sh`.

## Estructura

- `src/`: interfaz React/TypeScript, motor y pruebas.
- `windows-app/`: host Win32/WebView2 y aplicación Electron.
- `public/`: HTML autónomo, iconos y ejecutable.

Licencia y contacto: no especificados.
