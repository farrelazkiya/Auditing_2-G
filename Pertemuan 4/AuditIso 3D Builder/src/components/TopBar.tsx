import { Compass, RotateCcw, Sun, Moon, Play } from 'lucide-react';
import { ComputedAuditResults, SamplingMethodology } from '../types/audit';
import { formatCurrency } from '../utils/auditEngine';

interface TopBarProps {
  methodology: SamplingMethodology;
  results: ComputedAuditResults;
  tm: number;
  isDark: boolean;
  isTourRunning: boolean;
  currentStep: number;
  onToggleTheme: () => void;
  onStartTour: () => void;
  onResetSimulation: () => void;
}

const METHOD_LABEL: Record<SamplingMethodology, string> = {
  nonstatistical: 'Sampling Nonstatistik',
  mus: 'Monetary Unit (MUS)',
  variables: 'Variables (Difference)',
};

export function TopBar({
  methodology,
  results,
  tm,
  isDark,
  isTourRunning,
  currentStep,
  onToggleTheme,
  onStartTour,
  onResetSimulation,
}: TopBarProps) {
  return (
    <header
      className={`fixed top-3 left-1/2 -translate-x-1/2 z-20 w-[min(1180px,95vw)] rounded-xl border px-5 py-2.5 flex items-center justify-between gap-6 transition-colors duration-200 ${
        isDark
          ? 'bg-[#0f1520]/95 border-slate-800 text-slate-100'
          : 'bg-white/95 border-slate-200 text-slate-900 shadow-sm'
      }`}
    >
      {/* Zone 1: Brand Title */}
      <div className="flex items-center gap-2.5 shrink-0">
        <Compass className="w-4 h-4 text-sky-500 shrink-0" />
        <span className="font-display font-bold text-sm tracking-tight whitespace-nowrap">
          AuditIso 3D Studio
        </span>
      </div>

      {/* Zone 2: Clean unboxed live simulation metadata */}
      <div
        className={`hidden md:flex items-center gap-2.5 text-xs truncate ${
          isDark ? 'text-slate-300' : 'text-slate-600'
        }`}
      >
        <span className="font-medium whitespace-nowrap">
          {METHOD_LABEL[methodology]}
        </span>
        <span aria-hidden="true" className="opacity-40">
          ·
        </span>
        <span className="font-mono-num whitespace-nowrap">
          ARIA {(results.aria * 100).toFixed(1)}%
        </span>
        <span aria-hidden="true" className="opacity-40">
          ·
        </span>
        <span className="font-mono-num whitespace-nowrap">
          Proyeksi {formatCurrency(results.activePrimaryMetricValue)} / TM{' '}
          {formatCurrency(tm)}
        </span>
        <span aria-hidden="true" className="opacity-40">
          ·
        </span>
        <span
          className={`font-semibold whitespace-nowrap ${
            results.isAccepted
              ? isDark
                ? 'text-emerald-400'
                : 'text-emerald-700'
              : isDark
              ? 'text-rose-400'
              : 'text-rose-700'
          }`}
        >
          {results.isAccepted ? 'Populasi Diterima' : 'Populasi Ditolak'}
        </span>
      </div>

      {/* Zone 3: Primary Actions */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onStartTour}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            isTourRunning
              ? 'bg-sky-600 text-white'
              : isDark
              ? 'bg-slate-800 hover:bg-slate-700 text-slate-100'
              : 'bg-slate-100 hover:bg-slate-200 text-slate-900'
          }`}
          title="Jalankan tur interaktif 14 langkah"
        >
          <Play className="w-3.5 h-3.5" />
          <span>
            {isTourRunning ? `Tur Langkah ${currentStep}/14` : 'Tur 14 Langkah'}
          </span>
        </button>

        <button
          type="button"
          onClick={onResetSimulation}
          className={`p-1.5 rounded-lg text-xs transition-colors shrink-0 cursor-pointer ${
            isDark
              ? 'hover:bg-slate-800 text-slate-300'
              : 'hover:bg-slate-100 text-slate-600'
          }`}
          title="Reset seluruh parameter & bangunan ke default Hillsburg Hardware Co."
          aria-label="Reset simulasi"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          className={`p-1.5 rounded-lg text-xs transition-colors shrink-0 cursor-pointer ${
            isDark
              ? 'hover:bg-slate-800 text-slate-300'
              : 'hover:bg-slate-100 text-slate-600'
          }`}
          title={isDark ? 'Ganti ke Studio Terang' : 'Ganti ke Studio Gelap'}
          aria-label="Toggle tema studio"
        >
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>
    </header>
  );
}
