import React, { useEffect } from 'react';
import { ArrowRight, Layers, ShieldCheck } from 'lucide-react';

interface TitleScreenProps {
  onStart: () => void;
  onOpenOrg: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({ onStart, onOpenOrg }) => {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onStart();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onStart]);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-start pointer-events-none p-6 md:p-12 bg-gradient-to-r from-slate-950/92 via-slate-950/70 to-transparent">
      <div className="pointer-events-auto max-w-lg w-full flex flex-col gap-6">
        <div className="flex items-center gap-3">
          <svg
            width="44"
            height="44"
            viewBox="0 0 44 44"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <polygon
              points="22,4 39,13 22,22 5,13"
              fill="#eab308"
              fillOpacity="0.22"
              stroke="#eab308"
              strokeWidth="1.8"
            />
            <polygon
              points="5,13 22,22 22,40 5,31"
              fill="#f97316"
              fillOpacity="0.2"
              stroke="#f97316"
              strokeWidth="1.8"
            />
            <polygon
              points="39,13 22,22 22,40 39,31"
              fill="#22c55e"
              fillOpacity="0.2"
              stroke="#22c55e"
              strokeWidth="1.8"
            />
            <path
              d="M14 20.5h16M14 25h10"
              stroke="#f8fafc"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
          <div className="text-xs text-slate-300 tracking-wide">
            Praktikum Mata Kuliah Auditing · PT. NDU
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-white leading-tight [text-wrap:balance]">
            Simulasi Audit 3D Siklus Produksi &amp; Persediaan
          </h1>
          <p className="text-sm md:text-base text-slate-300 leading-relaxed">
            Telusuri alur manufaktur sofa kayu berlapis kain PT. NDU secara Isometric 45° — mulai dari Gudang Bahan Baku, Departemen Cutting, Upholstery, Finishing, hingga Uji Pisah Batas di Gudang Barang Jadi.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs text-slate-300 border border-slate-800 bg-slate-900/90 rounded-lg p-3.5">
          <div>
            <div className="text-slate-400">Kebijakan Persediaan</div>
            <div className="font-semibold text-white mt-0.5">Perpetual · FIFO</div>
          </div>
          <div>
            <div className="text-slate-400">Sistem Biaya</div>
            <div className="font-semibold text-white mt-0.5">Job Order &amp; Process</div>
          </div>
          <div>
            <div className="text-slate-400">Zona Terbatas</div>
            <div className="font-semibold text-white mt-0.5">RM · WIP (A/B) · FG</div>
          </div>
          <div>
            <div className="text-slate-400">Misi Lapangan</div>
            <div className="font-semibold text-amber-300 mt-0.5 font-mono-tabular">4 Titik Kritis Audit</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onStart}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Mulai Audit Lapangan</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenOrg}
            className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] rounded-lg border border-slate-700 bg-slate-900/90 hover:bg-slate-800 text-slate-200 font-medium text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ShieldCheck className="w-4 h-4 text-sky-400" />
            <span>Struktur &amp; Kebijakan</span>
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-400">
          <Layers className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <span>
            Seret/WASD Putar &amp; Geser · Gulir Zoom · Klik Ikon Dokumen 3D · 1–4 Titik Audit · C Atap Cutaway
          </span>
        </div>
      </div>
    </div>
  );
};
