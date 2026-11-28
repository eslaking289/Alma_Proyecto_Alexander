export interface ZipEntryInput {
  name: string;
  data: string | Uint8Array;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

export function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function toDosDateTime(date: Date): { dosTime: number; dosDate: number } {
  const year = Math.max(1980, date.getFullYear());
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const seconds = Math.floor(date.getSeconds() / 2);
  return {
    dosTime: (hours << 11) | (minutes << 5) | seconds,
    dosDate: ((year - 1980) << 9) | (month << 5) | day,
  };
}

export function createZip(entries: ZipEntryInput[], now = new Date()): Uint8Array {
  const encoder = new TextEncoder();
  const { dosTime, dosDate } = toDosDateTime(now);

  interface PreparedEntry {
    nameBytes: Uint8Array;
    contentBytes: Uint8Array;
    crc: number;
    localHeaderOffset: number;
  }

  const prepared: PreparedEntry[] = [];
  let localOffset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const contentBytes = typeof entry.data === 'string' ? encoder.encode(entry.data) : entry.data;
    const crc = crc32(contentBytes);
    prepared.push({
      nameBytes,
      contentBytes,
      crc,
      localHeaderOffset: localOffset,
    });
    localOffset += 30 + nameBytes.length + contentBytes.length;
  }

  let centralSize = 0;
  for (const item of prepared) {
    centralSize += 46 + item.nameBytes.length;
  }

  const totalSize = localOffset + centralSize + 22;
  const out = new Uint8Array(totalSize);
  const view = new DataView(out.buffer);
  let pos = 0;

  for (const item of prepared) {
    view.setUint32(pos, 0x04034b50, true);
    view.setUint16(pos + 4, 20, true); // version needed: 2.0
    view.setUint16(pos + 6, 0x0800, true); // UTF-8 filename flag
    view.setUint16(pos + 8, 0, true); // compression method: 0 (store)
    view.setUint16(pos + 10, dosTime, true);
    view.setUint16(pos + 12, dosDate, true);
    view.setUint32(pos + 14, item.crc, true);
    view.setUint32(pos + 18, item.contentBytes.length, true);
    view.setUint32(pos + 22, item.contentBytes.length, true);
    view.setUint16(pos + 26, item.nameBytes.length, true);
    view.setUint16(pos + 28, 0, true);
    pos += 30;
    out.set(item.nameBytes, pos);
    pos += item.nameBytes.length;
    out.set(item.contentBytes, pos);
    pos += item.contentBytes.length;
  }

  const centralStart = pos;
  for (const item of prepared) {
    view.setUint32(pos, 0x02014b50, true);
    view.setUint16(pos + 4, 20, true);
    view.setUint16(pos + 6, 20, true);
    view.setUint16(pos + 8, 0x0800, true);
    view.setUint16(pos + 10, 0, true);
    view.setUint16(pos + 12, dosTime, true);
    view.setUint16(pos + 14, dosDate, true);
    view.setUint32(pos + 16, item.crc, true);
    view.setUint32(pos + 20, item.contentBytes.length, true);
    view.setUint32(pos + 24, item.contentBytes.length, true);
    view.setUint16(pos + 28, item.nameBytes.length, true);
    view.setUint16(pos + 30, 0, true);
    view.setUint16(pos + 32, 0, true);
    view.setUint16(pos + 34, 0, true);
    view.setUint16(pos + 36, 0, true);
    view.setUint32(pos + 38, 0, true);
    view.setUint32(pos + 42, item.localHeaderOffset, true);
    pos += 46;
    out.set(item.nameBytes, pos);
    pos += item.nameBytes.length;
  }

  view.setUint32(pos, 0x06054b50, true);
  view.setUint16(pos + 4, 0, true);
  view.setUint16(pos + 6, 0, true);
  view.setUint16(pos + 8, prepared.length, true);
  view.setUint16(pos + 10, prepared.length, true);
  view.setUint32(pos + 12, centralSize, true);
  view.setUint32(pos + 16, centralStart, true);
  view.setUint16(pos + 20, 0, true);

  return out;
}

const crlf = (text: string) => text.replace(/\r?\n/g, '\r\n');

export function buildWindowsPackageEntries(standaloneHtml: string): ZipEntryInput[] {
  const folder = 'Biorreactor_REDS_Windows';

  const launcherBat = crlf(`@echo off
setlocal
set "HTML=%~dp0Biorreactor_REDS.html"
if not exist "%HTML%" (
  echo No se encontro "%HTML%". Extrae todo el archivo ZIP antes de abrir.
  pause
  exit /b 1
)
for %%F in ("%HTML%") do set "URI=file:///%%~fF"
set "URI=%URI:\\=/%"

set "BROWSER="
for %%B in (
  "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe"
  "%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe"
  "%LocalAppData%\\Microsoft\\Edge\\Application\\msedge.exe"
  "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe"
  "%ProgramFiles(x86)%\\Google\\Chrome\\Application\\chrome.exe"
  "%LocalAppData%\\Google\\Chrome\\Application\\chrome.exe"
) do (
  if not defined BROWSER if exist "%%~B" set "BROWSER=%%~B"
)

if defined BROWSER (
  start "" "%BROWSER%" "--app=%URI%"
) else (
  start "" "%HTML%"
)
`);

  const shortcutBat = crlf(`@echo off
setlocal
set "BASE=%~dp0"
if "%BASE:~-1%"=="\\" set "BASE=%BASE:~0,-1%"
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$ws = New-Object -ComObject WScript.Shell; " ^
  "$desk = [Environment]::GetFolderPath('Desktop'); " ^
  "$sc = $ws.CreateShortcut((Join-Path $desk 'Biorreactor REDS.lnk')); " ^
  "$sc.TargetPath = '%BASE%\\Abrir_App_Windows.bat'; " ^
  "$sc.WorkingDirectory = '%BASE%'; " ^
  "$sc.WindowStyle = 7; " ^
  "$sc.Description = 'Biorreactor con serpentin helicoidal (REDS)'; " ^
  "$sc.Save()"
echo.
echo Acceso directo creado en el Escritorio: "Biorreactor REDS"
timeout /t 3 >nul
`);

  const readmeTxt = crlf(`BIORREACTOR CON SERPENTIN HELICOIDAL · REDS (APLICACION PARA WINDOWS)
======================================================================

Contenido del paquete:
  - Biorreactor_REDS.html       Aplicacion HTML autonoma (100% sin internet).
  - Abrir_App_Windows.bat       Abre la app como ventana independiente de Windows (sin pestanas ni barra de direcciones).
  - Crear_Acceso_Directo.bat    Crea un icono "Biorreactor REDS" en el Escritorio de Windows.

Como usar en Windows:
  1. Extrae esta carpeta completa (clic derecho sobre el .zip -> "Extraer todo...").
  2. Haz doble clic en "Abrir_App_Windows.bat" para abrir la aplicacion en modo ventana de escritorio.
  3. Opcional: haz doble clic en "Crear_Acceso_Directo.bat" para poner el acceso directo en tu Escritorio.

Consejo adicional (PWA en Edge o Chrome):
  Si abres esta aplicacion desde la web en Microsoft Edge o Google Chrome,
  también puedes hacer clic en "Instalar app en Windows" para fijarla en el
  Menu Inicio y la barra de tareas con actualizaciones automaticas.
`);

  return [
    { name: `${folder}/Biorreactor_REDS.html`, data: standaloneHtml },
    { name: `${folder}/Abrir_App_Windows.bat`, data: launcherBat },
    { name: `${folder}/Crear_Acceso_Directo.bat`, data: shortcutBat },
    { name: `${folder}/LEEME_WINDOWS.txt`, data: readmeTxt },
  ];
}

export async function downloadWindowsPackage(): Promise<void> {
  const resp = await fetch('/assets/aistudio/Biorreactor_v6_1_REDS_copy_90d95ffd.html');
  if (!resp.ok) {
    throw new Error('No se pudo cargar el HTML base del biorreactor.');
  }
  const html = await resp.text();
  const zipBytes = createZip(buildWindowsPackageEntries(html));
  const copy = new Uint8Array(zipBytes.byteLength);
  copy.set(zipBytes);
  const blob = new Blob([copy.buffer], { type: 'application/zip' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'Biorreactor_REDS_Windows.zip';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
}
