import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  FileCheck2,
  Home,
  Pause,
  Play,
  ShieldCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { soundEngine } from './audio/soundEngine';
import { EvidenceModal, type InspectionTarget } from './components/EvidenceModal';
import { OrgStructureModal } from './components/OrgStructureModal';
import { TitleScreen } from './components/TitleScreen';
import {
  AUDIT_HOTSPOTS,
  FLOATING_DOCS,
  ZONES,
  type DocBeaconId,
  type HotspotId,
  type ZoneId,
} from './data/auditCaseData';
import { FactoryAuditScene, type HoverPayload } from './scene/FactoryAuditScene';

type GamePhase = 'title' | 'playing';

const ZONE_BUTTONS: { id: ZoneId; label: string; dotColor: string }[] = [
  { id: 'overview', label: 'Semua Zona', dotColor: '#38bdf8' },
  { id: 'rm', label: 'Gudang RM', dotColor: '#eab308' },
  { id: 'dept1', label: 'Dept 1 Rangka', dotColor: '#0d9488' },
  { id: 'wip', label: 'Gudang WIP', dotColor: '#f97316' },
  { id: 'dept2', label: 'Dept 2 Jok', dotColor: '#2563eb' },
  { id: 'dept3', label: 'Dept 3 Packing', dotColor: '#7c3aed' },
  { id: 'fg', label: 'Gudang FG', dotColor: '#16a34a' },
];

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<FactoryAuditScene | null>(null);

  const [gamePhase, setGamePhase] = useState<GamePhase>('title');
  const [activeZone, setActiveZone] = useState<ZoneId>('overview');
  const [inspectionTarget, setInspectionTarget] = useState<InspectionTarget | null>(null);
  const [hoverInfo, setHoverInfo] = useState<HoverPayload | null>(null);
  const [flowPlaying, setFlowPlaying] = useState(true);
  const [cutawayOpen, setCutawayOpen] = useState(true);
  const [muted, setMuted] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [modalMode, setModalMode] = useState<'org' | 'report' | null>(null);
  const [webglNotice, setWebglNotice] = useState<string | null>(null);

  const [solvedHotspots, setSolvedHotspots] = useState<
    Record<string, { selectedOptionId: string; isCorrect: boolean }>
  >({});
  const [attemptsCount, setAttemptsCount] = useState(0);

  const solvedCount = useMemo(
    () => Object.values(solvedHotspots).filter((v) => v.isCorrect).length,
    [solvedHotspots]
  );

  // Sync completion visual state to 3D beacons
  useEffect(() => {
    const engine = sceneRef.current;
    if (!engine) return;
    AUDIT_HOTSPOTS.forEach((hs) => {
      engine.markHotspotCompleted(hs.id, Boolean(solvedHotspots[hs.id]?.isCorrect));
    });
  }, [solvedHotspots]);

  const handleOpenHotspot = useCallback((id: HotspotId) => {
    const hs = AUDIT_HOTSPOTS.find((h) => h.id === id);
    if (!hs) return;
    soundEngine.playSelect();
    setGamePhase('playing');
    setActiveZone(hs.zoneId);
    setInspectionTarget({ kind: 'hotspot', data: hs });
    sceneRef.current?.focusHotspot(id);
  }, []);

  const handleOpenDoc = useCallback((id: DocBeaconId) => {
    const doc = FLOATING_DOCS.find((d) => d.id === id);
    if (!doc) return;
    soundEngine.playSelect();
    setGamePhase('playing');
    setActiveZone(doc.zoneId);
    setInspectionTarget({ kind: 'doc', data: doc });
    sceneRef.current?.focusZone(doc.zoneId);
  }, []);

  const handleOpenZone = useCallback((id: ZoneId) => {
    const z = ZONES[id];
    if (!z) return;
    soundEngine.playSelect();
    setActiveZone(id);
    sceneRef.current?.focusZone(id);
    if (id === 'overview') {
      setInspectionTarget(null);
    } else {
      setInspectionTarget({ kind: 'zone', data: z });
    }
  }, []);

  // Mount Three.js scene once in isolated ref container
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new FactoryAuditScene(container, {
      onSelectHotspot: (id) => handleOpenHotspot(id),
      onSelectFloatingDoc: (id) => handleOpenDoc(id),
      onSelectZone: (id) => handleOpenZone(id),
      onHoverChange: (hover) => setHoverInfo(hover),
      onWebglError: (msg) => setWebglNotice(msg),
    });
    sceneRef.current = engine;

    return () => {
      engine.dispose();
      sceneRef.current = null;
    };
  }, [handleOpenHotspot, handleOpenDoc, handleOpenZone]);

  const handleStartGame = useCallback(() => {
    soundEngine.playSelect();
    setGamePhase('playing');
    sceneRef.current?.setTitleOrbit(false);
    sceneRef.current?.focusZone('overview');
  }, []);

  const handleToggleFlow = useCallback(() => {
    setFlowPlaying((prev) => {
      const next = !prev;
      sceneRef.current?.setFlowPlaying(next);
      return next;
    });
  }, []);

  const handleToggleCutaway = useCallback(() => {
    setCutawayOpen((prev) => {
      const next = !prev;
      sceneRef.current?.setCutaway(next);
      return next;
    });
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  const handleSubmitHotspotAnswer = useCallback(
    (hotspotId: string, optionId: string, isCorrect: boolean) => {
      setAttemptsCount((c) => c + 1);
      if (isCorrect) {
        soundEngine.playCorrect();
      } else {
        soundEngine.playWrong();
      }

      setSolvedHotspots((prev) => {
        const next = {
          ...prev,
          [hotspotId]: { selectedOptionId: optionId, isCorrect },
        };
        const totalSolved = Object.values(next).filter((v) => v.isCorrect).length;
        if (isCorrect && totalSolved === AUDIT_HOTSPOTS.length) {
          setTimeout(() => {
            soundEngine.playComplete();
            setModalMode('report');
          }, 700);
        }
        return next;
      });
    },
    []
  );

  const handleNextHotspot = useCallback(
    (currentId: string) => {
      const idx = AUDIT_HOTSPOTS.findIndex((h) => h.id === currentId);
      const nextHs = AUDIT_HOTSPOTS[(idx + 1) % AUDIT_HOTSPOTS.length];
      handleOpenHotspot(nextHs.id);
    },
    [handleOpenHotspot]
  );

  const handleReplay = useCallback(() => {
    setSolvedHotspots({});
    setAttemptsCount(0);
    setModalMode(null);
    setInspectionTarget(null);
    setActiveZone('overview');
    sceneRef.current?.focusZone('overview');
  }, []);

  // Global keyboard shortcuts during play
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (gamePhase !== 'playing') return;
      const tag = (document.activeElement?.tagName || '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'Escape') {
        if (modalMode) {
          setModalMode(null);
        } else if (inspectionTarget) {
          setInspectionTarget(null);
        } else {
          setGamePhase('title');
          sceneRef.current?.setTitleOrbit(true);
        }
      } else if (e.key === '0' || e.key === 'r' || e.key === 'R') {
        handleOpenZone('overview');
      } else if (e.key === '1') {
        handleOpenHotspot('hotspot1');
      } else if (e.key === '2') {
        handleOpenHotspot('hotspot2');
      } else if (e.key === '3') {
        handleOpenHotspot('hotspot3');
      } else if (e.key === '4') {
        handleOpenHotspot('hotspot4');
      } else if (e.key === 'c' || e.key === 'C') {
        handleToggleCutaway();
      } else if (e.key === 'm' || e.key === 'M') {
        handleToggleMute();
      } else if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((d) => !d);
      } else if (e.key === ' ' && !modalMode && !inspectionTarget) {
        e.preventDefault();
        handleToggleFlow();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    gamePhase,
    modalMode,
    inspectionTarget,
    handleOpenZone,
    handleOpenHotspot,
    handleToggleCutaway,
    handleToggleMute,
    handleToggleFlow,
  ]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-slate-950 select-none">
      {/* Isolated WebGL Canvas Mount */}
      <div
        ref={mountRef}
        className="absolute inset-0 w-full h-full"
        aria-label="Kanvas Simulasi Pabrik Isometric 3D PT. NDU"
      />

      {/* Single 3D Projected Hover Tooltip */}
      {gamePhase === 'playing' && hoverInfo && (
        <div
          className="fixed z-20 pointer-events-none -translate-x-1/2 -translate-y-full px-3 py-1.5 rounded-lg bg-slate-950/95 border border-slate-600 shadow-lg text-xs whitespace-nowrap"
          style={{ left: hoverInfo.screenX, top: hoverInfo.screenY }}
        >
          <span className="font-mono-tabular font-semibold text-sky-400 mr-2">
            {hoverInfo.code}
          </span>
          <span className="text-white font-medium">{hoverInfo.title}</span>
        </div>
      )}

      {/* WebGL Context Lost Notice */}
      {webglNotice && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg bg-rose-950 border border-rose-600 text-xs text-rose-100">
          {webglNotice}
        </div>
      )}

      {/* Title Screen */}
      {gamePhase === 'title' && (
        <TitleScreen
          onStart={handleStartGame}
          onOpenOrg={() => setModalMode('org')}
        />
      )}

      {/* Active HUD (Zero-Occlusion: pointer-events-none wrapper, no backdrop-filter) */}
      {gamePhase === 'playing' && (
        <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-4">
          {/* Top Minimal Perimeter Status Cluster */}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="pointer-events-auto flex items-center gap-3 px-3.5 py-2 rounded-xl bg-slate-950/92 border border-slate-800 shadow-lg">
              <button
                type="button"
                onClick={() => {
                  setGamePhase('title');
                  setInspectionTarget(null);
                  sceneRef.current?.setTitleOrbit(true);
                }}
                aria-label="Kembali ke layar judul"
                className="w-8 h-8 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 flex items-center justify-center cursor-pointer"
              >
                <Home className="w-4 h-4" />
              </button>
              <div className="flex flex-col">
                <span className="text-xs font-bold text-white leading-tight">
                  PT. NDU · Audit Pabrik Sofa
                </span>
                <span className="text-[11px] text-slate-400 leading-tight">
                  Perpetual FIFO · Job Order &amp; Process Costing
                </span>
              </div>
            </div>

            {/* Hotspot Mission Quick Strip + Actions */}
            <div className="pointer-events-auto flex flex-wrap items-center gap-2 px-3 py-2 rounded-xl bg-slate-950/92 border border-slate-800 shadow-lg">
              <div className="flex items-center gap-1.5 pr-2 border-r border-slate-800">
                <span className="text-xs text-slate-400">Titik Audit</span>
                <span className="font-mono-tabular text-xs font-bold text-emerald-400">
                  {solvedCount}/4
                </span>
              </div>

              {AUDIT_HOTSPOTS.map((hs) => {
                const isSolved = Boolean(solvedHotspots[hs.id]?.isCorrect);
                const isActive =
                  inspectionTarget?.kind === 'hotspot' && inspectionTarget.data.id === hs.id;
                return (
                  <button
                    key={hs.id}
                    type="button"
                    onClick={() => handleOpenHotspot(hs.id)}
                    className={`px-2.5 py-1.5 min-h-[34px] rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 font-mono-tabular border ${
                      isActive
                        ? 'bg-sky-500 text-slate-950 border-sky-400 font-semibold'
                        : isSolved
                          ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700/80 hover:bg-emerald-900/80'
                          : 'bg-slate-900 text-slate-200 border-slate-700 hover:bg-slate-800'
                    }`}
                  >
                    #{hs.number} {isSolved ? '✓' : ''}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setModalMode('org')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-medium text-slate-200 cursor-pointer whitespace-nowrap shrink-0"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-sky-400" />
                <span>Organisasi</span>
              </button>

              <button
                type="button"
                onClick={() => setModalMode('report')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-medium text-slate-200 cursor-pointer whitespace-nowrap shrink-0"
              >
                <FileCheck2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Laporan KKP</span>
              </button>
            </div>
          </div>

          {/* Bottom Unified Collapsible Control Dock */}
          <div className="flex flex-col items-center gap-1.5">
            <button
              type="button"
              onClick={() => setDockCollapsed((v) => !v)}
              className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1 rounded-t-lg bg-slate-950/92 border border-b-0 border-slate-700 text-[11px] font-medium text-slate-300 hover:text-white cursor-pointer"
            >
              {dockCollapsed ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5" />
                  <span>Tampilkan Kendali (H)</span>
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5" />
                  <span>Sembunyikan Kendali (H)</span>
                </>
              )}
            </button>

            {!dockCollapsed && (
              <div className="pointer-events-auto max-w-[min(980px,95vw)] w-full flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-slate-950/94 border border-slate-700/90 shadow-2xl">
                {/* Zone Quick Jump Pills */}
                <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Zona Pabrik">
                  {ZONE_BUTTONS.map((zb) => {
                    const isAct = activeZone === zb.id;
                    return (
                      <button
                        key={zb.id}
                        type="button"
                        onClick={() => handleOpenZone(zb.id)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[36px] rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                          isAct
                            ? 'bg-sky-500/20 border-sky-400 text-white font-semibold'
                            : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: zb.dotColor }}
                          aria-hidden="true"
                        />
                        <span>{zb.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Simulation & View Toggles */}
                <div className="flex items-center gap-1.5 pl-1">
                  <button
                    type="button"
                    onClick={handleToggleFlow}
                    aria-label={flowPlaying ? 'Jeda alur forklift' : 'Putar alur forklift'}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-medium text-slate-200 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {flowPlaying ? (
                      <>
                        <Pause className="w-3.5 h-3.5 text-amber-300" />
                        <span>Jeda Alur</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Putar Alur</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleCutaway}
                    aria-pressed={cutawayOpen}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg border text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 ${
                      cutawayOpen
                        ? 'border-sky-500/70 bg-sky-500/15 text-sky-200'
                        : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {cutawayOpen ? (
                      <Eye className="w-3.5 h-3.5" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5" />
                    )}
                    <span>Atap Cutaway</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleMute}
                    aria-label={muted ? 'Aktifkan suara' : 'Bisukan suara'}
                    className="w-9 h-9 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 flex items-center justify-center cursor-pointer shrink-0"
                  >
                    {muted ? (
                      <VolumeX className="w-4 h-4 text-slate-400" />
                    ) : (
                      <Volume2 className="w-4 h-4 text-sky-400" />
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Interactive Evidence / Hotspot / Zone Drawer */}
      {gamePhase === 'playing' && (
        <EvidenceModal
          target={inspectionTarget}
          solvedHotspots={solvedHotspots}
          onSubmitHotspotAnswer={handleSubmitHotspotAnswer}
          onClose={() => setInspectionTarget(null)}
          onNextHotspot={handleNextHotspot}
        />
      )}

      {/* Organizational Structure / Final Audit Report Modal */}
      {modalMode && (
        <OrgStructureModal
          mode={modalMode}
          solvedHotspots={solvedHotspots}
          attemptsCount={attemptsCount}
          onClose={() => setModalMode(null)}
          onJumpHotspot={(id) => {
            setModalMode(null);
            handleOpenHotspot(id);
          }}
          onReplay={handleReplay}
        />
      )}
    </div>
  );
}
