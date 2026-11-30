import {
  Box,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  GitBranch,
  Layers,
  ListChecks,
  Pause,
  Play,
  Plus,
  RotateCw,
  Scale,
  ShieldAlert,
  Sliders,
  Trash2,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import {
  ALTERNATIVE_ACTIONS_6,
  AUDIT_STEPS_14,
  BUILDER_MODULE_CATALOG,
} from '../data/auditData';
import {
  AuditRiskParams,
  BuilderModuleType,
  CameraPreset,
  ComputedAuditResults,
  ConfirmationCase,
  PlacedModule,
  SamplingMethodology,
  StationId,
  StratumRow,
} from '../types/audit';
import { formatCurrency } from '../utils/auditEngine';

export type DockTab = 'builder' | 'risk' | 'methodology' | 'steps' | 'decision';

interface BottomDockProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  activeTab: DockTab;
  onChangeTab: (tab: DockTab) => void;
  isDark: boolean;

  // Builder & 3D scene controls
  buildToolType: BuilderModuleType | null;
  buildRotationStep: number;
  onSelectBuildTool: (type: BuilderModuleType | null) => void;
  onRotateBuildTool: () => void;
  placedModules: PlacedModule[];
  onFocusModule: (id: string) => void;
  onDeleteModule: (id: string) => void;
  explodeAmount: number;
  onChangeExplode: (val: number) => void;
  onCameraPreset: (preset: CameraPreset) => void;
  isFlowActive: boolean;
  onToggleFlow: () => void;
  flowSpeed: number;
  onChangeFlowSpeed: (val: number) => void;
  isAudioEnabled: boolean;
  onToggleAudio: () => void;

  // Audit Risk Model
  riskParams: AuditRiskParams;
  onUpdateRiskParams: (patch: Partial<AuditRiskParams>) => void;

  // Methodology & Strata
  methodology: SamplingMethodology;
  onChangeMethodology: (m: SamplingMethodology) => void;
  strata: StratumRow[];
  onUpdateStratum: (id: string, patch: Partial<StratumRow>) => void;
  onResetStrata: () => void;

  // 14 Steps & Confirmations
  currentStep: number;
  onSelectStep: (step: number, stationId: StationId) => void;
  confirmations: ConfirmationCase[];
  onClassifyConfirmation: (
    id: string,
    classification: ConfirmationCase['userClassification']
  ) => void;

  // Results & 6 Actions
  results: ComputedAuditResults;
  activeActions: number[];
  onTriggerAction: (actionId: number) => void;
  onSimulateRejectionScenario: () => void;
  onRestoreAcceptedScenario: () => void;
}

export function BottomDock({
  isCollapsed,
  onToggleCollapse,
  activeTab,
  onChangeTab,
  isDark,
  buildToolType,
  buildRotationStep,
  onSelectBuildTool,
  onRotateBuildTool,
  placedModules,
  onFocusModule,
  onDeleteModule,
  explodeAmount,
  onChangeExplode,
  onCameraPreset,
  isFlowActive,
  onToggleFlow,
  flowSpeed,
  onChangeFlowSpeed,
  isAudioEnabled,
  onToggleAudio,
  riskParams,
  onUpdateRiskParams,
  methodology,
  onChangeMethodology,
  strata,
  onUpdateStratum,
  onResetStrata,
  currentStep,
  onSelectStep,
  confirmations,
  onClassifyConfirmation,
  results,
  activeActions,
  onTriggerAction,
  onSimulateRejectionScenario,
  onRestoreAcceptedScenario,
}: BottomDockProps) {
  const dockSurface = isDark
    ? 'bg-[#0f1520]/96 border-slate-800 text-slate-100'
    : 'bg-white/96 border-slate-200 text-slate-900 shadow-xl';

  const subSurface = isDark
    ? 'bg-[#161f2e] border-slate-800'
    : 'bg-slate-50 border-slate-200';

  const mutedText = isDark ? 'text-slate-400' : 'text-slate-600';

  const tabs: Array<{ id: DockTab; label: string; icon: typeof Box }> = [
    { id: 'builder', label: 'Builder 3D', icon: Box },
    { id: 'risk', label: 'Risiko & ARIA', icon: Sliders },
    { id: 'methodology', label: '3 Metodologi', icon: GitBranch },
    { id: 'steps', label: '14 Langkah & Konfirmasi', icon: ListChecks },
    { id: 'decision', label: 'Keputusan & 6 Tindakan', icon: Scale },
  ];

  const activeStepData =
    AUDIT_STEPS_14.find((s) => s.step === currentStep) || AUDIT_STEPS_14[0];

  return (
    <div
      className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(1040px,95vw)] transition-transform duration-300 ease-out ${
        isCollapsed ? 'translate-y-[calc(100%-36px)]' : 'translate-y-0'
      }`}
    >
      {/* Top Collapse Handle */}
      <div className="flex justify-center mb-1.5">
        <button
          type="button"
          onClick={onToggleCollapse}
          className={`px-3.5 py-1 rounded-t-lg border border-b-0 text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors ${dockSurface}`}
        >
          {isCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5 text-sky-500" />
              <span>Buka Panel Kontrol (H)</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5 text-sky-500" />
              <span>Sembunyikan Panel (H)</span>
            </>
          )}
        </button>
      </div>

      {/* Main Dock Container (NO backdrop-filter over WebGL!) */}
      <div className={`rounded-2xl border overflow-hidden ${dockSurface}`}>
        {/* Tab Navigation Row */}
        <div
          className={`flex items-center justify-between gap-3 px-4 py-2 border-b overflow-x-auto custom-scroll ${
            isDark ? 'border-slate-800' : 'border-slate-200'
          }`}
        >
          <div className="flex items-center gap-1 shrink-0">
            {tabs.map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onChangeTab(t.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-sky-600 text-white'
                      : isDark
                      ? 'text-slate-300 hover:bg-slate-800'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* Quick Camera & Audio Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleFlow}
              className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                isFlowActive
                  ? isDark
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-emerald-50 text-emerald-700'
                  : isDark
                  ? 'bg-slate-800 text-slate-400'
                  : 'bg-slate-100 text-slate-600'
              }`}
              title="Putar/Jeda aliran paket data audit 3D"
            >
              {isFlowActive ? (
                <Pause className="w-3 h-3" />
              ) : (
                <Play className="w-3 h-3" />
              )}
              <span>Aliran</span>
            </button>

            <button
              type="button"
              onClick={onToggleAudio}
              className={`p-1.5 rounded-md cursor-pointer ${
                isDark
                  ? 'hover:bg-slate-800 text-slate-300'
                  : 'hover:bg-slate-100 text-slate-600'
              }`}
              title={isAudioEnabled ? 'Matikan suara prosedur' : 'Aktifkan suara'}
              aria-label="Toggle audio"
            >
              {isAudioEnabled ? (
                <Volume2 className="w-3.5 h-3.5 text-sky-500" />
              ) : (
                <VolumeX className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* Active Tab Body */}
        <div className="p-4 max-h-[300px] overflow-y-auto custom-scroll">
          {/* TAB 1: BUILDER 3D & KAMERA */}
          {activeTab === 'builder' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Left: Placeable Module Palette */}
              <div className="lg:col-span-7 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-semibold">
                    Bangun Modul Arsitektur Audit di Grid Isometrik
                  </div>
                  {buildToolType && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={onRotateBuildTool}
                        className="px-2 py-1 rounded bg-sky-600/20 text-sky-400 text-xs font-medium flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCw className="w-3 h-3" />
                        <span>Putar ({buildRotationStep * 90}°)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectBuildTool(null)}
                        className="px-2 py-1 rounded bg-rose-600/20 text-rose-400 text-xs font-medium cursor-pointer"
                      >
                        Batal (Esc)
                      </button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {BUILDER_MODULE_CATALOG.map((spec) => {
                    const selected = buildToolType === spec.type;
                    return (
                      <button
                        key={spec.type}
                        type="button"
                        onClick={() =>
                          onSelectBuildTool(selected ? null : spec.type)
                        }
                        className={`text-left p-2.5 rounded-xl border transition-colors cursor-pointer ${
                          selected
                            ? 'border-sky-500 bg-sky-500/15'
                            : `${subSurface} hover:border-sky-500/50`
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-semibold truncate">
                            {spec.shortLabel}
                          </span>
                          <Plus
                            className={`w-3.5 h-3.5 shrink-0 ${
                              selected ? 'text-sky-400' : mutedText
                            }`}
                          />
                        </div>
                        <div className={`text-[11px] mt-1 leading-snug ${mutedText}`}>
                          {spec.phase} · {spec.effectSummary}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {buildToolType && (
                  <p className="text-xs text-sky-400 font-medium">
                    Arahkan kursor ke lantai grid 3D dan klik sel hijau untuk menempatkan modul. Tekan R untuk memutar.
                  </p>
                )}
              </div>

              {/* Right: Scene Controls + Placed Modules List */}
              <div className="lg:col-span-5 space-y-3">
                {/* Camera & Exploded View */}
                <div className={`p-3 rounded-xl border ${subSurface} space-y-2.5`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-sky-500" />
                      <span>Tampilan Terurai (Exploded View)</span>
                    </span>
                    <span className="font-mono-num text-xs">
                      {Math.round(explodeAmount * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={explodeAmount}
                    onChange={(e) => onChangeExplode(parseFloat(e.target.value))}
                    className="w-full accent-sky-500 cursor-pointer"
                  />

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className={`text-xs flex items-center gap-1 ${mutedText}`}>
                      <Eye className="w-3.5 h-3.5" />
                      <span>Sudut Kamera:</span>
                    </span>
                    <div className="flex items-center gap-1">
                      {(
                        [
                          ['iso-ne', 'Iso NE'],
                          ['iso-nw', 'Iso NW'],
                          ['top', 'Atas'],
                          ['side', 'Sisi'],
                        ] as Array<[CameraPreset, string]>
                      ).map(([preset, lbl]) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => onCameraPreset(preset)}
                          className={`px-2 py-1 rounded text-[11px] font-medium cursor-pointer ${
                            isDark
                              ? 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                              : 'bg-white hover:bg-slate-100 border border-slate-200 text-slate-700'
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-xs ${mutedText}`}>Kecepatan Aliran:</span>
                    <div className="flex items-center gap-1">
                      {[0.5, 1, 2].map((spd) => (
                        <button
                          key={spd}
                          type="button"
                          onClick={() => onChangeFlowSpeed(spd)}
                          className={`px-2 py-0.5 rounded text-[11px] font-mono-num cursor-pointer ${
                            flowSpeed === spd
                              ? 'bg-sky-600 text-white'
                              : isDark
                              ? 'bg-slate-800 text-slate-300'
                              : 'bg-white border border-slate-200 text-slate-700'
                          }`}
                        >
                          {spd}x
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Placed Modules Inventory */}
                <div className={`p-3 rounded-xl border ${subSurface}`}>
                  <div className="text-xs font-semibold mb-1.5">
                    Modul Terpasang ({placedModules.length})
                  </div>
                  {placedModules.length === 0 ? (
                    <div className={`text-xs ${mutedText}`}>
                      Belum ada modul tambahan terpasang. Pilih modul di kiri untuk membangun.
                    </div>
                  ) : (
                    <div className="space-y-1 max-h-24 overflow-y-auto custom-scroll">
                      {placedModules.map((mod) => (
                        <div
                          key={mod.id}
                          className="flex items-center justify-between gap-2 text-xs py-1"
                        >
                          <button
                            type="button"
                            onClick={() => onFocusModule(mod.id)}
                            className="truncate hover:text-sky-400 text-left cursor-pointer"
                          >
                            {mod.label} · ({mod.gridX}, {mod.gridZ})
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteModule(mod.id)}
                            className="text-rose-400 hover:text-rose-300 p-0.5 cursor-pointer"
                            aria-label={`Hapus ${mod.label}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: MODEL RISIKO AUDIT & ARIA */}
          {activeTab === 'risk' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Control Risk */}
                <div className={`p-3 rounded-xl border ${subSurface}`}>
                  <div className="flex justify-between text-xs font-medium mb-1">
                    <span>Control Risk (CR / SPI)</span>
                    <span className="font-mono-num">
                      {Math.round(riskParams.controlRisk * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.15}
                    max={1.0}
                    step={0.05}
                    value={riskParams.controlRisk}
                    onChange={(e) =>
                      onUpdateRiskParams({
                        controlRisk: parseFloat(e.target.value),
                      })
                    }
                    className="w-full accent-sky-500 cursor-pointer"
                  />
                  <div className={`text-[11px] mt-1 ${mutedText}`}>
                    SPI efektif (CR rendah) menaikkan ARIA & menurunkan ukuran sampel.
                  </div>
                </div>

                {/* Inherent Risk */}
                <div className={`p-3 rounded-xl border ${subSurface}`}>
                  <div className="flex justify-between text-xs font-medium mb-1">
                    <span>Inherent Risk (IR)</span>
                    <span className="font-mono-num">
                      {Math.round(riskParams.inherentRisk * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.2}
                    max={1.0}
                    step={0.05}
                    value={riskParams.inherentRisk}
                    onChange={(e) =>
                      onUpdateRiskParams({
                        inherentRisk: parseFloat(e.target.value),
                      })
                    }
                    className="w-full accent-sky-500 cursor-pointer"
                  />
                  <div className={`text-[11px] mt-1 ${mutedText}`}>
                    Kerentanan bawaan saldo akun sebelum mempertimbangkan pengendalian.
                  </div>
                </div>

                {/* Acceptable Audit Risk */}
                <div className={`p-3 rounded-xl border ${subSurface}`}>
                  <div className="flex justify-between text-xs font-medium mb-1">
                    <span>Acceptable Audit Risk (AAR)</span>
                    <span className="font-mono-num">
                      {Math.round(riskParams.acceptableAuditRisk * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.01}
                    max={0.1}
                    step={0.01}
                    value={riskParams.acceptableAuditRisk}
                    onChange={(e) =>
                      onUpdateRiskParams({
                        acceptableAuditRisk: parseFloat(e.target.value),
                      })
                    }
                    className="w-full accent-sky-500 cursor-pointer"
                  />
                  <div className={`text-[11px] mt-1 ${mutedText}`}>
                    Entitas risiko rendah memungkinkan AAR lebih tinggi (ARIA ↑, n ↓).
                  </div>
                </div>

                {/* Tolerable Misstatement */}
                <div className={`p-3 rounded-xl border ${subSurface}`}>
                  <div className="flex justify-between text-xs font-medium mb-1">
                    <span>Tolerable Misstatement (TM)</span>
                    <span className="font-mono-num">
                      {formatCurrency(riskParams.tolerableMisstatement)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={5000}
                    max={30000}
                    step={1000}
                    value={riskParams.tolerableMisstatement}
                    onChange={(e) =>
                      onUpdateRiskParams({
                        tolerableMisstatement: parseInt(e.target.value, 10),
                      })
                    }
                    className="w-full accent-amber-500 cursor-pointer"
                  />
                  <div className={`text-[11px] mt-1 ${mutedText}`}>
                    Materialitas pelaksanaan akun Piutang Usaha (default Hillsburg $15.000).
                  </div>
                </div>
              </div>

              {/* Right: Live Audit Risk Model Readout */}
              <div className={`lg:col-span-5 p-3.5 rounded-xl border ${subSurface} space-y-2.5`}>
                <div className="text-xs font-semibold">
                  Hasil Kalkulasi Model Risiko Audit (PDR = AAR / (IR × CR))
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <div className={mutedText}>Planned Detection Risk (PDR)</div>
                    <div className="font-mono-num font-semibold text-sm">
                      {(results.pdr * 100).toFixed(1)}%
                    </div>
                  </div>
                  <div>
                    <div className={mutedText}>ARIA (Risiko Beta)</div>
                    <div className="font-mono-num font-semibold text-sm text-sky-400">
                      {(results.aria * 100).toFixed(1)}%
                    </div>
                  </div>
                  <div>
                    <div className={mutedText}>ARIR (Risiko Alpha)</div>
                    <div className="font-mono-num font-semibold text-sm">
                      {(riskParams.arir * 100).toFixed(0)}%
                    </div>
                  </div>
                  <div>
                    <div className={mutedText}>Faktor Keyakinan & Sampel</div>
                    <div className="font-mono-num font-semibold text-sm">
                      CF {results.confidenceFactor} · n = {results.recommendedSampleSize}
                    </div>
                  </div>
                </div>

                <div className={`pt-2 border-t text-[11px] leading-relaxed ${isDark ? 'border-slate-800' : 'border-slate-200'} ${mutedText}`}>
                  Dukungan STOT & Analitis: +{(riskParams.stotAdjustment * 100).toFixed(0)}% (Modul Builder: +{(results.builderDetectionBoost * 100).toFixed(0)}%). ARIA lebih tinggi menekan ukuran sampel substantif.
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: 3 JALUR METODOLOGI & HILLSBURG $207,295 */}
          {activeTab === 'methodology' && (
            <div className="space-y-3">
              {/* Methodology Selector Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1 p-1 rounded-lg border border-slate-200 dark:border-slate-800">
                  {(
                    [
                      ['nonstatistical', 'Sampling Nonstatistik'],
                      ['mus', 'Monetary Unit Sampling (MUS)'],
                      ['variables', 'Variables Sampling (Difference)'],
                    ] as Array<[SamplingMethodology, string]>
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => onChangeMethodology(key)}
                      className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        methodology === key
                          ? 'bg-sky-600 text-white'
                          : isDark
                          ? 'text-slate-300 hover:bg-slate-800'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={onResetStrata}
                  className={`text-xs underline cursor-pointer ${mutedText}`}
                >
                  Reset Data Hillsburg ($207.295)
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* Hillsburg 3-Stratum Live Table */}
                <div className={`lg:col-span-7 rounded-xl border overflow-x-auto ${subSurface}`}>
                  <table className="w-full text-xs text-left">
                    <thead className={isDark ? 'bg-slate-900/60 text-slate-300' : 'bg-slate-100 text-slate-700'}>
                      <tr>
                        <th className="px-3 py-2 font-semibold">Stratum</th>
                        <th className="px-3 py-2 font-semibold text-right">Populasi ($)</th>
                        <th className="px-3 py-2 font-semibold text-right">Sampel (n)</th>
                        <th className="px-3 py-2 font-semibold text-right">Salah Saji Sampel ($)</th>
                        <th className="px-3 py-2 font-semibold text-right">Point Estimate ($)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {results.nonstatStrata.map((row) => (
                        <tr key={row.id}>
                          <td className="px-3 py-2">
                            <div className="font-medium">{row.name}</div>
                            <div className={`text-[11px] ${mutedText}`}>{row.criteria}</div>
                          </td>
                          <td className="px-3 py-2 text-right font-mono-num">
                            {formatCurrency(row.populationBookValue)} ({row.populationCount})
                          </td>
                          <td className="px-3 py-2 text-right font-mono-num">
                            {row.sampleCount}
                          </td>
                          <td className="px-3 py-2 text-right">
                            <input
                              type="number"
                              step={100}
                              value={strata.find((s) => s.id === row.id)?.sampleMisstatement ?? 0}
                              onChange={(e) =>
                                onUpdateStratum(row.id, {
                                  sampleMisstatement: Number(e.target.value) || 0,
                                })
                              }
                              className={`w-24 px-2 py-0.5 rounded border text-right font-mono-num text-xs ${
                                isDark
                                  ? 'bg-slate-900 border-slate-700 text-slate-100'
                                  : 'bg-white border-slate-300 text-slate-900'
                              }`}
                            />
                          </td>
                          <td className="px-3 py-2 text-right font-mono-num font-semibold">
                            {formatCurrency(row.pointEstimate)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Active Methodology Calculation Card */}
                <div className={`lg:col-span-5 p-3.5 rounded-xl border ${subSurface} space-y-2 text-xs`}>
                  {methodology === 'nonstatistical' && (
                    <>
                      <div className="font-semibold">
                        Proyeksi Nonstatistik Terstratifikasi
                      </div>
                      <div className="flex justify-between">
                        <span className={mutedText}>Unit Sampling</span>
                        <span>Akun pelanggan terstratifikasi</span>
                      </div>
                      <div className="flex justify-between">
                        <span className={mutedText}>Total Point Estimate</span>
                        <span className="font-mono-num font-semibold">
                          {formatCurrency(results.nonstatPointEstimate)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className={mutedText}>Allowance for Sampling Risk</span>
                        <span className="font-mono-num font-semibold text-emerald-500">
                          {formatCurrency(results.nonstatAllowance)}
                        </span>
                      </div>
                      <div className={`pt-2 border-t text-[11px] ${isDark ? 'border-slate-800' : 'border-slate-200'} ${mutedText}`}>
                        Stratum 1 (&gt; $15.000) mencakup 43% nilai populasi dan diaudit 100%.
                      </div>
                    </>
                  )}

                  {methodology === 'mus' && (
                    <>
                      <div className="font-semibold">
                        Monetary Unit Sampling (MUS / PPS)
                      </div>
                      <div className="flex justify-between">
                        <span className={mutedText}>Unit Sampling & Interval</span>
                        <span className="font-mono-num">
                          $1 · Interval {formatCurrency(results.samplingInterval)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className={mutedText}>Basic Precision</span>
                        <span className="font-mono-num">
                          {formatCurrency(results.musBasicPrecision)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className={mutedText}>Projected + Incremental</span>
                        <span className="font-mono-num">
                          {formatCurrency(
                            results.musProjectedMisstatement +
                              results.musIncrementalAllowance
                          )}
                        </span>
                      </div>
                      <div className="flex justify-between font-semibold">
                        <span>Upper Misstatement Bound (UMB)</span>
                        <span className="font-mono-num text-sky-400">
                          {formatCurrency(results.musUpperBound)}
                        </span>
                      </div>
                    </>
                  )}

                  {methodology === 'variables' && (
                    <>
                      <div className="font-semibold">
                        Variables Sampling (Difference Estimation)
                      </div>
                      <div className="flex justify-between">
                        <span className={mutedText}>Rata-rata Selisih (d̄)</span>
                        <span className="font-mono-num">
                          {formatCurrency(results.varMeanDifference)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className={mutedText}>Point Estimate (D̂ = N·d̄)</span>
                        <span className="font-mono-num">
                          {formatCurrency(results.varPointEstimate)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className={mutedText}>Presisi Statistik (A) · SD</span>
                        <span className="font-mono-num">
                          ±{formatCurrency(results.varPrecision)} · SD{' '}
                          {formatCurrency(results.varStdDev)}
                        </span>
                      </div>
                      <div className="flex justify-between font-semibold">
                        <span>Rentang Keyakinan</span>
                        <span className="font-mono-num text-indigo-400">
                          {formatCurrency(results.varLowerLimit)} s/d{' '}
                          {formatCurrency(results.varUpperLimit)}
                        </span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: 14 LANGKAH & KONFIRMASI LAPANGAN */}
          {activeTab === 'steps' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Left: 14-Step Interactive Sequencer */}
              <div className="lg:col-span-6 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-semibold">
                    Alur 14 Langkah Metodologi Sampling (3 Fase)
                  </div>
                  <div className={`text-[11px] ${mutedText}`}>
                    {activeStepData.phaseTitle}
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-1">
                  {AUDIT_STEPS_14.map((s) => {
                    const active = s.step === currentStep;
                    return (
                      <button
                        key={s.step}
                        type="button"
                        onClick={() => onSelectStep(s.step, s.stationId)}
                        className={`py-1.5 rounded-md font-mono-num text-xs font-medium cursor-pointer transition-colors ${
                          active
                            ? 'bg-sky-600 text-white'
                            : s.phase === 1
                            ? isDark
                              ? 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                              : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                            : s.phase === 2
                            ? isDark
                              ? 'bg-indigo-950/70 hover:bg-indigo-900 text-indigo-200'
                              : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-800'
                            : isDark
                            ? 'bg-emerald-950/70 hover:bg-emerald-900 text-emerald-200'
                            : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {s.step}
                      </button>
                    );
                  })}
                </div>

                <div className={`p-3 rounded-xl border ${subSurface} space-y-1.5`}>
                  <div className="text-xs font-semibold">
                    Langkah {activeStepData.step}: {activeStepData.title}
                  </div>
                  <p className={`text-xs leading-relaxed ${mutedText}`}>
                    {activeStepData.summary}
                  </p>
                  <div className="text-[11px] text-sky-400 font-medium pt-1">
                    {methodology === 'nonstatistical'
                      ? activeStepData.nonstatNote
                      : methodology === 'mus'
                      ? activeStepData.musNote
                      : activeStepData.variablesNote}
                  </div>
                </div>
              </div>

              {/* Right: Field Confirmation & Timing vs Factual Misstatement */}
              <div className="lg:col-span-6 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-semibold">
                    Rekonsiliasi Konfirmasi Lapangan (Timing vs Factual)
                  </div>
                  <span className={`text-[11px] font-mono-num ${mutedText}`}>
                    {results.timingDifferencesCount} Timing ·{' '}
                    {results.factualMisstatementsCount} Factual
                  </span>
                </div>

                <div className="space-y-2 max-h-[195px] overflow-y-auto custom-scroll pr-1">
                  {confirmations.map((c) => {
                    const isCorrect = c.userClassification === c.trueCategory;
                    return (
                      <div
                        key={c.id}
                        className={`p-2.5 rounded-xl border text-xs ${subSurface}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold">
                            {c.accountCode} {c.customerName}
                          </span>
                          <span className="font-mono-num">
                            Buku {formatCurrency(c.bookValue)} → Audit{' '}
                            {formatCurrency(c.confirmedOrAuditedValue)}
                          </span>
                        </div>
                        <p className={`text-[11px] mt-1 leading-snug ${mutedText}`}>
                          {c.evidenceNote}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1">
                            {(
                              [
                                ['valid', 'Saldo Valid'],
                                ['timing_difference', 'Timing Difference'],
                                ['factual_misstatement', 'Factual Misstatement'],
                              ] as Array<
                                [ConfirmationCase['userClassification'], string]
                              >
                            ).map(([cat, lbl]) => (
                              <button
                                key={cat}
                                type="button"
                                onClick={() => onClassifyConfirmation(c.id, cat)}
                                className={`px-2 py-0.5 rounded text-[11px] font-medium cursor-pointer ${
                                  c.userClassification === cat
                                    ? 'bg-sky-600 text-white'
                                    : isDark
                                    ? 'bg-slate-800 text-slate-300'
                                    : 'bg-white border border-slate-200 text-slate-700'
                                }`}
                              >
                                {lbl}
                              </button>
                            ))}
                          </div>
                          <span
                            className={`text-[11px] font-medium ${
                              isCorrect ? 'text-emerald-500' : 'text-amber-500'
                            }`}
                          >
                            {isCorrect ? 'Klasifikasi Tepat' : 'Tinjau Ulang Bukti'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: KEPUTUSAN AKSEPTABILITAS & 6 TINDAKAN ALTERNATIF */}
          {activeTab === 'decision' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Left: Decision Summary & Simulation Scenario Switch */}
              <div className={`lg:col-span-5 p-3.5 rounded-xl border ${subSurface} space-y-3`}>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {results.isAccepted ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                    ) : (
                      <XCircle className="w-5 h-5 text-rose-500 shrink-0" />
                    )}
                    <div>
                      <div className="text-xs font-bold">
                        {results.isAccepted
                          ? 'POPULASI DITERIMA'
                          : 'POPULASI DITOLAK'}
                      </div>
                      <div className={`text-[11px] ${mutedText}`}>
                        {results.activePrimaryMetricLabel} vs TM
                      </div>
                    </div>
                  </div>
                  <span className="font-mono-num text-sm font-bold">
                    {formatCurrency(results.activePrimaryMetricValue)} /{' '}
                    {formatCurrency(riskParams.tolerableMisstatement)}
                  </span>
                </div>

                {/* Progress Bar vs TM */}
                <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      results.isAccepted ? 'bg-emerald-500' : 'bg-rose-500'
                    }`}
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round(
                          (results.activePrimaryMetricValue /
                            Math.max(1, riskParams.tolerableMisstatement)) *
                            100
                        )
                      )}%`,
                    }}
                  />
                </div>

                <div className="flex justify-between text-xs">
                  <span className={mutedText}>Margin / Selisih terhadap TM</span>
                  <span
                    className={`font-mono-num font-semibold ${
                      results.activeMarginToTM >= 0
                        ? 'text-emerald-500'
                        : 'text-rose-500'
                    }`}
                  >
                    {formatCurrency(results.activeMarginToTM)}
                  </span>
                </div>

                <div className="pt-1 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={onSimulateRejectionScenario}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-rose-600/15 hover:bg-rose-600/25 text-rose-500 flex items-center gap-1.5 cursor-pointer"
                  >
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>Simulasikan Populasi Ditolak</span>
                  </button>
                  <button
                    type="button"
                    onClick={onRestoreAcceptedScenario}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                      isDark
                        ? 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                        : 'bg-white border border-slate-200 hover:bg-slate-100 text-slate-700'
                    }`}
                  >
                    Pulihkan Hillsburg ($6.589)
                  </button>
                </div>
              </div>

              {/* Right: 6 Alternative Actions Protocol */}
              <div className="lg:col-span-7 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-semibold">
                    Protokol 6 Tindakan Alternatif Saat Populasi Ditolak (Arens et al.)
                  </div>
                  <span className={`text-[11px] ${mutedText}`}>
                    Aktif: {activeActions.length}/6
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ALTERNATIVE_ACTIONS_6.map((act) => {
                    const isActive = activeActions.includes(act.id);
                    return (
                      <button
                        key={act.id}
                        type="button"
                        onClick={() => onTriggerAction(act.id)}
                        className={`text-left p-2.5 rounded-xl border transition-colors cursor-pointer ${
                          isActive
                            ? 'border-amber-500 bg-amber-500/15'
                            : `${subSurface} hover:border-amber-500/50`
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold">
                            {act.id}. {act.shortName}
                          </span>
                          <span
                            className={`text-[11px] font-medium ${
                              isActive ? 'text-amber-400' : 'text-sky-500'
                            }`}
                          >
                            {isActive ? 'Dijalankan' : act.actionLabel}
                          </span>
                        </div>
                        <p className={`text-[11px] mt-1 leading-snug ${mutedText}`}>
                          {act.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
