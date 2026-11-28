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
        title="Descargar HTML independiente y lanzador para Windows"
      >
        Paquete Windows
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
          title="Descargar HTML independiente y lanzador para Windows"
        >
          App Windows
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
      title="Instalar en Windows o descargar el HTML como app independiente"
    >
      App Windows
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
            <span className="win-kicker">Escritorio Windows · 100% HTML local</span>
            <h2 id="win-modal-title">Usar como app de Windows</h2>
          </div>
          <button className="btn" type="button" onClick={onClose} aria-label="Cerrar ventana de App Windows">
            Cerrar
          </button>
        </div>

        <div className="win-grid">
          <section className="win-card">
            <h3>Opción 1 · Paquete portátil para Windows (.zip)</h3>
            <p className="hint">
              Descarga el HTML único original junto con un lanzador nativo de Windows (<code>Abrir_App_Windows.bat</code>) que lo abre en ventana propia sin barra de direcciones ni pestañas, más un creador de acceso directo para el Escritorio.
            </p>
            <div className="win-actions">
              <button
                className="btn btn-acc"
                type="button"
                disabled={downloadingZip}
                onClick={() => void handleZipDownload()}
              >
                {downloadingZip ? 'Generando ZIP…' : 'Descargar paquete Windows (.zip)'}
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

          <section className="win-card">
            <h3>Opción 2 · Instalar en Windows (Edge / Chrome)</h3>
            {isInstalled ? (
              <p className="status" data-s="coherente">
                Esta aplicación ya está ejecutándose instalada en modo ventana independiente.
              </p>
            ) : isInstallable ? (
              <>
                <p className="hint">
                  Tu navegador permite instalar esta app en el Menú Inicio y la barra de tareas de Windows para usarla sin conexión.
                </p>
                <button className="btn btn-acc" type="button" onClick={() => void install()}>
                  Instalar ahora en Windows
                </button>
              </>
            ) : (
              <>
                <ol className="win-steps">
                  <li>
                    En <b>Microsoft Edge</b>: menú <code>⋯</code> → <b>Aplicaciones</b> → <b>Instalar este sitio como una aplicación</b>.
                  </li>
                  <li>
                    En <b>Google Chrome</b>: menú <code>⋮</code> → <b>Enviar, guardar y compartir</b> → <b>Instalar página como app</b>.
                  </li>
                </ol>
                <p className="hint win-note">
                  Se fijará en el Menú Inicio y la barra de tareas de Windows y funcionará incluso sin internet.
                </p>
              </>
            )}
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
