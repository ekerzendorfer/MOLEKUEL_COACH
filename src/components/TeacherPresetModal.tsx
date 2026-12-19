import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Download, Play, QrCode, X } from 'lucide-react';
import QRCode from 'qrcode';
import type { Level, PresetFocus, TeacherPreset, TrainingMode } from '../types';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface TeacherPresetModalProps {
  open: boolean;
  onClose: () => void;
  initialPreset: TeacherPreset;
  onApplyPreset: (preset: TeacherPreset) => void;
}

const MODE_OPTIONS: { id: TrainingMode; label: string }[] = [
  { id: 'mixed', label: 'Misch-Modus (alle 4)' },
  { id: 'constructor', label: 'Raumbau-Konstruktor' },
  { id: 'inspector', label: '3D-Inspektor & Hybridisierung' },
  { id: 'dipole', label: '3D-Dipol-Labor' },
  { id: 'swipe', label: 'Fehlersuche-Swipe' },
];

const FOCUS_OPTIONS: { id: PresetFocus; label: string }[] = [
  { id: 'all', label: 'Alle der Stufe' },
  { id: 'organik', label: 'Nur Organik & Konformationen' },
  { id: 'hybridisierung', label: 'Nur Hybridisierung' },
  { id: 'dipol', label: 'Nur Dipol & Symmetrie' },
  { id: 'ion', label: 'Nur Molekülionen' },
  { id: 'oktetterweiterung', label: 'Oktetterweiterung SZ 5–6' },
];

export const TeacherPresetModal: React.FC<TeacherPresetModalProps> = ({
  open,
  onClose,
  initialPreset,
  onApplyPreset,
}) => {
  const [level, setLevel] = useState<Level>(initialPreset.level);
  const [mode, setMode] = useState<TrainingMode>(initialPreset.mode);
  const [focus, setFocus] = useState<PresetFocus>(initialPreset.focus);
  const [copied, setCopied] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const qrCanvasRef = React.useRef<HTMLCanvasElement | null>(null);

  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const directUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    const url = new URL(window.location.href);
    url.search = '';
    url.searchParams.set('level', String(level));
    url.searchParams.set('mode', mode);
    if (focus !== 'all') {
      url.searchParams.set('focus', focus);
    }
    return url.toString();
  }, [level, mode, focus]);

  useEffect(() => {
    if (!open || !directUrl || !qrCanvasRef.current) return;
    QRCode.toCanvas(qrCanvasRef.current, directUrl, {
      margin: 1,
      width: 156,
      color: { dark: '#0f172a', light: '#ffffff' },
    }).catch(() => {
      // Ignore canvas QR render error
    });
  }, [open, directUrl]);

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(directUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md max-h-[90dvh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-xl flex flex-col gap-3.5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <QrCode className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-50">
              Lehrkraft-Preset &amp; Direktlink
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Schließen"
            className="h-9 w-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Level */}
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
            Stufe wählen
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {([1, 2, 3] as Level[]).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevel(lvl)}
                className={`h-10 rounded-xl border text-xs font-semibold transition-colors ${
                  level === lvl
                    ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-600 text-teal-800 dark:text-teal-200'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                Stufe {lvl}
              </button>
            ))}
          </div>
        </div>

        {/* Mode */}
        <div>
          <label htmlFor="preset-mode" className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
            Übungsmodus
          </label>
          <select
            id="preset-mode"
            value={mode}
            onChange={(e) => setMode(e.target.value as TrainingMode)}
            className="w-full h-11 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-medium text-slate-900 dark:text-slate-100"
          >
            {MODE_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Focus */}
        <div>
          <label htmlFor="preset-focus" className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
            Themen-Fokus (optional)
          </label>
          <select
            id="preset-focus"
            value={focus}
            onChange={(e) => {
              const val = e.target.value as PresetFocus;
              setFocus(val);
              if (val === 'oktetterweiterung') setLevel(3);
            }}
            className="w-full h-11 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-medium text-slate-900 dark:text-slate-100"
          >
            {FOCUS_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Offline QR Code + Link */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 flex flex-col items-center gap-2.5">
          <div className="w-40 h-40 rounded-xl bg-white p-2 border border-slate-200 shadow-xs flex items-center justify-center">
            <canvas ref={qrCanvasRef} className="w-full h-full" aria-label="QR-Code für Lehrkraft-Preset" />
          </div>
          <div className="w-full flex items-center gap-1.5">
            <input
              type="text"
              readOnly
              value={directUrl}
              aria-label="Direktlink"
              className="flex-1 h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono-num text-[11px] text-slate-700 dark:text-slate-300"
            />
            <button
              type="button"
              onClick={handleCopy}
              className="h-9 px-3 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold flex items-center gap-1 shrink-0"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Kopiert' : 'Link'}</span>
            </button>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center">
            100 % offline erzeugt · QR-Code scannen startet das Preset direkt am Handy.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            onApplyPreset({ level, mode, focus });
            onClose();
          }}
          className="w-full h-11 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
        >
          <Play className="w-4 h-4" />
          <span>Preset jetzt starten</span>
        </button>

        {/* PWA In-App Install Prompt */}
        {!isInstalled && (isInstallable || isIOS) && (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2">
            {isInstallable ? (
              <button
                type="button"
                onClick={install}
                className="w-full h-10 rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-200 text-xs font-semibold flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
                <span>MOLEKÜL-COACH als Offline-App installieren</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setShowIosGuide((v) => !v)}
                  className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  <span>Auf iPhone / iPad installieren</span>
                </button>
                {showIosGuide && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 p-2.5 rounded-xl">
                    1. In Safari unten auf <strong>Teilen</strong> tippen.<br />
                    2. <strong>Zum Home-Bildschirm</strong> wählen – danach läuft die App komplett offline.
                  </p>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
