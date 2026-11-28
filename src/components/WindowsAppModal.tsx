import { useEffect, useState } from 'react';
import { downloadWindowsPackage } from '../engine/zip';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="offline-pill" role="status" aria-live="polite">
      <span className="offline-dot" aria-hidden="true" />
      Sin conexión · Cálculos locales activos
    </div>
  );
}

export function PWAInstallButton({ onOpenWindowsGuide }: { onOpenWindowsGuide: () => void }) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return (
      <button
        className="btn"
        type="button"
        onClick={onOpenWindowsGuide}
        title="Descargar ejecutable .exe nativo o paquete portátil para Windows"
      >
        App .EXE
      </button>
    );
  }

  if (isInstallable) {
    return (
      <>
        <button
          className="btn btn-acc"
          type="button"
          onClick={() => void install()}
          title="Instalar como aplicación de escritorio en Windows"
        >
          Instalar app
        </button>
        <button
          className="btn"
          type="button"
          onClick={onOpenWindowsGuide}
          title="Descargar ejecutable .exe nativo para Windows"
        >
          App .EXE
        </button>
      </>
    );
  }

  if (isIOS) {
    return (
      <>
        <button className="btn" type="button" onClick={() => setShowIOSGuide(true)}>
          Instalar
        </button>
        {showIOSGuide && (
          <div className="win-backdrop" role="dialog" aria-modal="true" aria-labelledby="ios-install-title">
            <div className="win-modal">
              <div className="win-head">
                <h2 id="ios-install-title">Instalar en iPhone / iPad</h2>
                <button className="btn" type="button" onClick={() => setShowIOSGuide(false)}>
                  Cerrar
                </button>
              </div>
              <p>
                1. Pulsa el botón <strong>Compartir</strong> en Safari.
                <br />
                2. Elige <strong>Añadir a pantalla de inicio</strong>.
              </p>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <button
      className="btn btn-acc"
      type="button"
      onClick={onOpenWindowsGuide}
      title="Descargar ejecutable .exe nativo para Windows o instalar la app"
    >
      App .EXE Windows
    </button>
  );
}

interface WindowsAppModalProps {
  open: boolean;
  onClose: () => void;
  onErrorToast: (msg: string) => void;
}

export function WindowsAppModal({ open, onClose, onErrorToast }: WindowsAppModalProps) {
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const [downloadingExe, setDownloadingExe] = useState(false);
  const [downloadingZip, setDownloadingZip] = useState(false);
  const [downloadingHtml, setDownloadingHtml] = useState(false);
  const [doneMsg, setDoneMsg] = useState('');

  useEffect(() => {
    if (!open) {
      setDoneMsg('');
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleExeDownload = async () => {
    setDownloadingExe(true);
    setDoneMsg('');
    try {
      const resp = await fetch('/Biorreactor_REDS.exe');
      if (!resp.ok) throw new Error('No se pudo descargar el ejecutable nativo.');
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'Biorreactor_REDS.exe';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 10000);
      setDoneMsg(
        'Descargado Biorreactor_REDS.exe (Windows 64 bits). Haz doble clic para abrir la app en su ventana nativa sin conexión a internet.',
      );
    } catch (err) {
      onErrorToast(err instanceof Error ? err.message : 'No se pudo descargar el ejecutable .exe.');
    } finally {
      setDownloadingExe(false);
    }
  };

  const handleZipDownload = async () => {
    setDownloadingZip(true);
    setDoneMsg('');
    try {
      await downloadWindowsPackage();
      setDoneMsg(
        'Descargado Biorreactor_REDS_Windows.zip. Extrae la carpeta y abre "Abrir_App_Windows.bat" para usar el HTML como ventana independiente de Windows.',
      );
    } catch (err) {
      onErrorToast(err instanceof Error ? err.message : 'No se pudo generar el paquete Windows.');
    } finally {
      setDownloadingZip(false);
    }
  };

  const handleDirectHtmlDownload = async () => {
    setDownloadingHtml(true);
    setDoneMsg('');
    try {
      const resp = await fetch('/assets/aistudio/Biorreactor_v6_1_REDS_copy_90d95ffd.html');
      if (!resp.ok) throw new Error('No se pudo obtener el HTML autónomo.');
      const html = await resp.text();
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'Biorreactor_REDS.html';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 10000);
      setDoneMsg('Descargado Biorreactor_REDS.html. Ábrelo directo en Edge o Chrome (funciona 100% sin internet).');
    } catch (err) {
      onErrorToast(err instanceof Error ? err.message : 'No se pudo descargar el archivo HTML.');
    } finally {
      setDownloadingHtml(false);
    }
  };

  return (
    <div
      className="win-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="win-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="win-modal">
        <div className="win-head">
          <div>
            <span className="win-kicker">Escritorio Windows 64 bits · Nativo sin conexión</span>
            <h2 id="win-modal-title">Ejecutable .exe y App de Windows</h2>
          </div>
          <button className="btn" type="button" onClick={onClose} aria-label="Cerrar ventana de App Windows">
            Cerrar
          </button>
        </div>

        <div className="win-grid">
          <section className="win-card">
            <h3>Opción 1 · Ejecutable nativo (.exe)</h3>
            <p className="hint">
              Archivo único <code>Biorreactor_REDS.exe</code> (~391 KB) para Windows 10/11 (x64). Lleva todo el HTML incrustado y abre su propia ventana nativa con WebView2 sin instalar nada ni depender de internet.
            </p>
            <div className="win-actions">
              <button
                className="btn btn-acc"
                type="button"
                disabled={downloadingExe}
                onClick={() => void handleExeDownload()}
              >
                {downloadingExe ? 'Descargando .exe…' : 'Descargar Biorreactor_REDS.exe'}
              </button>
            </div>
          </section>

          <section className="win-card">
            <h3>Opción 2 · Paquete portátil (.zip) o instalar web</h3>
            {isInstalled ? (
              <p className="status" data-s="coherente">
                Esta aplicación ya está ejecutándose instalada en modo ventana independiente.
              </p>
            ) : isInstallable ? (
              <button className="btn btn-acc" type="button" onClick={() => void install()}>
                Instalar ahora en Windows
              </button>
            ) : (
              <ol className="win-steps">
                <li>
                  En <b>Microsoft Edge</b>: menú <code>⋯</code> → <b>Aplicaciones</b> → <b>Instalar este sitio</b>.
                </li>
                <li>
                  En <b>Google Chrome</b>: menú <code>⋮</code> → <b>Enviar, guardar y compartir</b> → <b>Instalar página como app</b>.
                </li>
              </ol>
            )}
            <div className="win-actions">
              <button
                className="btn"
                type="button"
                disabled={downloadingZip}
                onClick={() => void handleZipDownload()}
              >
                {downloadingZip ? 'Generando ZIP…' : 'Paquete .zip'}
              </button>
              <button
                className="btn"
                type="button"
                disabled={downloadingHtml}
                onClick={() => void handleDirectHtmlDownload()}
              >
                {downloadingHtml ? 'Descargando…' : 'Solo HTML único'}
              </button>
            </div>
          </section>
        </div>

        {doneMsg && (
          <p className="status" data-s="coherente" role="status">
            {doneMsg}
          </p>
        )}
      </div>
    </div>
  );
}
