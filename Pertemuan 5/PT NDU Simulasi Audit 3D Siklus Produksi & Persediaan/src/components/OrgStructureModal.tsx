import React from 'react';
import { Award, CheckCircle2, RotateCcw, Shield, X } from 'lucide-react';
import {
  ACCOUNTING_POLICY,
  AUDIT_HOTSPOTS,
  ORG_ROLES,
  type HotspotId,
} from '../data/auditCaseData';

interface OrgStructureModalProps {
  mode: 'org' | 'report';
  solvedHotspots: Record<string, { selectedOptionId: string; isCorrect: boolean }>;
  attemptsCount: number;
  onClose: () => void;
  onJumpHotspot: (id: HotspotId) => void;
  onReplay: () => void;
}

export const OrgStructureModal: React.FC<OrgStructureModalProps> = ({
  mode,
  solvedHotspots,
  attemptsCount,
  onClose,
  onJumpHotspot,
  onReplay,
}) => {
  const correctCount = Object.values(solvedHotspots).filter((s) => s.isCorrect).length;
  const accuracy = attemptsCount > 0 ? Math.round((correctCount / attemptsCount) * 100) : 0;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/80"
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'org' ? 'Struktur Organisasi & Kebijakan PT. NDU' : 'Laporan Simpulan Audit'}
    >
      <div className="w-full max-w-3xl max-h-[88dvh] bg-slate-950 border border-slate-700 rounded-xl shadow-2xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-800 bg-slate-900">
          <div className="flex items-center gap-2.5">
            {mode === 'report' ? (
              <Award className="w-5 h-5 text-emerald-400" />
            ) : (
              <Shield className="w-5 h-5 text-sky-400" />
            )}
            <h2 className="text-lg font-bold text-white">
              {mode === 'report'
                ? 'Laporan Simpulan Audit Lapangan — PT. NDU'
                : 'Pengendalian Internal & Kebijakan Akuntansi PT. NDU'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela"
            className="w-9 h-9 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-5">
          {mode === 'report' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="border border-slate-800 bg-slate-900 rounded-lg p-4">
                <div className="text-xs text-slate-400">Titik Audit Selesai</div>
                <div className="text-2xl font-bold text-emerald-400 font-mono-tabular mt-1">
                  {correctCount} / {AUDIT_HOTSPOTS.length}
                </div>
              </div>
              <div className="border border-slate-800 bg-slate-900 rounded-lg p-4">
                <div className="text-xs text-slate-400">Akurasi Pengujian</div>
                <div className="text-2xl font-bold text-sky-400 font-mono-tabular mt-1">
                  {accuracy}%
                </div>
              </div>
              <div className="border border-slate-800 bg-slate-900 rounded-lg p-4">
                <div className="text-xs text-slate-400">Status Opini Persediaan</div>
                <div className="text-sm font-semibold text-white mt-2">
                  {correctCount === 4 ? 'Siap Usulan Koreksi (AJE)' : 'Dalam Pemeriksaan'}
                </div>
              </div>
            </div>
          )}

          {/* Accounting Policy Summary */}
          <div className="border border-slate-800 bg-slate-900 rounded-lg p-4 flex flex-col gap-2">
            <div className="text-xs font-semibold text-sky-400">
              Kebijakan Akuntansi &amp; Sistem Biaya ({ACCOUNTING_POLICY.company})
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <div className="text-slate-400">Bidang Usaha</div>
                <div className="text-slate-200 font-medium">{ACCOUNTING_POLICY.business}</div>
              </div>
              <div>
                <div className="text-slate-400">Metode Pencatatan &amp; Penilaian</div>
                <div className="text-slate-200 font-medium">
                  {ACCOUNTING_POLICY.inventorySystem} · {ACCOUNTING_POLICY.valuationMethod}
                </div>
              </div>
              <div className="sm:col-span-2">
                <div className="text-slate-400">Sistem Akumulasi Biaya</div>
                <div className="text-slate-200 font-medium">{ACCOUNTING_POLICY.costingSystem}</div>
              </div>
            </div>
          </div>

          {/* Segregation of Duties Matrix */}
          <div className="flex flex-col gap-2.5">
            <div className="text-xs font-semibold text-slate-200">
              Pemisahan Tugas (Segregation of Duties) — Siklus Produksi &amp; Persediaan
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ORG_ROLES.map((r) => (
                <div
                  key={r.role}
                  className="border border-slate-800 bg-slate-900/90 rounded-lg p-3.5 flex flex-col gap-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white">{r.role}</span>
                    <span className="text-[11px] font-mono-tabular text-slate-400">
                      {r.uniformColorName}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{r.authority}</p>
                  <p className="text-[11px] text-slate-400 leading-relaxed">{r.segregationNote}</p>
                </div>
              ))}
            </div>
          </div>

          {/* 4 Critical Audit Hotspots Tracker */}
          <div className="flex flex-col gap-2.5">
            <div className="text-xs font-semibold text-slate-200">
              Ringkasan 4 Titik Kritis Audit &amp; Rekomendasi Koreksi
            </div>
            <div className="flex flex-col gap-2">
              {AUDIT_HOTSPOTS.map((hs) => {
                const isDone = solvedHotspots[hs.id]?.isCorrect;
                return (
                  <div
                    key={hs.id}
                    className="border border-slate-800 bg-slate-900 rounded-lg p-3.5 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <CheckCircle2
                          className={`w-4 h-4 shrink-0 ${
                            isDone ? 'text-emerald-400' : 'text-slate-600'
                          }`}
                        />
                        <span className="text-xs font-semibold text-white">{hs.title}</span>
                      </div>
                      <p className="text-xs text-slate-400 pl-6">
                        {isDone ? hs.challenge.correctAdjustment : hs.procedureTitle}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onJumpHotspot(hs.id)}
                      className="px-3 py-1.5 min-h-[34px] rounded-md border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-medium text-sky-300 shrink-0 cursor-pointer"
                    >
                      {isDone ? 'Tinjau' : 'Periksa'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="px-6 py-3.5 border-t border-slate-800 bg-slate-900 flex items-center justify-between gap-3">
          {mode === 'report' ? (
            <button
              type="button"
              onClick={onReplay}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[38px] rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Ulangi Praktikum</span>
            </button>
          ) : (
            <span className="text-xs text-slate-400">
              Gunakan sudut kamera 45° atau klik ikon dokumen di dalam pabrik.
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 min-h-[38px] rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold cursor-pointer"
          >
            Kembali ke Simulasi 3D
          </button>
        </div>
      </div>
    </div>
  );
};
