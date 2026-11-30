import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  FileText,
  X,
  ArrowRight,
  MapPin,
} from 'lucide-react';
import {
  type AuditHotspot,
  type EvidenceDocument,
  type FloatingDocInfo,
  type ZoneSpec,
} from '../data/auditCaseData';

export type InspectionTarget =
  | { kind: 'hotspot'; data: AuditHotspot }
  | { kind: 'doc'; data: FloatingDocInfo }
  | { kind: 'zone'; data: ZoneSpec };

interface EvidenceModalProps {
  target: InspectionTarget | null;
  solvedHotspots: Record<string, { selectedOptionId: string; isCorrect: boolean }>;
  onSubmitHotspotAnswer: (hotspotId: string, optionId: string, isCorrect: boolean) => void;
  onClose: () => void;
  onNextHotspot?: (currentId: string) => void;
}

const DocumentCard: React.FC<{ doc: EvidenceDocument }> = ({ doc }) => (
  <div className="border border-slate-700/80 bg-slate-900 rounded-lg p-3.5 flex flex-col gap-2.5">
    <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-2">
      <div>
        <div className="font-mono-tabular text-xs font-semibold text-sky-400">{doc.docCode}</div>
        <div className="text-sm font-semibold text-white">{doc.docTitle}</div>
      </div>
      <div className="text-right text-xs text-slate-400 shrink-0">
        <div>{doc.date}</div>
        <div className="text-slate-500">{doc.issuer}</div>
      </div>
    </div>
    <div className="flex flex-col gap-1.5">
      {doc.rows.map((r, i) => {
        const valColor =
          r.highlight === 'err'
            ? 'text-rose-300 font-semibold'
            : r.highlight === 'warn'
              ? 'text-amber-300 font-medium'
              : r.highlight === 'ok'
                ? 'text-emerald-300 font-medium'
                : 'text-slate-200';
        return (
          <div
            key={i}
            className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 text-xs py-1 border-b border-slate-800/70 last:border-b-0"
          >
            <span className="text-slate-400">{r.label}</span>
            <span className={`font-mono-tabular sm:text-right ${valColor}`}>{r.value}</span>
          </div>
        );
      })}
    </div>
  </div>
);

export const EvidenceModal: React.FC<EvidenceModalProps> = ({
  target,
  solvedHotspots,
  onSubmitHotspotAnswer,
  onClose,
  onNextHotspot,
}) => {
  const [selectedOpt, setSelectedOpt] = useState<string | null>(null);

  useEffect(() => {
    if (target && target.kind === 'hotspot') {
      const prev = solvedHotspots[target.data.id];
      setSelectedOpt(prev ? prev.selectedOptionId : null);
    } else {
      setSelectedOpt(null);
    }
  }, [target, solvedHotspots]);

  if (!target) return null;

  return (
    <div
      className="fixed inset-y-0 right-0 z-30 w-full max-w-xl p-4 flex items-center pointer-events-none"
      role="dialog"
      aria-modal="false"
      aria-label="Inspeksi Bukti Audit"
    >
      <div className="pointer-events-auto w-full max-h-[90dvh] bg-slate-950/96 border border-slate-700/90 rounded-xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-slate-800 bg-slate-900">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
              <MapPin className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span className="truncate">
                {target.kind === 'hotspot'
                  ? target.data.locationLabel
                  : target.kind === 'doc'
                    ? target.data.transitionLabel
                    : target.data.floorColorLabel}
              </span>
            </div>
            <h2 className="text-base md:text-lg font-bold text-white leading-snug">
              {target.kind === 'hotspot'
                ? target.data.title
                : target.kind === 'doc'
                  ? target.data.title
                  : target.data.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel bukti audit"
            className="w-9 h-9 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4">
          {target.kind === 'hotspot' && (
            <>
              <div className="border border-slate-800 bg-slate-900/90 rounded-lg p-3.5 flex flex-col gap-1.5">
                <div className="text-xs font-semibold text-sky-400">
                  {target.data.procedureTitle}
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {target.data.procedureDesc}
                </p>
                <div className="text-xs text-amber-300/90 mt-1">
                  Risiko Audit: {target.data.riskSummary}
                </div>
              </div>

              <div className="flex flex-col gap-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                  <FileText className="w-3.5 h-3.5 text-sky-400" />
                  <span>Bukti Transaksi &amp; Dokumen Terkait</span>
                </div>
                {target.data.documents.map((doc) => (
                  <DocumentCard key={doc.docCode} doc={doc} />
                ))}
              </div>

              {/* Interactive Audit Judgment */}
              <div className="border border-slate-700 bg-slate-900 rounded-lg p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white">
                    Pengujian &amp; Simpulan Auditor
                  </span>
                  <span className="text-xs font-mono-tabular text-slate-400">
                    {target.data.challenge.assertion}
                  </span>
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">
                  {target.data.challenge.question}
                </p>

                <div className="flex flex-col gap-2">
                  {target.data.challenge.options.map((opt) => {
                    const isPicked = selectedOpt === opt.id;
                    const solved = solvedHotspots[target.data.id];
                    let btnStyle =
                      'border-slate-700 bg-slate-950 hover:bg-slate-800 text-slate-200';
                    if (isPicked) {
                      btnStyle = opt.isCorrect
                        ? 'border-emerald-500 bg-emerald-950/70 text-emerald-100'
                        : 'border-rose-500 bg-rose-950/70 text-rose-100';
                    } else if (solved && solved.isCorrect && opt.isCorrect) {
                      btnStyle = 'border-emerald-600/70 bg-emerald-950/40 text-emerald-200';
                    }

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setSelectedOpt(opt.id);
                          onSubmitHotspotAnswer(target.data.id, opt.id, opt.isCorrect);
                        }}
                        className={`text-left text-xs p-3 rounded-lg border transition-colors cursor-pointer leading-relaxed ${btnStyle}`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                {selectedOpt && (() => {
                  const chosen = target.data.challenge.options.find((o) => o.id === selectedOpt);
                  if (!chosen) return null;
                  return (
                    <div
                      className={`p-3 rounded-lg border text-xs leading-relaxed flex flex-col gap-2 ${
                        chosen.isCorrect
                          ? 'border-emerald-600/70 bg-emerald-950/50 text-emerald-100'
                          : 'border-rose-600/70 bg-rose-950/50 text-rose-100'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-semibold">
                        {chosen.isCorrect ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                        )}
                        <span>{chosen.isCorrect ? 'Temuan Audit Terkonfirmasi' : 'Evaluasi Ulang Bukti'}</span>
                      </div>
                      <p>{chosen.feedback}</p>
                      {chosen.isCorrect && (
                        <div className="pt-2 border-t border-emerald-800/60 text-emerald-200">
                          <span className="font-semibold">Rekomendasi KKP: </span>
                          {target.data.challenge.correctAdjustment}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            </>
          )}

          {target.kind === 'doc' && (
            <>
              <p className="text-xs text-slate-300 leading-relaxed">
                Dokumen pengendalian internal yang menyertai perpindahan fisik persediaan di lantai pabrik PT. NDU.
              </p>
              <DocumentCard doc={target.data.document} />
            </>
          )}

          {target.kind === 'zone' && (
            <>
              <div className="border border-slate-800 bg-slate-900 rounded-lg p-3.5 flex flex-col gap-2">
                <div className="text-xs font-semibold text-white">Tata Letak Fisik &amp; Kontrol</div>
                <p className="text-xs text-slate-300 leading-relaxed">{target.data.physicalLayout}</p>
              </div>

              <div className="border border-slate-800 bg-slate-900 rounded-lg p-3.5 flex flex-col gap-2">
                <div className="text-xs font-semibold text-white">Jenis Persediaan &amp; Alur Proses</div>
                <ul className="text-xs text-slate-300 list-disc pl-4 flex flex-col gap-1">
                  {target.data.inventoryItems.map((it, i) => (
                    <li key={i}>{it}</li>
                  ))}
                  {target.data.processSteps.map((st, i) => (
                    <li key={`p-${i}`} className="text-sky-200/90">
                      {st}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="border border-slate-800 bg-slate-900 rounded-lg p-3.5 flex flex-col gap-1.5">
                  <div className="text-xs font-semibold text-sky-400">Dokumen Terkait</div>
                  <ul className="text-xs text-slate-300 list-disc pl-4 flex flex-col gap-1">
                    {target.data.documents.map((d, i) => (
                      <li key={i}>{d}</li>
                    ))}
                  </ul>
                </div>
                <div className="border border-slate-800 bg-slate-900 rounded-lg p-3.5 flex flex-col gap-1.5">
                  <div className="text-xs font-semibold text-amber-300">Risiko Audit Utama</div>
                  <ul className="text-xs text-slate-300 list-disc pl-4 flex flex-col gap-1">
                    {target.data.auditRisks.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-800 bg-slate-900 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 min-h-[38px] rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 cursor-pointer"
          >
            Tutup Panel
          </button>

          {target.kind === 'hotspot' && onNextHotspot && (
            <button
              type="button"
              onClick={() => onNextHotspot(target.data.id)}
              className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[38px] rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold cursor-pointer"
            >
              <span>Titik Audit Berikutnya</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
