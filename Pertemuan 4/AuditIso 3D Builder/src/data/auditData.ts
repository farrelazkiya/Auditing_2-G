import {
  AlternativeActionInfo,
  AuditRiskParams,
  AuditStepInfo,
  BuilderModuleSpec,
  ConfirmationCase,
  PlacedModule,
  StationId,
  StratumRow,
} from '../types/audit';

export const DEFAULT_RISK_PARAMS: AuditRiskParams = {
  inherentRisk: 0.60,
  controlRisk: 0.25,
  acceptableAuditRisk: 0.05,
  stotAdjustment: 0.02,
  arir: 0.10,
  tolerableMisstatement: 15000,
  estimatedMisstatement: 2500,
  populationBookValue: 207295,
  populationAccounts: 40,
  sampleExpansionFactor: 1,
  clientAdjustmentApplied: 0,
};

export const INITIAL_HILLSBURG_STRATA: StratumRow[] = [
  {
    id: 'stratum-1',
    name: 'Stratum 1',
    criteria: '> $15.000 (100% Audit)',
    populationBookValue: 88955,
    populationCount: 3,
    sampleBookValue: 88955,
    sampleCount: 3,
    sampleMisstatement: -2740,
    is100Percent: true,
  },
  {
    id: 'stratum-2',
    name: 'Stratum 2',
    criteria: '$5.000 – $15.000',
    populationBookValue: 71235,
    populationCount: 10,
    sampleBookValue: 43995,
    sampleCount: 9,
    sampleMisstatement: 971,
    is100Percent: false,
  },
  {
    id: 'stratum-3',
    name: 'Stratum 3',
    criteria: '< $5.000',
    populationBookValue: 47105,
    populationCount: 27,
    sampleBookValue: 13105,
    sampleCount: 7,
    sampleMisstatement: 2158,
    is100Percent: false,
  },
];

export const INITIAL_CONFIRMATIONS: ConfirmationCase[] = [
  {
    id: 'conf-5111',
    accountCode: '#5111',
    customerName: 'PT Mega Perkasa',
    stratumId: 'stratum-2',
    bookValue: 12910,
    confirmedOrAuditedValue: 12910,
    evidenceNote:
      'Debitur melaporkan telah mentransfer giro pelunasan pada 29 Desember. Verifikasi rekening koran bank 3 Januari menunjukkan kliring efektif masuk pada 3 Januari (deposit in transit).',
    trueCategory: 'timing_difference',
    userClassification: 'timing_difference',
    clearingDate: '3 Januari',
  },
  {
    id: 'conf-4082',
    accountCode: '#4082',
    customerName: 'CV Sentosa Jaya',
    stratumId: 'stratum-1',
    bookValue: 34200,
    confirmedOrAuditedValue: 36940,
    evidenceNote:
      'Nota kredit retur penjualan akhir tahun tertinggal pencatatan dua kali dan kesalahan kurs faktur ekspor mengakibatkan nilai buku kurang saji $2.740.',
    trueCategory: 'factual_misstatement',
    userClassification: 'factual_misstatement',
  },
  {
    id: 'conf-6204',
    accountCode: '#6204',
    customerName: 'PT Graha Konstruksi',
    stratumId: 'stratum-2',
    bookValue: 9850,
    confirmedOrAuditedValue: 8879,
    evidenceNote:
      'Kesalahan penagihan harga satuan pada faktur #INV-8821 dan pengiriman barang tanggal 2 Januari dicatat sebagai penjualan Desember (lebih saji $971).',
    trueCategory: 'factual_misstatement',
    userClassification: 'factual_misstatement',
  },
  {
    id: 'conf-7190',
    accountCode: '#7190',
    customerName: 'UD Makmur Abadi',
    stratumId: 'stratum-3',
    bookValue: 4320,
    confirmedOrAuditedValue: 2162,
    evidenceNote:
      'Retur barang rusak sebesar $2.158 telah diterima gudang 28 Desember dengan bukti receiving report, namun belum dibukukan ke buku besar piutang.',
    trueCategory: 'factual_misstatement',
    userClassification: 'factual_misstatement',
  },
  {
    id: 'conf-3318',
    accountCode: '#3318',
    customerName: 'PT Nusantara Logistik',
    stratumId: 'stratum-1',
    bookValue: 29450,
    confirmedOrAuditedValue: 29450,
    evidenceNote:
      'Konfirmasi positif diterima tanpa selisih. Saldo per 31 Desember sesuai dengan sub-buku besar dan bukti pengiriman (bill of lading).',
    trueCategory: 'valid',
    userClassification: 'valid',
  },
  {
    id: 'conf-5840',
    accountCode: '#5840',
    customerName: 'PT Karya Mandiri',
    stratumId: 'stratum-2',
    bookValue: 11400,
    confirmedOrAuditedValue: 11400,
    evidenceNote:
      'Tidak merespons konfirmasi pertama; prosedur alternatif memeriksa penerimaan kas 8 Januari sebesar $11.400 dan faktur penjualan #INV-8790 — saldo valid.',
    trueCategory: 'valid',
    userClassification: 'valid',
  },
];

export const AUDIT_STEPS_14: AuditStepInfo[] = [
  {
    step: 1,
    phase: 1,
    phaseTitle: 'Fase I: Merencanakan Sampel',
    title: 'Menetapkan Tujuan Pengujian Audit',
    stationId: 'risk-core',
    summary:
      'Menentukan apakah saldo Piutang Usaha ($207.295 pada Hillsburg Hardware Co.) telah disajikan secara wajar tanpa salah saji material.',
    nonstatNote: 'Fokus kewajaran saldo per stratum nilai akun pelanggan.',
    musNote: 'Menguji apakah saldo tercatat tidak mengandung lebih saji material per dolar.',
    variablesNote: 'Mengestimasi nilai total salah saji atau nilai audit populasi.',
  },
  {
    step: 2,
    phase: 1,
    phaseTitle: 'Fase I: Merencanakan Sampel',
    title: 'Memutuskan Keberlakuan Sampling Audit',
    stationId: 'risk-core',
    summary:
      'Memilah prosedur konfirmasi piutang (menggunakan sampling) dari pengujian 100% atas pos besar atau prosedur analitis.',
    nonstatNote: 'Stratum 1 (> $15.000) diaudit 100%, Stratum 2 & 3 menggunakan sampling.',
    musNote: 'Pos di atas sampling interval otomatis terpilih 100%.',
    variablesNote: 'Populasi besar dengan selisih diharapkan cocok untuk Difference Estimation.',
  },
  {
    step: 3,
    phase: 1,
    phaseTitle: 'Fase I: Merencanakan Sampel',
    title: 'Mendefinisikan Salah Saji (Misstatement)',
    stationId: 'risk-core',
    summary:
      'Menetapkan kondisi ketidaksesuaian antara nilai buku tercatat dan nilai audit nyata (memisahkan perbedaan waktu vs salah saji nyata).',
    nonstatNote: 'Dinyatakan dalam nilai moneter ($) per pos atau stratum.',
    musNote: 'Diukur menggunakan rasio tainting = (Nilai Buku - Nilai Audit) / Nilai Buku.',
    variablesNote: 'Dinyatakan sebagai selisih langsung D = Nilai Buku - Nilai Audit.',
  },
  {
    step: 4,
    phase: 1,
    phaseTitle: 'Fase I: Merencanakan Sampel',
    title: 'Mendefinisikan Populasi',
    stationId: 'population-vault',
    summary:
      'Menentukan cakupan seluruh 40 akun pelanggan Piutang Usaha per tanggal neraca senilai $207.295 serta memverifikasi kelengkapannya.',
    nonstatNote: 'Populasi dikelompokkan menjadi 3 stratum saldo.',
    musNote: 'Populasi diperlakukan sebagai 207.295 unit dolar individual ($1).',
    variablesNote: 'Populasi terdiri dari N = 40 unit akun atau faktur fisik.',
  },
  {
    step: 5,
    phase: 1,
    phaseTitle: 'Fase I: Merencanakan Sampel',
    title: 'Mendefinisikan Unit Sampling',
    stationId: 'methodology-gantry',
    summary:
      'Menetapkan unit dasar pemilihan sampel sesuai pendekatan metodologi audit yang dipilih pada gerbang metodologi.',
    nonstatNote: 'Unit sampling berupa akun pelanggan terstratifikasi.',
    musNote: 'Unit sampling adalah setiap satu dolar ($1) individual dalam saldo.',
    variablesNote: 'Unit sampling berupa akun pelanggan atau faktur fisik individual.',
  },
  {
    step: 6,
    phase: 1,
    phaseTitle: 'Fase I: Merencanakan Sampel',
    title: 'Menetapkan Tolerable Misstatement (TM)',
    stationId: 'decision-monument',
    summary:
      'Mengalokasikan materialitas pelaksanaan ke akun Piutang Usaha sebesar $15.000 sebagai batas maksimum salah saji yang masih diterima.',
    nonstatNote: 'TM ($15.000) menjadi ambang batas bagi total Point Estimate.',
    musNote: 'TM ($15.000) menentukan Sampling Interval dan batas Upper Misstatement Bound.',
    variablesNote: 'TM ($15.000) dibandingkan dengan batas keyakinan D̂ ± Presisi A.',
  },
  {
    step: 7,
    phase: 1,
    phaseTitle: 'Fase I: Merencanakan Sampel',
    title: 'Menetapkan ARIA (Risiko Beta)',
    stationId: 'risk-core',
    summary:
      'Menentukan Acceptable Risk of Incorrect Acceptance berdasarkan Inherent Risk, Control Risk (SPI), serta hasil STOT dan prosedur analitis.',
    nonstatNote: 'SPI efektif (CR rendah) menaikkan ARIA sehingga sampel dapat lebih efisien.',
    musNote: 'ARIA menentukan Confidence Factor (tabel Poisson) untuk ukuran sampel.',
    variablesNote: 'ARIA dan ARIR menentukan nilai Z untuk menghitung presisi dan ukuran sampel.',
  },
  {
    step: 8,
    phase: 1,
    phaseTitle: 'Fase I: Merencanakan Sampel',
    title: 'Mengestimasi Salah Saji dalam Populasi',
    stationId: 'risk-core',
    summary:
      'Memperkirakan ekspektasi salah saji populasi dari riwayat audit sebelumnya dan pengendalian transaksi klien.',
    nonstatNote: 'Ekspektasi salah saji lebih tinggi menuntut ukuran sampel lebih besar.',
    musNote: 'Estimasi salah saji memengaruhi factor tambahan dan pengurangan sampling interval.',
    variablesNote: 'Membutuhkan estimasi standar deviasi selisih (SD) populasi.',
  },
  {
    step: 9,
    phase: 1,
    phaseTitle: 'Fase I: Merencanakan Sampel',
    title: 'Menentukan Ukuran Sampel Awal',
    stationId: 'methodology-gantry',
    summary:
      'Menghitung jumlah item sampel awal menggunakan formula atau pertimbangan terstruktur masing-masing jalur metodologi.',
    nonstatNote: 'Formula AICPA / alokasi terstratifikasi (total 19 akun pada Hillsburg).',
    musNote: 'n = Nilai Buku Populasi / Sampling Interval (TM / Confidence Factor).',
    variablesNote: 'n = [N · (Z_ARIA + Z_ARIR) · SD / (TM - E*)]².',
  },
  {
    step: 10,
    phase: 2,
    phaseTitle: 'Fase II: Pelaksanaan Pengujian',
    title: 'Memilih Sampel dari Populasi',
    stationId: 'population-vault',
    summary:
      'Menarik item sampel secara objektif tanpa bias agar seluruh elemen populasi memiliki peluang pemilihan terukur.',
    nonstatNote: 'Pemilihan acak terstratifikasi di Stratum 2 dan Stratum 3.',
    musNote: 'Pemilihan sistematis PPS dengan random start dan interval konstan.',
    variablesNote: 'Pemilihan acak sederhana atau acak terstratifikasi atas N akun.',
  },
  {
    step: 11,
    phase: 2,
    phaseTitle: 'Fase II: Pelaksanaan Pengujian',
    title: 'Melaksanakan Prosedur Audit Lapangan',
    stationId: 'confirmation-hub',
    summary:
      'Mengirim konfirmasi piutang dan menjalankan prosedur alternatif (subsequent cash receipts, bill of lading, faktur). Memilah Timing Difference (#5111 PT Mega Perkasa) vs Factual Misstatement.',
    nonstatNote: 'Catat nilai buku (xi) dan nilai audit (yi) per stratum.',
    musNote: 'Hitung tainting % untuk setiap item sampel yang memiliki salah saji.',
    variablesNote: 'Catat selisih individual di = xi - yi untuk setiap akun sampel.',
  },
  {
    step: 12,
    phase: 3,
    phaseTitle: 'Fase III: Evaluasi & Keputusan',
    title: 'Menggeneralisasi dari Sampel ke Populasi',
    stationId: 'decision-monument',
    summary:
      'Memproyeksikan hasil temuan sampel menjadi estimasi salah saji atau batas atas kesalahan seluruh populasi.',
    nonstatNote: 'Point Estimate per stratum dijumlahkan ($6.589 pada kasus Hillsburg).',
    musNote: 'Menghitung Basic Precision + Projected Misstatement + Incremental Allowance = UMB.',
    variablesNote: 'Menghitung Point Estimate D̂ dan batas presisi statistik A (D̂ ± A).',
  },
  {
    step: 13,
    phase: 3,
    phaseTitle: 'Fase III: Evaluasi & Keputusan',
    title: 'Menganalisis Penyebab Salah Saji',
    stationId: 'confirmation-hub',
    summary:
      'Mengevaluasi sifat kesalahan (cutoff, kesalahan harga, retur belum dicatat, atau indikasi kecurangan) dan dampaknya pada sistem SPI.',
    nonstatNote: 'Identifikasi apakah salah saji bersifat acak atau sistemik.',
    musNote: 'Evaluasi kualitatif atas setiap tainting di atas dan di bawah interval.',
    variablesNote: 'Periksa distribusi selisih untuk memastikan asumsi statistik terpenuhi.',
  },
  {
    step: 14,
    phase: 3,
    phaseTitle: 'Fase III: Evaluasi & Keputusan',
    title: 'Memutuskan Akseptabilitas Populasi',
    stationId: 'action-annex',
    summary:
      'Membandingkan hasil proyeksi dengan Tolerable Misstatement ($15.000). Jika diterima, saldo wajar; jika ditolak, jalankan Protokol 6 Tindakan Alternatif.',
    nonstatNote: 'Point Estimate $6.589 < TM $15.000 (margin $8.411) → Populasi Diterima.',
    musNote: 'Upper Misstatement Bound ≤ TM → Diterima; > TM → Ditolak.',
    variablesNote: 'Rentang [D̂ - A, D̂ + A] berada dalam [-TM, +TM] → Diterima.',
  },
];

export const ALTERNATIVE_ACTIONS_6: AlternativeActionInfo[] = [
  {
    id: 1,
    title: 'Menunda Tindakan Hingga Area Lain Selesai',
    shortName: 'Tunda & Agregasi',
    description:
      'Mengevaluasi efek kumulatif salah saji bersama temuan pada area audit lain (mis. potensi saling hapus dan materialitas laporan keuangan keseluruhan).',
    actionLabel: 'Catat Agregasi Area Lain',
    isExecutable: true,
  },
  {
    id: 2,
    title: 'Memperluas Sampel Audit',
    shortName: 'Perluas Sampel',
    description:
      'Menambah ukuran sampel pengujian rincian saldo untuk memperoleh bukti lebih meyakinkan serta mempersempit risiko sampling / presisi.',
    actionLabel: 'Tambah +35% Ukuran Sampel',
    isExecutable: true,
  },
  {
    id: 3,
    title: 'Meningkatkan Pengujian Substantif Lain',
    shortName: 'Uji Substantif Ekstra',
    description:
      'Memperluas prosedur analitis substantif, uji pisah batas akhir tahun, dan pemeriksaan penerimaan kas pasca-neraca.',
    actionLabel: 'Aktifkan Uji Substantif',
    isExecutable: true,
  },
  {
    id: 4,
    title: 'Meminta Klien Melakukan Penyesuaian Saldo',
    shortName: 'Penyesuaian Klien',
    description:
      'Mengusulkan jurnal penyesuaian audit kepada manajemen atas salah saji faktual agar saldo buku terkoreksi di bawah Tolerable Misstatement.',
    actionLabel: 'Terapkan Jurnal Koreksi',
    isExecutable: true,
  },
  {
    id: 5,
    title: 'Klien Memeriksa Ulang Seluruh Populasi',
    shortName: 'Audit Ulang Populasi',
    description:
      'Meminta klien meninjau ulang 100% akun dalam stratum bermasalah, mengoreksi seluruh faktur salah, lalu diverifikasi ulang oleh auditor.',
    actionLabel: 'Verifikasi Ulang 100%',
    isExecutable: true,
  },
  {
    id: 6,
    title: 'Modifikasi Opini Laporan Auditor',
    shortName: 'Modifikasi Opini',
    description:
      'Menerbitkan opini Wajar Dengan Pengecualian (Qualified) atau Tidak Menyatakan Pendapat (Disclaimer) jika salah saji material tidak dikoreksi.',
    actionLabel: 'Terbitkan Opini Modifikasi',
    isExecutable: true,
  },
];

export const BUILDER_MODULE_CATALOG: BuilderModuleSpec[] = [
  {
    type: 'confirmation_node',
    name: 'Pos Konfirmasi Eksternal',
    shortLabel: 'Konfirmasi',
    phase: 'Fase II',
    description: 'Stasiun pengiriman konfirmasi positif/negatif ke debitur eksternal.',
    effectSummary: '+15% kecepatan verifikasi & cakupan konfirmasi lapangan',
    accentHex: '#0ea5e9',
  },
  {
    type: 'analytical_array',
    name: 'Menara Prosedur Analitis',
    shortLabel: 'Analitis',
    phase: 'Fase I',
    description: 'Unit analisis rasio piutang dan tren penjualan untuk menekan risiko deteksi.',
    effectSummary: '+4% dukungan bukti analitis (mengoptimalkan ARIA)',
    accentHex: '#10b981',
  },
  {
    type: 'sample_booster',
    name: 'Ekspansi Unit Sampel',
    shortLabel: 'Ekspansi Sampel',
    phase: 'Fase II',
    description: 'Menambahkan modul penarikan sampel tambahan (+4 item efektif per unit).',
    effectSummary: '+4 sampel efektif & mempersempit Allowance/Presisi',
    accentHex: '#f59e0b',
  },
  {
    type: 'cutoff_gate',
    name: 'Gerbang Uji Pisah Batas',
    shortLabel: 'Pisah Batas',
    phase: 'Fase II',
    description: 'Pemindai transaksi akhir Desember–awal Januari (memilah deposit in transit).',
    effectSummary: 'Mendeteksi timing difference & mengurangi noise salah saji',
    accentHex: '#6366f1',
  },
  {
    type: 'adjustment_terminal',
    name: 'Terminal Jurnal Penyesuaian',
    shortLabel: 'Penyesuaian',
    phase: 'Fase III',
    description: 'Terminal usulan koreksi audit langsung ke buku besar klien.',
    effectSummary: 'Mengurangi proyeksi salah saji neto sebesar $1.200 per terminal aktif',
    accentHex: '#14b8a6',
  },
  {
    type: 'strata_pillar',
    name: 'Pilar Stratifikasi Tambahan',
    shortLabel: 'Stratifikasi',
    phase: 'Fase I',
    description: 'Memecah sub-populasi bernilai menengah untuk efisiensi alokasi sampel.',
    effectSummary: 'Mengurangi varians SD pada Variables & Nonstatistik',
    accentHex: '#ec4899',
  },
];

export const INITIAL_PLACED_MODULES: PlacedModule[] = [
  {
    id: 'mod-init-1',
    type: 'analytical_array',
    gridX: -5,
    gridZ: -3,
    rotationStep: 0,
    label: 'Menara Prosedur Analitis #1',
    createdAt: 1,
  },
  {
    id: 'mod-init-2',
    type: 'cutoff_gate',
    gridX: 3,
    gridZ: 4,
    rotationStep: 1,
    label: 'Gerbang Pisah Batas #1',
    createdAt: 2,
  },
];

export const STATION_META: Record<
  StationId,
  {
    title: string;
    subtitle: string;
    phase: string;
    tabTarget: 'builder' | 'risk' | 'methodology' | 'steps' | 'decision';
    worldPos: [number, number, number];
  }
> = {
  'risk-core': {
    title: 'Menara Risiko Audit & ARIA',
    subtitle: 'Fase I · Penilaian IR, CR, AAR, PDR & Tolerable Misstatement',
    phase: 'Fase I',
    tabTarget: 'risk',
    worldPos: [-6, 0, -4],
  },
  'population-vault': {
    title: 'Brankas Populasi Hillsburg ($207.295)',
    subtitle: 'Fase I–II · 3 Stratum Piutang Usaha (40 Akun Pelanggan)',
    phase: 'Fase I–II',
    tabTarget: 'methodology',
    worldPos: [-1.5, 0, -4],
  },
  'methodology-gantry': {
    title: 'Gerbang 3 Jalur Metodologi Sampling',
    subtitle: 'Fase I–II · Nonstatistik · Monetary Unit (MUS) · Variables',
    phase: 'Fase I–II',
    tabTarget: 'methodology',
    worldPos: [3, 0, -4],
  },
  'confirmation-hub': {
    title: 'Pusat Konfirmasi & Kliring Bank',
    subtitle: 'Fase II · Verifikasi Lapangan & Rekonsiliasi Deposit in Transit',
    phase: 'Fase II',
    tabTarget: 'steps',
    worldPos: [3, 0, 1.5],
  },
  'decision-monument': {
    title: 'Monumen Proyeksi & Keputusan TM',
    subtitle: 'Fase III · Proyeksi Salah Saji vs Tolerable Misstatement ($15.000)',
    phase: 'Fase III',
    tabTarget: 'decision',
    worldPos: [-1.5, 0, 2.5],
  },
  'action-annex': {
    title: 'Sayap Protokol 6 Tindakan Alternatif',
    subtitle: 'Fase III · Eskalasi Tindakan Formal Saat Populasi Ditolak',
    phase: 'Fase III',
    tabTarget: 'decision',
    worldPos: [-6, 0, 2.5],
  },
};
