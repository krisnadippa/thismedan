-- Schema PostgreSQL untuk KOSTMEDAN (Neon)

CREATE TABLE IF NOT EXISTS properties (
  id TEXT PRIMARY KEY,
  nama TEXT NOT NULL,
  alamat TEXT NOT NULL,
  nama_admin TEXT NOT NULL,
  nomor_admin TEXT NOT NULL,
  gambar TEXT DEFAULT '',
  maps_url TEXT DEFAULT '',
  created_at DATE NOT NULL DEFAULT CURRENT_DATE
);

CREATE TABLE IF NOT EXISTS rooms (
  id TEXT PRIMARY KEY,
  property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  nomor_kamar TEXT NOT NULL,
  harga_bulanan INTEGER NOT NULL,
  harga_tahunan INTEGER NOT NULL,
  fasilitas TEXT[] NOT NULL DEFAULT '{}',
  gambar TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS tenants (
  id TEXT PRIMARY KEY,
  property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  nama TEXT NOT NULL,
  no_hp TEXT NOT NULL,
  tipe_sewa TEXT NOT NULL CHECK (tipe_sewa IN ('bulanan', 'tahunan')),
  tanggal_masuk DATE NOT NULL,
  jatuh_tempo_berikutnya DATE NOT NULL,
  catatan TEXT DEFAULT '',
  foto_ktp TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS tenant_reports (
  id TEXT PRIMARY KEY,
  property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  nama_penghuni TEXT NOT NULL,
  kategori TEXT NOT NULL,
  judul TEXT NOT NULL,
  deskripsi TEXT DEFAULT '',
  tanggal DATE NOT NULL DEFAULT CURRENT_DATE,
  status TEXT NOT NULL CHECK (status IN ('Baru', 'Diproses', 'Selesai')) DEFAULT 'Baru',
  gambar TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS finance_transactions (
  id TEXT PRIMARY KEY,
  property_id TEXT NOT NULL,
  tanggal DATE NOT NULL DEFAULT CURRENT_DATE,
  tipe TEXT NOT NULL CHECK (tipe IN ('pemasukan', 'pengeluaran')),
  kategori TEXT NOT NULL,
  deskripsi TEXT NOT NULL,
  jumlah INTEGER NOT NULL,
  bukti_bayar TEXT
);

CREATE TABLE IF NOT EXISTS app_settings (
  id TEXT PRIMARY KEY,
  due_day INTEGER NOT NULL DEFAULT 1,
  reminder_days INTEGER[] NOT NULL DEFAULT '{1,5,10}'
);
