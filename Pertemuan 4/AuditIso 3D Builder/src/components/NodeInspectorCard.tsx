import { ArrowUpRight, RotateCw, Trash2, X } from 'lucide-react';
import { BUILDER_MODULE_CATALOG, STATION_META } from '../data/auditData';
import { ComputedAuditResults, PlacedModule, StationId } from '../types/audit';
import { formatCurrency } from '../utils/auditEngine';

interface NodeInspectorCardProps {
  selectedStationId: StationId | null;
  selectedModule: PlacedModule | null;
  results: ComputedAuditResults;
  tm: number;
  isDark: boolean;
  onClose: () => void;
  onJumpToTab: (tab: 'builder' | 'risk' | 'methodology' | 'steps' | 'decision') => void;
  onRotateModule: (id: string) => void;
  onDeleteModule: (id: string) => void;
}

export function NodeInspectorCard({
  selectedStationId,
  selectedModule,
  results,
  tm,
  isDark,
  onClose,
  onJumpToTab,
  onRotateModule,
  onDeleteModule,
}: NodeInspectorCardProps) {
  if (!selectedStationId && !selectedModule) return null;

  const surfaceCls = isDark
    ? 'bg-[#0f1520]/95 border-slate-800 text-slate-100'
    : 'bg-white/95 border-slate-200 text-slate-900 shadow-lg';

  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-600';

  if (selectedStationId) {
    const meta = STATION_META[selectedStationId];
    let liveMetric = '';
    if (selectedStationId === 'risk-core') {
      liveMetric = `PDR ${(results.pdr * 100).toFixed(1)}% · ARIA ${(results.aria * 100).toFixed(1)}% · Keyakinan ${(results.confidenceLevel * 100).toFixed(1)}%`;
    } else if (selectedStationId === 'population-vault') {
      liveMetric = `Populasi $207.295 (40 Akun) · Sampel Efektif ${results.effectiveSampleSize} item`;
    } else if (selectedStationId === 'methodology-gantry') {
      liveMetric = `Rekomendasi Sampel: ${results.recommendedSampleSize} unit · Interval ${formatCurrency(results.samplingInterval)}`;
    } else if (selectedStationId === 'confirmation-hub') {
      liveMetric = `Konfirmasi Diperiksa: ${results.totalConfirmationsReviewed}/6 · Timing Diff: ${results.timingDifferencesCount} · Factual: ${results.factualMisstatementsCount}`;
    } else if (selectedStationId === 'decision-monument') {
      liveMetric = `${results.activePrimaryMetricLabel}: ${formatCurrency(results.activePrimaryMetricValue)} vs TM ${formatCurrency(tm)}`;
    } else {
      liveMetric = results.isAccepted
        ? 'Populasi Diterima — Eskalasi tidak diperlukan'
        : 'Populasi Ditolak — Pilih 1 dari 6 Tindakan Alternatif';
    }

    return (
      <div
        className={`fixed top-18 left-4 z-20 w-[min(360px,90vw)] rounded-xl border p-4 transition-all ${surfaceCls}`}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className={`text-xs font-medium ${mutedCls}`}>{meta.phase}</div>
            <h3 className="font-display font-semibold text-sm mt-0.5">
              {meta.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`p-1 rounded-md cursor-pointer ${
              isDark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500'
            }`}
            aria-label="Tutup inspektor"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className={`text-xs mt-1.5 leading-relaxed ${mutedCls}`}>
          {meta.subtitle}
        </p>

        <div
          className={`mt-3 pt-3 border-t text-xs font-mono-num ${
            isDark ? 'border-slate-800 text-sky-300' : 'border-slate-200 text-sky-700'
          }`}
        >
          {liveMetric}
        </div>

        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={() => onJumpToTab(meta.tabTarget)}
            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-sky-600 hover:bg-sky-500 text-white flex items-center gap-1.5 cursor-pointer"
          >
            <span>Buka Panel Kontrol</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  if (selectedModule) {
    const spec = BUILDER_MODULE_CATALOG.find((c) => c.type === selectedModule.type);
    return (
      <div
        className={`fixed top-18 left-4 z-20 w-[min(340px,90vw)] rounded-xl border p-4 transition-all ${surfaceCls}`}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className={`text-xs font-medium ${mutedCls}`}>
              Modul Builder · Grid ({selectedModule.gridX}, {selectedModule.gridZ})
            </div>
            <h3 className="font-display font-semibold text-sm mt-0.5">
              {selectedModule.label}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`p-1 rounded-md cursor-pointer ${
              isDark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500'
            }`}
            aria-label="Tutup inspektor modul"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {spec && (
          <>
            <p className={`text-xs mt-1.5 leading-relaxed ${mutedCls}`}>
              {spec.description}
            </p>
            <div
              className={`mt-2.5 text-xs font-medium ${
                isDark ? 'text-emerald-400' : 'text-emerald-700'
              }`}
            >
              Efek Aktif: {spec.effectSummary}
            </div>
          </>
        )}

        <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2">
          <button
            type="button"
            onClick={() => onRotateModule(selectedModule.id)}
            className={`flex-1 px-3 py-1.5 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer ${
              isDark
                ? 'bg-slate-800 hover:bg-slate-700 text-slate-100'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-900'
            }`}
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>Putar 90°</span>
          </button>
          <button
            type="button"
            onClick={() => onDeleteModule(selectedModule.id)}
            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-rose-600/15 hover:bg-rose-600/25 text-rose-500 flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Hapus</span>
          </button>
        </div>
      </div>
    );
  }

  return null;
}
