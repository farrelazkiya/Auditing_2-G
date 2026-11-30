export type ZoneId =
  | 'overview'
  | 'rm'
  | 'dept1'
  | 'wip'
  | 'dept2'
  | 'dept3'
  | 'fg';

export type HotspotId = 'hotspot1' | 'hotspot2' | 'hotspot3' | 'hotspot4';

export type DocBeaconId =
  | 'doc_po_lpb'
  | 'doc_mrs_d1'
  | 'doc_move_wipa'
  | 'doc_mrs_d2'
  | 'doc_move_wipb'
  | 'doc_qc_transfer'
  | 'doc_fg_do'
  | 'doc_scrap_report';

export interface OrgRole {
  role: string;
  authority: string;
  segregationNote: string;
  uniformColorName: string;
  uniformHex: string;
}

export interface ZoneSpec {
  id: ZoneId;
  code: string;
  name: string;
  shortName: string;
  category: 'Gudang' | 'Produksi' | 'Semua';
  floorColorLabel: string;
  accentHex: string;
  physicalLayout: string;
  inventoryItems: string[];
  documents: string[];
  auditRisks: string[];
  processSteps: string[];
  cameraTarget: [number, number, number];
  cameraOffset: [number, number, number];
}

export interface DocumentLineItem {
  label: string;
  value: string;
  highlight?: 'ok' | 'warn' | 'err';
}

export interface EvidenceDocument {
  docCode: string;
  docTitle: string;
  date: string;
  issuer: string;
  rows: DocumentLineItem[];
}

export interface AuditChallenge {
  question: string;
  options: {
    id: string;
    label: string;
    isCorrect: boolean;
    feedback: string;
  }[];
  correctAdjustment: string;
  assertion: string;
}

export interface AuditHotspot {
  id: HotspotId;
  number: number;
  title: string;
  locationLabel: string;
  zoneId: ZoneId;
  procedureTitle: string;
  procedureDesc: string;
  riskSummary: string;
  worldPos: [number, number, number];
  cameraTarget: [number, number, number];
  cameraOffset: [number, number, number];
  documents: EvidenceDocument[];
  challenge: AuditChallenge;
}

export interface FloatingDocInfo {
  id: DocBeaconId;
  code: string;
  title: string;
  zoneId: ZoneId;
  transitionLabel: string;
  worldPos: [number, number, number];
  colorHex: string;
  document: EvidenceDocument;
}

export const ACCOUNTING_POLICY = {
  company: 'PT. NDU',
  business: 'Manufaktur Mebel — Sofa Kayu Berlapis Kain (Upholstered Wooden Sofa)',
  inventorySystem: 'Sistem Pencatatan Perpetual (Perpetual Inventory System)',
  valuationMethod: 'FIFO (First-In, First-Out)',
  costingSystem: 'Job Order Costing (Pesanan Kustom) & Process Costing (Lini Standar)',
  auditPeriod: 'Tahun Buku Berakhir 31 Desember 2026',
};

export const ORG_ROLES: OrgRole[] = [
  {
    role: 'Manajer PPIC',
    authority: 'Mengotorisasi jadwal dan perintah produksi (Production Order).',
    segregationNote: 'Fungsi otorisasi terpisah dari penyimpanan fisik gudang dan pencatatan akuntansi biaya.',
    uniformColorName: 'Putih / Navy',
    uniformHex: '#1e3a8a',
  },
  {
    role: 'Kepala Gudang (3 Zona Terpisah)',
    authority: 'Bertanggung jawab atas kustodi fisik persediaan & kartu gudang (Bin Card) dengan akses terbatas.',
    segregationNote: 'Tidak memiliki akses mengubah Buku Besar Pembantu Persediaan (Inventory Subsidiary Ledger).',
    uniformColorName: 'Kuning / Oranye / Hijau',
    uniformHex: '#d97706',
  },
  {
    role: 'Kepala Departemen Produksi (3 Dept.)',
    authority: 'Mengawasi proses konversi bahan baku & penolong serta pencatatan jam kerja langsung (Time Ticket).',
    segregationNote: 'Hanya menerima bahan dari gudang berdasarkan Material Requisition Slip (MRS/BPB) yang sah.',
    uniformColorName: 'Teal (D1) · Biru (D2) · Indigo (D3)',
    uniformHex: '#0d9488',
  },
  {
    role: 'Bagian Akuntansi Biaya (Cost Accounting)',
    authority: 'Mencatat mutasi persediaan pada Inventory Subsidiary Ledger dan menghitung Harga Pokok Produksi (COGM).',
    segregationNote: 'Independen dari penguasaan fisik barang di gudang maupun pelaksanaan produksi di lantai pabrik.',
    uniformColorName: 'Abu-abu Formal',
    uniformHex: '#475569',
  },
];

export const ZONES: Record<ZoneId, ZoneSpec> = {
  overview: {
    id: 'overview',
    code: 'ALL',
    name: 'Seluruh Pabrik PT. NDU',
    shortName: 'Semua Zona',
    category: 'Semua',
    floorColorLabel: 'Proyeksi Isometric 45° Cutaway',
    accentHex: '#38bdf8',
    physicalLayout: 'Tata letak linear dari sisi barat (Gudang Bahan Baku) melalui 3 Departemen Produksi & Gudang WIP di tengah hingga sisi timur (Gudang Barang Jadi & Dispatch Dock).',
    inventoryItems: [
      'Bahan Baku: Kayu Jati, Mahoni, Pinus, Kain Fabrics, Busa, Dakron, Per, Lem, Sekrup, Pernis',
      'WIP Zona A (Rangka Kayu Polos) & WIP Zona B (Sofa Berbalut Kain Belum Finishing)',
      'Barang Jadi: Sofa 1-Seater, 2-Seater, 3-Seater, dan L-Shape (QC Passed)',
    ],
    documents: ['PO & LPB', 'Bin Card & MRS', 'Move Ticket & Job Cost Sheet', 'Transfer Note & Surat Jalan'],
    auditRisks: ['Keusangan kain & penyusutan kayu', 'Kesalahan % penyelesaian WIP & FOH', 'Pisah batas (Cut-off) penjualan akhir tahun'],
    processSteps: [
      'Penerimaan bahan di sisi barat (Loading Dock -> Gudang Bahan Baku)',
      'Konversi linear: Dept. 1 (Cutting & Framing) -> WIP Zona A -> Dept. 2 (Upholstery) -> WIP Zona B -> Dept. 3 (Finishing & Packing)',
      'Penyimpanan & pengiriman di sisi timur (Gudang Barang Jadi -> Dispatch Dock)',
    ],
    cameraTarget: [0, 0.8, 0],
    cameraOffset: [21, 18.5, 21],
  },
  rm: {
    id: 'rm',
    code: 'Z-RM',
    name: 'Gudang Bahan Baku (Raw Material)',
    shortName: 'Gudang Bahan Baku',
    category: 'Gudang',
    floorColorLabel: 'Lantai Beraksen Kuning · Akses Terbatas',
    accentHex: '#eab308',
    physicalLayout: 'Terletak di sisi barat pabrik dekat area bongkar muat (Loading Dock). Dilengkapi rak besi/kayu bertingkat (racking system) dan ruang berkelembapan terjaga untuk gulungan kain.',
    inventoryItems: [
      'Bahan Baku Utama: Papan kayu jati, mahoni, dan pinus',
      'Bahan Penolong: Gulungan kain pelapis (fabrics berbagai tekstur), busa (high-density foam), dakron, per (spring), lem kayu, sekrup, dan pernis',
    ],
    documents: ['Receiving Report (LPB)', 'Bin Card (Kartu Gudang)', 'Material Requisition Slip (BPB / MRS)'],
    auditRisks: [
      'Keusangan kain pelapis (obsolete fabric) akibat kelembapan atau perubahan tren motif',
      'Penyusutan fisik kayu (wood shrinkage) selama penyimpanan',
      'Pengeluaran bahan baku tanpa otorisasi Material Requisition Slip (MRS)',
    ],
    processSteps: [
      'Penerimaan dari truk pemasok di Loading Dock barat disertai inspeksi & penerbitan LPB.',
      'Pencatatan masuk ke Bin Card (FIFO Perpetual) sebelum ditempatkan di rak bertingkat.',
      'Pengeluaran bahan ke Dept. 1, 2, dan 3 hanya dilakukan jika ada BPB/MRS yang disetujui.',
    ],
    cameraTarget: [-14.2, 1.0, 0],
    cameraOffset: [9.5, 9.5, 11.5],
  },
  dept1: {
    id: 'dept1',
    code: 'D-01',
    name: 'Dept. 1: Cutting & Framing',
    shortName: 'Dept. 1 Rangka',
    category: 'Produksi',
    floorColorLabel: 'Lantai Abu-abu Industri · Seragam Teal',
    accentHex: '#0d9488',
    physicalLayout: 'Area produksi pertama di sisi barat-tengah dengan mesin gergaji kayu (table saw), mesin serut/profil, dan meja perakitan rangka sofa.',
    inventoryItems: [
      'Input: Papan kayu olahan, lem khusus, dan paku/sekrup dari Gudang Bahan Baku via MRS',
      'Output: Rangka kayu dasar sofa (100% bahan kayu, 0% bahan penolong)',
    ],
    documents: ['Material Requisition Slip (MRS-D1)', 'Move Ticket (ke WIP Zona A)', 'Time Ticket Jam Kerja Langsung'],
    auditRisks: [
      'Pemborosan potongan kayu melebihi toleransi standar',
      'Perpindahan rangka ke WIP tanpa disertai Move Ticket sehingga tidak tercatat Cost Accounting',
    ],
    processSteps: [
      '1. Pemotongan kayu sesuai spesifikasi ukuran desain (cutting).',
      '2. Penyerutan dan pembentukan profil kayu (molding & planing).',
      '3. Perakitan sambungan kayu menggunakan lem khusus dan sekrup menjadi kerangka dasar sofa (framing).',
      '4. Transfer rangka mentah ke Gudang WIP (Zona A) disertai Move Ticket.',
    ],
    cameraTarget: [-7.5, 1.0, 0],
    cameraOffset: [8.5, 8.5, 10.5],
  },
  wip: {
    id: 'wip',
    code: 'Z-WIP',
    name: 'Gudang Bahan Dalam Proses (WIP)',
    shortName: 'Gudang WIP',
    category: 'Gudang',
    floorColorLabel: 'Lantai Beraksen Oranye · Palet Bernomor Urut',
    accentHex: '#f97316',
    physicalLayout: 'Area penyangga (buffer zone) di zona tengah pabrik dengan palet kayu bernomor urut terbagi menjadi Zona A (Rangka Polos) dan Zona B (Sofa Berbalut Kain).',
    inventoryItems: [
      'WIP Tahap 1 (Zona A): Rangka kayu sofa sudah dipotong, diserut, dan dirakit, namun belum dilapisi',
      'WIP Tahap 2 (Zona B): Sofa sudah terpasang per, busa, dan kain fabrics, namun bagian kayunya belum di-finishing',
    ],
    documents: ['Production Routing Sheet', 'Job Cost Sheet', 'Laporan Kemajuan Produksi', 'Move Ticket'],
    auditRisks: [
      'Kesalahan estimasi persentase penyelesaian (% of completion) pada akhir periode',
      'Kesalahan pembebanan biaya overhead pabrik (FOH) dan alokasi jam kerja langsung (Time Ticket)',
    ],
    processSteps: [
      'Zona A menampung rangka kayu polos dari Dept. 1 (100% kayu, 0% bahan penolong) sebelum masuk Dept. 2.',
      'Zona B menampung sofa berbalut kain dari Dept. 2 sebelum masuk tahap finishing di Dept. 3.',
      'Stock Opname akhir tahun memverifikasi fisik unit di palet bernomor urut terhadap Job Cost Sheet.',
    ],
    cameraTarget: [-1.2, 1.0, 0],
    cameraOffset: [9.0, 9.0, 11.0],
  },
  dept2: {
    id: 'dept2',
    code: 'D-02',
    name: 'Dept. 2: Upholstery (Pelapisan & Jok)',
    shortName: 'Dept. 2 Jok/Kain',
    category: 'Produksi',
    floorColorLabel: 'Lantai Abu-abu Industri · Seragam Biru',
    accentHex: '#2563eb',
    physicalLayout: 'Dilengkapi meja pemotongan pola kain fabrics, meja jahit industri, gulungan busa/dakron, dan stasiun pemasangan pegas serta staple gun industri.',
    inventoryItems: [
      'Input: Rangka kayu dari WIP Zona A + gulungan fabrics, busa, dakron, dan per via MRS terpisah',
      'Output: Sofa setengah jadi berbalut kain (ke WIP Zona B) + catatan sisa potongan kain (scrap)',
    ],
    documents: ['Material Requisition Slip (MRS-D2)', 'Laporan Pemakaian Kain & Scrap', 'Move Ticket (ke WIP Zona B)'],
    auditRisks: [
      'Tingkat pemborosan/sisa potongan kain (spoilage/scrap) yang tidak wajar',
      'Potensi pencurian atau penggelapan gulungan kain fabrics bernilai tinggi',
    ],
    processSteps: [
      '1. Pemasangan sistem pegas (springing) pada dudukan rangka kayu.',
      '2. Pemotongan dan penempelan busa serta dakron membentuk kontur sofa.',
      '3. Pemotongan pola kain fabrics, penjahitan sarung pelapis, dan pemasangan dengan staple gun industri.',
      '4. Pengumpulan sisa potongan kain (scrap) untuk dicatat sebagai pengurang overhead/limbah & transfer ke WIP Zona B.',
    ],
    cameraTarget: [3.2, 1.0, -3.2],
    cameraOffset: [8.5, 8.5, 10.5],
  },
  dept3: {
    id: 'dept3',
    code: 'D-03',
    name: 'Dept. 3: Finishing & Packing',
    shortName: 'Dept. 3 Finishing',
    category: 'Produksi',
    floorColorLabel: 'Lantai Abu-abu Industri · Seragam Indigo',
    accentHex: '#7c3aed',
    physicalLayout: 'Memiliki bilik semprot pernis (spray booth) dengan pelindung kain, stasiun QC, meja pengemasan (bubble wrap & pelindung sudut), serta area karantina barang cacat.',
    inventoryItems: [
      'Input: Sofa berlapis kain dari WIP Zona B + amplas, pernis/cat kayu, plastik wrapping, kardus via MRS',
      'Output: Sofa QC Passed siap jual ke Gudang Barang Jadi; produk cacat dipisahkan ke area karantina',
    ],
    documents: ['Finished Goods Transfer Note', 'Laporan Inspeksi QC', 'Catatan Karantina Rework / Barang Afkir'],
    auditRisks: [
      'Barang cacat (defective goods) tercampur dengan barang jadi QC Passed sehingga nilai persediaan overstated',
      'Kesalahan kapitalisasi biaya pengerjaan ulang (rework cost) ke nilai persediaan',
    ],
    processSteps: [
      '1. Pengamplasan dan pengecatan/pernis pada bagian kayu terekspos dengan pelindung khusus kain.',
      '2. Pemasangan aksesoris akhir (kancing dekoratif, kaki karet, label merek).',
      '3. Inspeksi kualitas (QC) menyeluruh terhadap rangka, jahitan fabrics, dan warna kayu.',
      '4. Pengemasan dengan bubble wrap, plastik tebal, pelindung sudut -> transfer via Finished Goods Transfer Note.',
    ],
    cameraTarget: [8.2, 1.0, 0],
    cameraOffset: [8.8, 8.8, 10.8],
  },
  fg: {
    id: 'fg',
    code: 'Z-FG',
    name: 'Gudang Barang Jadi (Finished Goods)',
    shortName: 'Gudang Barang Jadi',
    category: 'Gudang',
    floorColorLabel: 'Lantai Beraksen Hijau · Dekat Dispatch Dock',
    accentHex: '#16a34a',
    physicalLayout: 'Terletak di sisi timur pabrik dekat pintu pengiriman keluar (Dispatch Dock). Dilengkapi palet besar dan sofa terbungkus plastik pelindung debu bening.',
    inventoryItems: [
      'Unit sofa siap jual: Tipe 1-Seater, 2-Seater, 3-Seater, dan L-Shape (seluruhnya berstatus QC Passed)',
    ],
    documents: ['Finished Goods Transfer Note', 'Delivery Order (Surat Jalan)', 'Bill of Lading (BL)'],
    auditRisks: [
      'Pelanggaran pisah batas (Sales Cut-off) penjualan akhir tahun / pengakuan pendapatan fiktif (window dressing)',
      'Barang konsinyasi atau retur penjualan tercampur dalam saldo fisik persediaan milik sendiri',
    ],
    processSteps: [
      'Penerimaan unit sofa lulus QC dari Dept. 3 dicatat pada Kartu Gudang Barang Jadi.',
      'Penyimpanan di atas palet besar sesuai tipe sofa (1/2/3-Seater & L-Shape) dengan plastik pelindung debu.',
      'Pengiriman ke pelanggan melalui Dispatch Dock timur disertai Delivery Order (Surat Jalan) & Bill of Lading.',
    ],
    cameraTarget: [14.2, 1.0, 0],
    cameraOffset: [9.5, 9.5, 11.5],
  },
};

export const AUDIT_HOTSPOTS: AuditHotspot[] = [
  {
    id: 'hotspot1',
    number: 1,
    title: 'Titik Audit 1: Pintu Penerimaan Gudang Bahan Baku',
    locationLabel: 'Loading Dock Barat → Gudang Bahan Baku',
    zoneId: 'rm',
    procedureTitle: 'Vouching PO, Faktur Pemasok, LPB & Kartu Stok (Bin Card)',
    procedureDesc:
      'Auditor melakukan vouching antara Purchase Order (PO), Faktur Pemasok, dan Receiving Report (LPB) untuk memastikan kayu dan gulungan kain fabrics yang baru tiba langsung dicatat secara tepat ke Bin Card.',
    riskSummary: 'Risiko pengeluaran bahan tanpa otorisasi, penerimaan fiktif, atau keterlambatan pencatatan kartu stok FIFO.',
    worldPos: [-16.6, 2.3, 2.2],
    cameraTarget: [-14.8, 1.1, 0.8],
    cameraOffset: [7.8, 7.6, 8.8],
    documents: [
      {
        docCode: 'PO-2026-882',
        docTitle: 'Purchase Order — PT Rimba Jati & Tekstil',
        date: '27 Des 2026',
        issuer: 'Bagian Pembelian (Disetujui PPIC)',
        rows: [
          { label: 'Papan Kayu Jati Grade A (200x20x4 cm)', value: '120 batang @ Rp 450.000' },
          { label: 'Gulungan Kain Fabrics Linen Abu (50m/roll)', value: '20 roll @ Rp 2.200.000' },
          { label: 'Total Nilai PO', value: 'Rp 98.000.000' },
        ],
      },
      {
        docCode: 'LPB-2026-104',
        docTitle: 'Receiving Report / Laporan Penerimaan Barang',
        date: '29 Des 2026',
        issuer: 'Kepala Gudang Bahan Baku (Sdr. Teguh)',
        rows: [
          { label: 'Kayu Jati Grade A Diterima Fisik', value: '120 batang (Sesuai PO)', highlight: 'ok' },
          { label: 'Kain Fabrics Linen Abu Diterima Fisik', value: '18 roll (2 roll rusak basah & ditolak)', highlight: 'warn' },
          { label: 'Faktur Pemasok No. FP-9918', value: 'Menagih penuh 20 roll (Rp 98.000.000)', highlight: 'err' },
        ],
      },
      {
        docCode: 'BIN-RM-019',
        docTitle: 'Kartu Gudang (Bin Card) — Kain Fabrics Linen',
        date: '29 Des 2026',
        issuer: 'Gudang Bahan Baku (FIFO Perpetual)',
        rows: [
          { label: 'Saldo Awal (Batch 14 Des)', value: '10 roll @ Rp 2.150.000' },
          { label: 'Pencatatan Masuk 29 Des', value: 'BELUM DICATAT di Bin Card (Tertunda di meja terima)', highlight: 'err' },
          { label: 'Subsidiary Ledger (Akuntansi)', value: 'Sudah mencatat +20 roll senilai Rp 44.000.000', highlight: 'err' },
        ],
      },
    ],
    challenge: {
      question:
        'Berdasarkan hasil vouching PO-2026-882, LPB-2026-104, Faktur FP-9918, dan Bin Card BIN-RM-019, simpulan audit manakah yang paling tepat?',
      assertion: 'Existence, Completeness & Valuation (Pembelian Bahan Baku)',
      correctAdjustment:
        'Koreksi utang usaha & persediaan bahan baku sebesar 2 roll (Rp 4.400.000) sesuai fisik LPB-2026-104 (18 roll) dan wajibkan input langsung Bin Card saat barang masuk.',
      options: [
        {
          id: 'opt1_a',
          label: 'Terima pencatatan 20 roll karena sesuai PO dan Faktur Pemasok.',
          isCorrect: false,
          feedback:
            'Tidak tepat. Bukti penerimaan fisik (LPB-2026-104) menunjukkan 2 roll kain rusak dan ditolak; mencatat 20 roll menyebabkan persediaan dan utang usaha overstated Rp 4.400.000.',
        },
        {
          id: 'opt1_b',
          label: 'Temuan selisih kuantitas (2 roll ditolak = Rp 4,4 jt) & kelalaian update Bin Card.',
          isCorrect: true,
          feedback:
            'Tepat! Vouching membuktikan faktur pemasok menagih 20 roll padahal LPB hanya menerima 18 roll sah, serta Bin Card terlambat diperbarui sehingga berisiko memutus jejak FIFO.',
        },
        {
          id: 'opt1_c',
          label: 'Hapus seluruh pembelian kayu jati 120 batang karena tidak masuk gudang.',
          isCorrect: false,
          feedback:
            'Kurang tepat. Kayu jati 120 batang terbukti diterima lengkap dan sesuai pada LPB-2026-104.',
        },
      ],
    },
  },
  {
    id: 'hotspot2',
    number: 2,
    title: 'Titik Audit 2: Area Pemotongan Kain (Upholstery Dept.)',
    locationLabel: 'Dept. 2 Pelapisan & Jok (Zona Kain & Busa)',
    zoneId: 'dept2',
    procedureTitle: 'Prosedur Analitis Pemakaian Fabrics & Pengujian Scrap/Spoilage',
    procedureDesc:
      'Auditor melakukan analytical procedure atas pemakaian bahan penolong kain pelapis (fabrics) per unit sofa, mengevaluasi kewajaran tingkat pemborosan/sisa potongan (scrap), serta mencegah risiko pencurian gulungan kain.',
    riskSummary: 'Pemborosan kain abnormal tidak diselidiki atau potensi penyalahgunaan/pencurian gulungan fabrics.',
    worldPos: [3.2, 2.3, -4.6],
    cameraTarget: [3.2, 1.1, -3.2],
    cameraOffset: [7.2, 7.6, 8.2],
    documents: [
      {
        docCode: 'ANL-FAB-26',
        docTitle: 'Ikhtisar Analitis Pemakaian Kain Fabrics (Des 2026)',
        date: '30 Des 2026',
        issuer: 'Cost Accounting & Dept. 2 Upholstery',
        rows: [
          { label: 'Produksi Sofa Dept. 2 Bulan Des', value: '100 unit (Standar 8,0 meter/unit = 800 m)' },
          { label: 'Toleransi Scrap Normal (5%)', value: '40 meter (Total kebutuhan wajar: 840 m)' },
          { label: 'Pengeluaran Kain Aktual via MRS-D2', value: '1.020 meter (Terdapat selisih +180 meter)', highlight: 'err' },
        ],
      },
      {
        docCode: 'SCR-D2-12',
        docTitle: 'Catatan Limbah & Sisa Potongan Kain (Scrap Log)',
        date: '30 Des 2026',
        issuer: 'Mandor Dept. 2',
        rows: [
          { label: 'Kain Perca/Scrap Terkumpul Fisik', value: '42 meter (Wajar ~5,25%)', highlight: 'ok' },
          { label: 'Selisih Tak Terjelaskan (Unaccounted)', value: '138 meter (~3 gulungan utuh senilai Rp 6.072.000)', highlight: 'err' },
          { label: 'Pengendalian Ruang Kain Dept. 2', value: 'Sisa gulungan dibiarkan terbuka tanpa retur ke Gudang RM', highlight: 'warn' },
        ],
      },
    ],
    challenge: {
      question:
        'Standar kebutuhan + toleransi scrap normal adalah 840 m, scrap fisik hanya 42 m, namun MRS-D2 mengeluarkan 1.020 m (selisih 138 m tak ada fisiknya). Apa kesimpulan audit yang tepat?',
      assertion: 'Accuracy, Valuation & Physical Safeguarding of Materials',
      correctAdjustment:
        'Investigasi kehilangan 3 roll kain (~138 m / Rp 6.072.000), wajibkan pengembalian sisa gulungan harian ke Gudang Bahan Baku dengan Material Returned Slip, dan catat abnormal loss terpisah dari HPP normal.',
      options: [
        {
          id: 'opt2_a',
          label: 'Wajar, seluruh 1.020 meter dianggap biaya bahan langsung sofa.',
          isCorrect: false,
          feedback:
            'Salah. Beban abnormal loss atau kehilangan kain tidak boleh dikapitalisasi ke harga pokok persediaan sofa maupun diabaikan.',
        },
        {
          id: 'opt2_b',
          label: 'Indikasi kehilangan/pencurian 138 m kain (~3 roll) karena scrap fisik hanya 42 m.',
          isCorrect: true,
          feedback:
            'Benar! Prosedur analitis menunjukkan selisih tak terjelaskan 138 m yang tidak muncul di log scrap fisik. Auditor harus menguji pengendalian retur bahan sisa ke Gudang RM.',
        },
        {
          id: 'opt2_c',
          label: 'Revisi standar pemakaian kain menjadi 10,2 meter per unit sofa.',
          isCorrect: false,
          feedback:
            'Tidak tepat. Mengubah standar tanpa justifikasi teknis justru menyembunyikan pemborosan abnormal atau kecurian bahan.',
        },
      ],
    },
  },
  {
    id: 'hotspot3',
    number: 3,
    title: 'Titik Audit 3: Zona Gudang WIP saat Stock Opname',
    locationLabel: 'Gudang WIP Tengah (Zona A & Zona B)',
    zoneId: 'wip',
    procedureTitle: 'Observasi Stock Opname WIP, Uji Job Cost Sheet & Time Ticket',
    procedureDesc:
      'Auditor mengamati penghitungan fisik akhir tahun di palet bernomor urut Zona A (rangka kayu) dan Zona B (sofa berlapis kain), lalu mencocokkannya ke Job Cost Sheet serta menguji alokasi jam kerja langsung (Time Ticket) dan FOH.',
    riskSummary: 'Salah saji tingkat penyelesaian (% of completion) WIP dan pembebanan FOH / jam kerja langsung yang tidak akurat.',
    worldPos: [-1.2, 2.3, 2.3],
    cameraTarget: [-1.2, 1.1, 0.2],
    cameraOffset: [7.6, 7.6, 8.6],
    documents: [
      {
        docCode: 'JCS-SOFA-308',
        docTitle: 'Job Cost Sheet — Pesanan Kustom L-Shape (Batch 308)',
        date: '31 Des 2026',
        issuer: 'Bagian Akuntansi Biaya',
        rows: [
          { label: 'Lokasi Tercatat di Laporan Kemajuan', value: 'WIP Zona B (Klaim 85% konversi selesai)' },
          { label: 'Beban Bahan Baku & Penolong Tercatat', value: 'Rp 42.000.000 (Kayu + Fabrics penuh)' },
          { label: 'Alokasi TKL (Time Ticket) & FOH', value: 'Rp 18.500.000 (Berdasarkan 85% tahap finishing)', highlight: 'warn' },
        ],
      },
      {
        docCode: 'OPN-WIP-31',
        docTitle: 'Berita Acara Stock Opname Fisik Gudang WIP',
        date: '31 Des 2026',
        issuer: 'Tim Audit & Kepala Gudang WIP',
        rows: [
          { label: 'Palet #A-04 (Zona A — Rangka Polos)', value: '12 unit rangka kayu tanpa per/busa/kain (Batch 308)', highlight: 'err' },
          { label: 'Palet #B-02 (Zona B — Berbalut Kain)', value: '0 unit untuk Batch 308 (Masih menunggu Dept. 2)', highlight: 'err' },
          { label: 'Time Ticket TT-1231', value: 'Jam kerja Dept. 2 terinput ke JOB-SOFA-308 meski fisik masih rangka polos', highlight: 'err' },
        ],
      },
    ],
    challenge: {
      question:
        'Saat Stock Opname, fisik Batch JOB-SOFA-308 berada di Palet #A-04 (Zona A berupa rangka kayu polos), namun Job Cost Sheet mencatatnya di Zona B dengan pembebanan kain + TKL 85%. Apa temuan auditnya?',
      assertion: 'Valuation & Allocation (% Penyelesaian WIP & FOH)',
      correctAdjustment:
        'Koreksi klasifikasi fisik ke WIP Zona A (100% kayu, 0% bahan penolong upholstery) dan keluarkan pembebanan kain, TKL Dept. 2, serta FOH berlebih dari saldo akhir WIP.',
      options: [
        {
          id: 'opt3_a',
          label: 'Saldo WIP Batch 308 overstated; % penyelesaian dan beban TKL/FOH tidak sesuai fisik.',
          isCorrect: true,
          feedback:
            'Tepat! Observasi fisik membuktikan unit masih berupa rangka kayu polos di Zona A (0% bahan penolong & belum masuk Dept. 2), sehingga nilai WIP harus diturunkan.',
        },
        {
          id: 'opt3_b',
          label: 'Pindahkan fisik rangka polos ke Zona B agar cocok dengan Job Cost Sheet.',
          isCorrect: false,
          feedback:
            'Salah besar! Prinsip audit adalah menyesuaikan catatan akuntansi terhadap realitas fisik dan tahap konversi sebenarnya, bukan memanipulasi posisi barang.',
        },
        {
          id: 'opt3_c',
          label: 'Akui seluruh Batch 308 sebagai Barang Jadi (Finished Goods).',
          isCorrect: false,
          feedback:
            'Keliru. Rangka kayu belum melalui Dept. 2 (Upholstery) maupun Dept. 3 (Finishing & QC).',
        },
      ],
    },
  },
  {
    id: 'hotspot4',
    number: 4,
    title: 'Titik Audit 4: Pintu Keluar Gudang Barang Jadi',
    locationLabel: 'Gudang Barang Jadi → Dispatch Dock Timur',
    zoneId: 'fg',
    procedureTitle: 'Pengujian Pisah Batas Penjualan (Sales Cut-off Test)',
    procedureDesc:
      'Auditor mencocokkan tanggal pengiriman fisik pada Delivery Order (Surat Jalan) terakhir sebelum dan sesudah tanggal neraca 31 Desember 2026 dengan Jurnal Penjualan serta pengurangan Kartu Gudang Barang Jadi.',
    riskSummary: 'Pengakuan pendapatan prematur/fiktif akhir tahun (window dressing) atau barang konsinyasi/retur tercampur.',
    worldPos: [16.5, 2.3, 2.2],
    cameraTarget: [14.6, 1.1, 0.8],
    cameraOffset: [7.8, 7.6, 8.8],
    documents: [
      {
        docCode: 'SJ-2026-1299',
        docTitle: 'Delivery Order (Surat Jalan) Terakhir 2026',
        date: '31 Des 2026 · 16:40 WIB',
        issuer: 'Kepala Gudang Barang Jadi & Ekspedisi',
        rows: [
          { label: 'Barang Dikirim: 10 Set Sofa 3-Seater', value: 'Terkirim 31 Des 2026 (Valid Cut-off)', highlight: 'ok' },
          { label: 'Palet #FG-09 (20 Unit Sofa L-Shape)', value: 'MASIH DI GUDANG (Baru dijadwalkan kirim 2 Jan 2027, SJ-2027-0001)', highlight: 'err' },
        ],
      },
      {
        docCode: 'JRN-SLS-1231',
        docTitle: 'Jurnal Penjualan & Pengakuan Pendapatan',
        date: '31 Des 2026',
        issuer: 'Bagian Penjualan / Akuntansi',
        rows: [
          { label: 'INV-1299 (atas SJ-2026-1299)', value: 'Rp 115.000.000 (Tercatat 31 Des 2026)', highlight: 'ok' },
          { label: 'INV-1300 (untuk 20 Unit Palet #FG-09)', value: 'Rp 240.000.000 SUDAH DICATAT sebagai Penjualan 31 Des 2026!', highlight: 'err' },
          { label: 'Area Pojok Timur Gudang FG', value: '5 unit sofa retur pelanggan tersimpan bersama stok siap jual tanpa label', highlight: 'warn' },
        ],
      },
    ],
    challenge: {
      question:
        'Berdasarkan Sales Cut-off Test di Dispatch Dock timur, 20 unit sofa pada Palet #FG-09 baru dikirim 2 Jan 2027 (SJ-2027-0001), tetapi sudah dibukukan sebagai penjualan 31 Des 2026 (INV-1300 Rp 240 jt). Apa tindakan audit?',
      assertion: 'Cut-off & Occurrence (Penjualan & Persediaan Barang Jadi)',
      correctAdjustment:
        'Usulkan AJE pembalikan penjualan INV-1300 Rp 240.000.000 (Dr. Penjualan / Cr. Piutang) agar tidak terjadi window dressing, kembalikan HPP 20 unit ke Persediaan Barang Jadi, dan pisahkan 5 unit barang retur.',
      options: [
        {
          id: 'opt4_a',
          label: 'Lakukan koreksi cut-off: batalkan penjualan INV-1300 Rp 240 jt di tahun 2026.',
          isCorrect: true,
          feedback:
            'Tepat! Penyerahan risiko dan kendali (pengiriman fisik) baru terjadi 2 Januari 2027. Mengakuinya di 31 Des 2026 adalah pelanggaran cut-off (window dressing).',
        },
        {
          id: 'opt4_b',
          label: 'Biarkan tercatat di 2026 karena faktur INV-1300 sudah dicetak sebelum tengah malam.',
          isCorrect: false,
          feedback:
            'Salah. Pengakuan pendapatan didasarkan pada pemenuhan kewajiban pelaksanaan (penyerahan barang sesuai syarat pengiriman), bukan sekadar tanggal cetak faktur.',
        },
        {
          id: 'opt4_c',
          label: 'Hapus fisik 20 unit sofa dari gudang agar cocok dengan jurnal penjualan.',
          isCorrect: false,
          feedback:
            'Tidak benar. Fisik masih berada di Gudang Barang Jadi per 31 Des 2026 sehingga wajib masuk saldo persediaan akhir 2026.',
        },
      ],
    },
  },
];

export const FLOATING_DOCS: FloatingDocInfo[] = [
  {
    id: 'doc_po_lpb',
    code: 'LPB / BIN',
    title: 'Receiving Report & Bin Card Bahan Baku',
    zoneId: 'rm',
    transitionLabel: 'Loading Dock Barat → Gudang Bahan Baku',
    worldPos: [-15.8, 3.0, -2.5],
    colorHex: '#eab308',
    document: {
      docCode: 'DOC-RM-01',
      docTitle: 'Dokumen Kontrol Gudang Bahan Baku (FIFO)',
      date: 'Desember 2026',
      issuer: 'Kepala Gudang Bahan Baku',
      rows: [
        { label: 'Receiving Report (LPB)', value: 'Verifikasi kuantitas & kualitas kayu jati/mahoni/pinus + fabrics' },
        { label: 'Bin Card (Kartu Gudang)', value: 'Mencatat mutasi fisik FIFO secara real-time di rak terkunci' },
        { label: 'Material Requisition Slip (BPB)', value: 'Syarat mutlak pengeluaran bahan ke Departemen Produksi' },
      ],
    },
  },
  {
    id: 'doc_mrs_d1',
    code: 'MRS-D1',
    title: 'Material Requisition Slip (Kayu & Sekrup)',
    zoneId: 'dept1',
    transitionLabel: 'Gudang Bahan Baku → Dept. 1 Cutting & Framing',
    worldPos: [-10.8, 2.8, 0.2],
    colorHex: '#0d9488',
    document: {
      docCode: 'MRS-2026-411',
      docTitle: 'Bon Permintaan Bahan (Dept. 1 Rangka)',
      date: '28 Des 2026',
      issuer: 'Mandor Dept. 1 (Otorisasi PPIC)',
      rows: [
        { label: 'Papan Kayu Mahoni & Jati', value: '45 batang (Batch FIFO 10 Des 2026)' },
        { label: 'Sekrup Industri & Lem Kayu', value: '12 kotak & 8 kaleng' },
        { label: 'Kontrol', value: 'Diverifikasi Kepala Gudang RM sebelum keluar pintu pengaman', highlight: 'ok' },
      ],
    },
  },
  {
    id: 'doc_move_wipa',
    code: 'MOVE-A',
    title: 'Move Ticket → Gudang WIP Zona A',
    zoneId: 'wip',
    transitionLabel: 'Dept. 1 → Gudang WIP (Zona A: Rangka Polos)',
    worldPos: [-4.4, 2.8, 0.2],
    colorHex: '#f97316',
    document: {
      docCode: 'MT-2026-701',
      docTitle: 'Move Ticket Rangka Kayu Mentah',
      date: '29 Des 2026',
      issuer: 'Dept. 1 → Gudang WIP Zona A',
      rows: [
        { label: 'Unit Ditransfer', value: '15 Rangka Sofa 3-Seater (Palet #A-02)' },
        { label: 'Tingkat Penyelesaian Bahan Kayu', value: '100% Kayu Utama Selesai', highlight: 'ok' },
        { label: 'Tingkat Penyelesaian Bahan Penolong', value: '0% (Belum dilapisi pegas, busa & kain)' },
      ],
    },
  },
  {
    id: 'doc_mrs_d2',
    code: 'MRS-D2',
    title: 'MRS Terpisah (Fabrics, Busa, Dakron & Per)',
    zoneId: 'dept2',
    transitionLabel: 'Gudang Bahan Baku → Dept. 2 Upholstery',
    worldPos: [0.6, 2.8, -3.6],
    colorHex: '#2563eb',
    document: {
      docCode: 'MRS-2026-418',
      docTitle: 'Bon Permintaan Bahan Penolong Jok & Kain',
      date: '29 Des 2026',
      issuer: 'Mandor Dept. 2 Upholstery',
      rows: [
        { label: 'Gulungan Kain Fabrics Velvet Navy', value: '4 roll (200 meter)' },
        { label: 'Busa High-Density & Dakron', value: '30 lembar busa + 25 kg dakron' },
        { label: 'Sistem Pegas (Spring)', value: '180 unit pegas dudukan sofa' },
      ],
    },
  },
  {
    id: 'doc_scrap_report',
    code: 'SCRAP-D2',
    title: 'Laporan Sisa Potongan Kain (Scrap)',
    zoneId: 'dept2',
    transitionLabel: 'Area Pemotongan Kain → Cost Accounting',
    worldPos: [5.4, 2.8, -3.6],
    colorHex: '#ef4444',
    document: {
      docCode: 'SCR-2026-09',
      docTitle: 'Catatan Limbah & Sisa Kain (Upholstery)',
      date: '30 Des 2026',
      issuer: 'Dept. 2 → Bagian Akuntansi Biaya',
      rows: [
        { label: 'Perlakuan Akuntansi', value: 'Pengurang Biaya Overhead Pabrik (FOH) atau Limbah Normal' },
        { label: 'Kewajaran Teknis', value: 'Batas toleransi potongan pola sofa maksimal 5%' },
        { label: 'Titik Perhatian Audit', value: 'Cocokkan selisih MRS-D2 vs kain terpasang + scrap fisik', highlight: 'warn' },
      ],
    },
  },
  {
    id: 'doc_move_wipb',
    code: 'MOVE-B',
    title: 'Move Ticket → Gudang WIP Zona B',
    zoneId: 'wip',
    transitionLabel: 'Dept. 2 → Gudang WIP (Zona B: Berbalut Kain)',
    worldPos: [2.2, 2.8, 2.4],
    colorHex: '#f97316',
    document: {
      docCode: 'MT-2026-718',
      docTitle: 'Move Ticket Sofa Setengah Jadi (Berbalut Kain)',
      date: '30 Des 2026',
      issuer: 'Dept. 2 → Gudang WIP Zona B',
      rows: [
        { label: 'Unit Ditransfer', value: '15 Sofa Berbalut Kain (Palet #B-05)' },
        { label: 'Status Konversi', value: 'Per, busa, & kain fabrics terpasang; kayu belum di-finishing' },
        { label: 'Dokumen Pendukung', value: 'Production Routing Sheet & Job Cost Sheet', highlight: 'ok' },
      ],
    },
  },
  {
    id: 'doc_qc_transfer',
    code: 'FG-NOTE',
    title: 'Finished Goods Transfer Note & QC',
    zoneId: 'dept3',
    transitionLabel: 'Dept. 3 Finishing & Packing → Gudang Barang Jadi',
    worldPos: [10.8, 2.8, 0.2],
    colorHex: '#7c3aed',
    document: {
      docCode: 'FGTN-2026-502',
      docTitle: 'Nota Transfer Barang Jadi (QC Passed)',
      date: '31 Des 2026',
      issuer: 'Kepala Dept. 3 & Tim QC',
      rows: [
        { label: 'Hasil Inspeksi Kualitas', value: '14 unit lulus QC (Rangka, jahitan fabrics & warna pernis OK)', highlight: 'ok' },
        { label: 'Barang Cacat (Defective)', value: '1 unit dialihkan ke Area Karantina untuk Rework', highlight: 'warn' },
        { label: 'Pengemasan', value: 'Bubble wrap + plastik tebal + pelindung sudut kardus' },
      ],
    },
  },
  {
    id: 'doc_fg_do',
    code: 'SURAT JALAN',
    title: 'Delivery Order (Surat Jalan) & Bill of Lading',
    zoneId: 'fg',
    transitionLabel: 'Gudang Barang Jadi → Dispatch Dock Timur',
    worldPos: [15.8, 3.0, -2.5],
    colorHex: '#16a34a',
    document: {
      docCode: 'SJ-2026-1299 / BL',
      docTitle: 'Dokumen Pengiriman Akhir Tahun',
      date: '31 Des 2026',
      issuer: 'Gudang Barang Jadi',
      rows: [
        { label: 'Stok Terkemas di Palet', value: 'Sofa 1-Seater, 2-Seater, 3-Seater, dan L-Shape (Plastik Bening)' },
        { label: 'Uji Pisah Batas (Cut-off)', value: 'Pastikan tanggal Surat Jalan sesuai periode pengakuan penjualan', highlight: 'ok' },
      ],
    },
  },
];
