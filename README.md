# Biorreactor con serpentín helicoidal · REDS

Aplicación cliente para apoyar el diseño térmico e hidráulico de un biorreactor con serpentín helicoidal. Incluye interfaz React/TypeScript, motor de cálculo, PWA y host nativo para Windows.

![Lenguaje principal](https://img.shields.io/github/languages/top/eslaking289/Alma_Proyecto_Alexander)

## Funciones

- Cálculo térmico e hidráulico, sensibilidad y casos de verificación incluidos en esta edición.
- Interfaz web con React, TypeScript y Vite.
- Aplicación PWA y ejecutable Windows x64 descargable.

## Descargas

- [Ejecutable Windows x64](./public/Biorreactor_REDS.exe?raw=true)
- [HTML autónomo v8.1](./public/assets/aistudio/Biorreactor_v8_1_REDS_1a728045.html?raw=true)

El EXE es portátil, no un instalador MSI. Requiere Windows x64 y WebView2 Runtime para la vista nativa. El loader está incluido en el ejecutable, pero el runtime no. El archivo no está firmado y Windows podría mostrar SmartScreen.

## Requisitos y desarrollo

Instala Node.js compatible con las dependencias declaradas y ejecuta:

```bash
npm install
npm run dev
```

El servidor usa `http://localhost:3000`. Para validar:

```bash
npm run lint
npm run build
npm test
```

## Compilar el host Windows

El código se encuentra en `windows-app/native/`. La compilación desde Linux requiere MinGW-w64 x64, `windres` y el SDK WebView2; revisa `windows-app/native/build.sh`. El proceso actualiza el ejecutable de `public/`.

## Estructura

- `src/`: interfaz, motor y pruebas TypeScript.
- `windows-app/`: envoltorio Electron opcional y host Win32/WebView2.
- `public/`: HTML autónomo, iconos y binario distribuible.
- `vite.config.ts`: configuración web y PWA.

## Seguridad y configuración

La aplicación funciona del lado del cliente; no añadas secretos reales al repositorio. `.env.example` contiene marcadores de plantilla, no valores de producción.

## Contribución

Crea una rama descriptiva, instala dependencias y ejecuta lint, build y pruebas antes de proponer cambios.

## Firma digital y SmartScreen

El ejecutable actual no está firmado. El flujo manual `.github/workflows/sign-windows.yml` firma el binario en la rama `audit/cleanup-improvements` cuando se configuran en GitHub Actions los secretos `WINDOWS_SIGNING_CERTIFICATE_BASE64` (certificado PFX codificado en Base64) y `WINDOWS_SIGNING_CERTIFICATE_PASSWORD`. Usa un certificado de firma emitido por una autoridad de confianza; los certificados autofirmados no resuelven el aviso. Aun firmado, SmartScreen puede advertir hasta que el editor y los archivos acumulen reputación.

## Aviso de Microsoft Defender SmartScreen

El ejecutable distribuido no está firmado. En la primera descarga, Windows puede mostrar «Windows protegió su PC». Si descargaste el archivo desde este repositorio y verificaste que sea el EXE esperado, selecciona **Más información → Ejecutar de todas formas**. Esta decisión se aplica a ese archivo en esa computadora; no desactives SmartScreen globalmente. En equipos administrados, la política de la organización puede impedir continuar. [Más información sobre la reputación de SmartScreen](https://learn.microsoft.com/windows/apps/package-and-deploy/smartscreen-reputation).

## Licencia y contacto

- Licencia: [COMPLETAR].
- Autor o contacto: [COMPLETAR].
