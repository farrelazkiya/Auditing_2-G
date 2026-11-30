import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BottomDock, DockTab } from './components/BottomDock';
import { NodeInspectorCard } from './components/NodeInspectorCard';
import { TopBar } from './components/TopBar';
import {
  AUDIT_STEPS_14,
  BUILDER_MODULE_CATALOG,
  DEFAULT_RISK_PARAMS,
  INITIAL_CONFIRMATIONS,
  INITIAL_HILLSBURG_STRATA,
  INITIAL_PLACED_MODULES,
} from './data/auditData';
import { AuditIsoScene } from './three/AuditIsoScene';
import {
  AuditRiskParams,
  BuilderModuleType,
  CameraPreset,
  ConfirmationCase,
  PlacedModule,
  SamplingMethodology,
  StationId,
  StratumRow,
} from './types/audit';
import { computeAuditResults } from './utils/auditEngine';
import { soundSynth } from './utils/soundSynth';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<AuditIsoScene | null>(null);

  // Studio & HUD state
  const [isDark, setIsDark] = useState(true);
  const [isDockCollapsed, setIsDockCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState<DockTab>('builder');
  const [contextLost, setContextLost] = useState(false);

  // 3D Isometric Builder state
  const [buildToolType, setBuildToolType] = useState<BuilderModuleType | null>(null);
  const [buildRotationStep, setBuildRotationStep] = useState(0);
  const [placedModules, setPlacedModules] = useState<PlacedModule[]>(
    INITIAL_PLACED_MODULES
  );
  const [explodeAmount, setExplodeAmount] = useState(0);
  const [isFlowActive, setIsFlowActive] = useState(true);
  const [flowSpeed, setFlowSpeed] = useState(1);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);

  // Selection state
  const [selectedStationId, setSelectedStationId] = useState<StationId | null>(null);
  const [selectedModuleId, setSelectedModuleId] = useState<string | null>(null);

  // Audit Sampling Chapter 17 Simulation State
  const [methodology, setMethodology] =
    useState<SamplingMethodology>('nonstatistical');
  const [riskParams, setRiskParams] =
    useState<AuditRiskParams>(DEFAULT_RISK_PARAMS);
  const [strata, setStrata] = useState<StratumRow[]>(INITIAL_HILLSBURG_STRATA);
  const [confirmations, setConfirmations] = useState<ConfirmationCase[]>(
    INITIAL_CONFIRMATIONS
  );
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [isTourRunning, setIsTourRunning] = useState(false);
  const [activeActions, setActiveActions] = useState<number[]>([]);

  // Live computed audit metrics
  const results = useMemo(
    () =>
      computeAuditResults(
        methodology,
        riskParams,
        strata,
        confirmations,
        placedModules,
        activeActions
      ),
    [methodology, riskParams, strata, confirmations, placedModules, activeActions]
  );

  // Keep latest callbacks in refs for stable WebGL mount
  const buildToolRef = useRef(buildToolType);
  const buildRotRef = useRef(buildRotationStep);
  buildToolRef.current = buildToolType;
  buildRotRef.current = buildRotationStep;

  const handlePlaceModuleAtGrid = useCallback((gridX: number, gridZ: number) => {
    const type = buildToolRef.current;
    if (!type) return;
    const spec = BUILDER_MODULE_CATALOG.find((c) => c.type === type);
    const id = `mod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setPlacedModules((prev) => {
      const countOfType = prev.filter((m) => m.type === type).length + 1;
      const newMod: PlacedModule = {
        id,
        type,
        gridX,
        gridZ,
        rotationStep: buildRotRef.current,
        label: `${spec?.name ?? 'Modul'} #${countOfType}`,
        createdAt: Date.now(),
      };
      return [...prev, newMod];
    });
    soundSynth.playPlaceModule();
  }, []);

  // Initialize Three.js WebGL scene once on mount
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const isoScene = new AuditIsoScene(container, {
      onSelectStation: (stationId) => {
        setSelectedStationId(stationId);
        if (stationId) {
          soundSynth.playClick(580);
          sceneRef.current?.focusStation(stationId);
        }
      },
      onSelectModule: (moduleId) => {
        setSelectedModuleId(moduleId);
        if (moduleId) soundSynth.playClick(640);
      },
      onPlaceModuleAtGrid: handlePlaceModuleAtGrid,
      onContextStatusChange: (lost) => setContextLost(lost),
    });

    sceneRef.current = isoScene;
    return () => {
      isoScene.dispose();
      sceneRef.current = null;
    };
  }, [handlePlaceModuleAtGrid]);

  // Sync React simulation state to Three.js scene without re-creating canvas
  useEffect(() => {
    sceneRef.current?.syncStateFromReact({
      methodology,
      strata,
      results,
      activeActions,
      placedModules,
      explodeAmount,
      flowSpeed,
      isFlowActive,
      isDark,
      selectedStationId,
      selectedModuleId,
      buildToolType,
      buildRotationStep,
    });
  }, [
    methodology,
    strata,
    results,
    activeActions,
    placedModules,
    explodeAmount,
    flowSpeed,
    isFlowActive,
    isDark,
    selectedStationId,
    selectedModuleId,
    buildToolType,
    buildRotationStep,
  ]);

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  // Sync audio preference
  useEffect(() => {
    soundSynth.setEnabled(isAudioEnabled);
  }, [isAudioEnabled]);

  // Keyboard shortcuts: H (collapse dock), R (rotate tool/module), Escape (cancel)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')
      ) {
        return;
      }

      if (e.key === 'h' || e.key === 'H') {
        setIsDockCollapsed((prev) => !prev);
      } else if (e.key === 'r' || e.key === 'R') {
        if (buildToolRef.current) {
          setBuildRotationStep((prev) => (prev + 1) % 4);
          soundSynth.playClick(480);
        } else if (selectedModuleId) {
          setPlacedModules((prev) =>
            prev.map((m) =>
              m.id === selectedModuleId
                ? { ...m, rotationStep: (m.rotationStep + 1) % 4 }
                : m
            )
          );
          soundSynth.playClick(480);
        }
      } else if (e.key === 'Escape') {
        setBuildToolType(null);
        setSelectedStationId(null);
        setSelectedModuleId(null);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedModuleId]);

  // Guided 14-Step Tour Runner
  useEffect(() => {
    if (!isTourRunning) return;
    const timer = window.setInterval(() => {
      setCurrentStep((prev) => {
        const next = prev >= 14 ? 1 : prev + 1;
        const stepObj = AUDIT_STEPS_14.find((s) => s.step === next);
        if (stepObj) {
          setSelectedStationId(stepObj.stationId);
          setSelectedModuleId(null);
          sceneRef.current?.focusStation(stepObj.stationId);
        }
        if (next === 14) {
          setIsTourRunning(false);
        }
        return next;
      });
    }, 3200);
    return () => window.clearInterval(timer);
  }, [isTourRunning]);

  const handleStartTour = () => {
    if (isTourRunning) {
      setIsTourRunning(false);
      return;
    }
    setActiveTab('steps');
    setIsDockCollapsed(false);
    setCurrentStep(1);
    const first = AUDIT_STEPS_14[0];
    setSelectedStationId(first.stationId);
    setSelectedModuleId(null);
    sceneRef.current?.focusStation(first.stationId);
    setIsTourRunning(true);
    soundSynth.playClick(620);
  };

  const handleResetSimulation = () => {
    setIsTourRunning(false);
    setMethodology('nonstatistical');
    setRiskParams(DEFAULT_RISK_PARAMS);
    setStrata(INITIAL_HILLSBURG_STRATA);
    setConfirmations(INITIAL_CONFIRMATIONS);
    setPlacedModules(INITIAL_PLACED_MODULES);
    setActiveActions([]);
    setCurrentStep(1);
    setExplodeAmount(0);
    setBuildToolType(null);
    setSelectedStationId(null);
    setSelectedModuleId(null);
    sceneRef.current?.setCameraPreset('iso-ne');
    soundSynth.playClick(500);
  };

  const handleUpdateRiskParams = (patch: Partial<AuditRiskParams>) => {
    setRiskParams((prev) => ({ ...prev, ...patch }));
  };

  const handleUpdateStratum = (id: string, patch: Partial<StratumRow>) => {
    setStrata((prev) =>
      prev.map((row) => (row.id === id ? { ...row, ...patch } : row))
    );
  };

  const handleClassifyConfirmation = (
    id: string,
    classification: ConfirmationCase['userClassification']
  ) => {
    setConfirmations((prev) =>
      prev.map((c) =>
        c.id === id ? { ...c, userClassification: classification } : c
      )
    );
    const target = confirmations.find((c) => c.id === id);
    if (target) {
      soundSynth.playDecisionChime(classification === target.trueCategory);
    }
  };

  const handleSelectStep = (step: number, stationId: StationId) => {
    setIsTourRunning(false);
    setCurrentStep(step);
    setSelectedStationId(stationId);
    setSelectedModuleId(null);
    sceneRef.current?.focusStation(stationId);
    soundSynth.playClick(560);
  };

  const handleTriggerAction = (actionId: number) => {
    setActiveActions((prev) => {
      const exists = prev.includes(actionId);
      const next = exists
        ? prev.filter((id) => id !== actionId)
        : [...prev, actionId];

      // Action #4: Apply Client Adjustment ($5,500)
      if (actionId === 4) {
        setRiskParams((rp) => ({
          ...rp,
          clientAdjustmentApplied: exists ? 0 : 5500,
        }));
      }
      return next;
    });
    soundSynth.playPlaceModule();
  };

  const handleSimulateRejectionScenario = () => {
    setStrata((prev) =>
      prev.map((s) =>
        s.id === 'stratum-2'
          ? { ...s, sampleMisstatement: 4200 }
          : s.id === 'stratum-3'
          ? { ...s, sampleMisstatement: 4800 }
          : s
      )
    );
    setActiveActions([]);
    setRiskParams((rp) => ({ ...rp, clientAdjustmentApplied: 0 }));
    sceneRef.current?.focusStation('decision-monument');
    soundSynth.playDecisionChime(false);
  };

  const handleRestoreAcceptedScenario = () => {
    setStrata(INITIAL_HILLSBURG_STRATA);
    setActiveActions([]);
    setRiskParams((rp) => ({ ...rp, clientAdjustmentApplied: 0 }));
    sceneRef.current?.focusStation('decision-monument');
    soundSynth.playDecisionChime(true);
  };

  const handleRotateModule = (id: string) => {
    setPlacedModules((prev) =>
      prev.map((m) =>
        m.id === id ? { ...m, rotationStep: (m.rotationStep + 1) % 4 } : m
      )
    );
    soundSynth.playClick(480);
  };

  const handleDeleteModule = (id: string) => {
    setPlacedModules((prev) => prev.filter((m) => m.id !== id));
    if (selectedModuleId === id) setSelectedModuleId(null);
    soundSynth.playClick(340);
  };

  const handleFocusModule = (id: string) => {
    setSelectedStationId(null);
    setSelectedModuleId(id);
    soundSynth.playClick(620);
  };

  const selectedModule = useMemo(
    () => placedModules.find((m) => m.id === selectedModuleId) ?? null,
    [placedModules, selectedModuleId]
  );

  return (
    <div className="relative w-screen h-screen overflow-hidden select-none">
      {/* Dedicated Full-Bleed Three.js Canvas Mount Outside Re-Rendering React HUD */}
      <div ref={canvasMountRef} className="fixed inset-0 w-screen h-screen" />

      {/* Graceful WebGL Context Loss Fallback */}
      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 text-slate-100 p-6">
          <div className="max-w-md text-center space-y-2">
            <h2 className="font-display font-semibold text-lg">
              Konteks WebGL Terhenti Sementara
            </h2>
            <p className="text-sm text-slate-400">
              Mesin grafis 3D sedang memulihkan konteks rendering. Muat ulang halaman jika tampilan belum kembali aktif.
            </p>
          </div>
        </div>
      )}

      {/* Minimal Top Bar */}
      <TopBar
        methodology={methodology}
        results={results}
        tm={riskParams.tolerableMisstatement}
        isDark={isDark}
        isTourRunning={isTourRunning}
        currentStep={currentStep}
        onToggleTheme={() => setIsDark((prev) => !prev)}
        onStartTour={handleStartTour}
        onResetSimulation={handleResetSimulation}
      />

      {/* Contextual 3D Station / Builder Module Inspector */}
      <NodeInspectorCard
        selectedStationId={selectedStationId}
        selectedModule={selectedModule}
        results={results}
        tm={riskParams.tolerableMisstatement}
        isDark={isDark}
        onClose={() => {
          setSelectedStationId(null);
          setSelectedModuleId(null);
        }}
        onJumpToTab={(tab) => {
          setActiveTab(tab);
          setIsDockCollapsed(false);
        }}
        onRotateModule={handleRotateModule}
        onDeleteModule={handleDeleteModule}
      />

      {/* Unified Collapsible Bottom Control Dock */}
      <BottomDock
        isCollapsed={isDockCollapsed}
        onToggleCollapse={() => setIsDockCollapsed((prev) => !prev)}
        activeTab={activeTab}
        onChangeTab={(tab) => {
          setActiveTab(tab);
          soundSynth.playClick(520);
        }}
        isDark={isDark}
        buildToolType={buildToolType}
        buildRotationStep={buildRotationStep}
        onSelectBuildTool={(type) => {
          setBuildToolType(type);
          soundSynth.playClick(540);
        }}
        onRotateBuildTool={() => {
          setBuildRotationStep((prev) => (prev + 1) % 4);
          soundSynth.playClick(480);
        }}
        placedModules={placedModules}
        onFocusModule={handleFocusModule}
        onDeleteModule={handleDeleteModule}
        explodeAmount={explodeAmount}
        onChangeExplode={setExplodeAmount}
        onCameraPreset={(preset: CameraPreset) => {
          sceneRef.current?.setCameraPreset(preset);
          soundSynth.playClick(580);
        }}
        isFlowActive={isFlowActive}
        onToggleFlow={() => setIsFlowActive((prev) => !prev)}
        flowSpeed={flowSpeed}
        onChangeFlowSpeed={setFlowSpeed}
        isAudioEnabled={isAudioEnabled}
        onToggleAudio={() => setIsAudioEnabled((prev) => !prev)}
        riskParams={riskParams}
        onUpdateRiskParams={handleUpdateRiskParams}
        methodology={methodology}
        onChangeMethodology={(m) => {
          setMethodology(m);
          sceneRef.current?.focusStation('methodology-gantry');
          soundSynth.playClick(600);
        }}
        strata={strata}
        onUpdateStratum={handleUpdateStratum}
        onResetStrata={() => setStrata(INITIAL_HILLSBURG_STRATA)}
        currentStep={currentStep}
        onSelectStep={handleSelectStep}
        confirmations={confirmations}
        onClassifyConfirmation={handleClassifyConfirmation}
        results={results}
        activeActions={activeActions}
        onTriggerAction={handleTriggerAction}
        onSimulateRejectionScenario={handleSimulateRejectionScenario}
        onRestoreAcceptedScenario={handleRestoreAcceptedScenario}
      />
    </div>
  );
}
