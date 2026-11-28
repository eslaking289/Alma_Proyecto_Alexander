# Compilar instalador nativo `.exe` para Windows (opcional)

Si quieres generar un instalador `.exe` tradicional (además de la instalación directa desde la app web o el paquete ZIP portable):

```powershell
cd windows-app
npm install
npm run dist:win
```

Esto generará el instalador NSIS y el ejecutable portable `.exe` dentro de `windows-app/dist/`, cargando directamente el HTML autónomo sin servidor ni Python.
