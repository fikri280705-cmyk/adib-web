const STORAGE_KEY = "adib_rent_transaksi";
const DENDA_KEY = "adib_rent_denda_per_hari";
const DEFAULT_DENDA_PER_HARI = 50000;
const DAY_MS = 24 * 60 * 60 * 1000;

function loadTransaksi() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveTransaksi(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

function getDendaPerHari() {
  const raw = localStorage.getItem(DENDA_KEY);
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0) return DEFAULT_DENDA_PER_HARI;
  return value;
}

function setDendaPerHari(value) {
  const amount = Math.max(0, Number(value) || 0);
  localStorage.setItem(DENDA_KEY, String(amount));
  return amount;
}

function formatRupiah(n) {
  return "Rp" + Number(n).toLocaleString("id-ID");
}

function formatDateTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function formatCountdown(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const jam = `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  if (days > 0) {
    return `${days} hari ${jam}`;
  }
  return jam;
}

function hitungTransaksi(input) {
  let lamaSewa = Number(input.lamaSewa);
  if (!Number.isFinite(lamaSewa) || lamaSewa <= 0) lamaSewa = 1;

  const sumber = input.sumber || "admin";
  // Sewa dari user harus menunggu ACC admin dulu
  const statusAcc = input.statusAcc || (sumber === "user" ? "menunggu" : "disetujui");
  const waktuPengajuan = input.waktuPengajuan || new Date().toISOString();
  // Timer baru jalan setelah disetujui
  const waktuPemesanan =
    statusAcc === "disetujui"
      ? input.waktuPemesanan || new Date().toISOString()
      : "";

  const biayaSewa = lamaSewa * Number(input.tarif);
  const draft = {
    waktuPemesanan,
    waktuPengajuan,
    lamaSewa,
    biayaSewa,
    statusAcc,
    sudahKembali: false,
  };
  const live = evaluasiRealtime(draft);

  const kode = String(input.kode || "").trim().toUpperCase().slice(0, 11);
  // Posisi 4–6 (index 3..5): kode cabang | Posisi 8–10 (index 7..9): nomor urut
  const kodePadded = kode.padEnd(11, " ");
  const kodeCabang = kodePadded.substring(3, 6).trim();
  const nomorUrut = kodePadded.substring(7, 10).trim();

  const mulaiMs = waktuPemesanan ? new Date(waktuPemesanan).getTime() : Date.now();
  const masaBerakhir = waktuPemesanan
    ? new Date(mulaiMs + lamaSewa * DAY_MS).toISOString()
    : "";

  return {
    id: crypto.randomUUID(),
    kode,
    kodeKendaraan: kode,
    kodeCabang,
    nomorUrut,
    nama: input.nama,
    nomor: input.nomor,
    kendaraan: input.kendaraan,
    tarif: Number(input.tarif),
    waktuPengajuan,
    waktuPemesanan,
    masaBerakhir,
    lamaSewa,
    biayaSewa,
    denda: live.denda,
    totalTagihan: live.totalTagihan,
    statusPengembalian: live.statusPengembalian,
    statusDenda: live.statusDenda,
    berlangsung: live.berlangsung,
    sudahKembali: false,
    statusAcc,
    sumber,
    dibuatOleh: input.dibuatOleh || "",
  };
}

function evaluasiRealtime(item, now = Date.now()) {
  const statusAcc = item.statusAcc || "disetujui";
  const biayaSewa = Number(item.biayaSewa) || 0;

  if (statusAcc === "menunggu") {
    return {
      berlangsung: false,
      terlambat: false,
      selesai: false,
      menunggu: true,
      ditolak: false,
      sudahKembali: false,
      melewatiBatas: false,
      dalamMasaSewa: false,
      progress: 0,
      remainingMs: 0,
      terlambatMs: 0,
      hariTerlambat: 0,
      countdownLabel: "Menunggu ACC admin",
      denda: 0,
      totalTagihan: biayaSewa,
      statusPengembalian: "Menunggu",
      statusDenda: "Tidak ada denda",
      waktuPemesananLabel: formatDateTime(item.waktuPengajuan || item.waktuPemesanan),
      masaBerakhirLabel: "-",
    };
  }

  if (statusAcc === "ditolak") {
    return {
      berlangsung: false,
      terlambat: false,
      selesai: false,
      menunggu: false,
      ditolak: true,
      sudahKembali: false,
      melewatiBatas: false,
      dalamMasaSewa: false,
      progress: 0,
      remainingMs: 0,
      terlambatMs: 0,
      hariTerlambat: 0,
      countdownLabel: "Sewa ditolak admin",
      denda: 0,
      totalTagihan: 0,
      statusPengembalian: "Ditolak",
      statusDenda: "Tidak ada denda",
      waktuPemesananLabel: formatDateTime(item.waktuPengajuan || item.waktuPemesanan),
      masaBerakhirLabel: "-",
    };
  }

  let mulai = new Date(item.waktuPemesanan || item.tanggalSewa || Date.now()).getTime();
  if (Number.isNaN(mulai)) mulai = Date.now();

  // Selalu hitung ulang dari lama sewa, supaya sisa waktu tidak melenceng
  const lama = Math.max(1, Number(item.lamaSewa) || 1);
  const totalDurasi = lama * DAY_MS;
  const selesai = mulai + totalDurasi;
  const masaBerakhir = new Date(selesai).toISOString();

  const alreadyReturned = Boolean(item.sudahKembali);
  const evaluasiAt = alreadyReturned && item.waktuKembali
    ? new Date(item.waktuKembali).getTime()
    : now;

  const remaining = Math.max(0, selesai - now);
  const terlambatMs = Math.max(0, evaluasiAt - selesai);
  const melewatiBatas = evaluasiAt >= selesai;

  // Denda = hari terlambat × tarif denda/hari (bisa diubah admin)
  const hariTerlambat = melewatiBatas
    ? Math.max(1, Math.floor(terlambatMs / DAY_MS) || 1)
    : 0;
  const dendaOtomatis = hariTerlambat * getDendaPerHari();
  const denda =
    item.dendaManual != null && Number.isFinite(Number(item.dendaManual))
      ? Math.max(0, Number(item.dendaManual))
      : dendaOtomatis;

  let statusPengembalian = "Berlangsung";
  if (alreadyReturned) statusPengembalian = "Selesai";
  else if (melewatiBatas) statusPengembalian = "Terlambat";

  let countdownLabel = formatCountdown(remaining);
  if (statusPengembalian === "Selesai") {
    countdownLabel = melewatiBatas
      ? `Selesai (telat ${formatCountdown(terlambatMs)})`
      : "Selesai tepat waktu";
  } else if (statusPengembalian === "Terlambat") {
    countdownLabel = `Terlambat ${formatCountdown(Math.max(0, now - selesai))}`;
  }

  const progress = alreadyReturned
    ? 100
    : Math.min(100, Math.max(0, (Math.max(0, now - mulai) / totalDurasi) * 100));
  const totalTagihan = biayaSewa + denda;

  return {
    berlangsung: statusPengembalian === "Berlangsung",
    terlambat: statusPengembalian === "Terlambat",
    selesai: statusPengembalian === "Selesai",
    menunggu: false,
    ditolak: false,
    sudahKembali: alreadyReturned,
    melewatiBatas,
    dalamMasaSewa: now < selesai,
    progress,
    remainingMs: remaining,
    terlambatMs,
    hariTerlambat,
    countdownLabel,
    denda,
    totalTagihan,
    statusPengembalian,
    statusDenda: melewatiBatas ? "Dikenakan denda" : "Tidak ada denda",
    waktuPemesananLabel: formatDateTime(item.waktuPemesanan),
    masaBerakhirLabel: formatDateTime(masaBerakhir),
  };
}

function statusBadgeClass(status) {
  if (status === "Selesai") return "badge-ok";
  if (status === "Terlambat" || status === "Ditolak") return "badge-warn";
  if (status === "Menunggu") return "badge-wait";
  return "badge-run";
}

function setujuiSewa(item, setujui = true) {
  if (!setujui) {
    return {
      ...item,
      statusAcc: "ditolak",
      waktuPemesanan: "",
      masaBerakhir: "",
      sudahKembali: false,
    };
  }

  const sekarang = new Date().toISOString();
  const lama = Math.max(1, Number(item.lamaSewa) || 1);
  return {
    ...item,
    statusAcc: "disetujui",
    waktuPemesanan: sekarang,
    masaBerakhir: new Date(Date.now() + lama * DAY_MS).toISOString(),
    sudahKembali: false,
  };
}

function tandaiSelesai(item, selesai = true) {
  if ((item.statusAcc || "disetujui") !== "disetujui") return item;
  if (!selesai) {
    const next = { ...item, sudahKembali: false };
    delete next.waktuKembali;
    return next;
  }
  return {
    ...item,
    sudahKembali: true,
    waktuKembali: new Date().toISOString(),
  };
}

function parseKodeParts(kodeRaw) {
  const kode = String(kodeRaw || "").trim().toUpperCase().slice(0, 11);
  const padded = kode.padEnd(11, " ");
  return {
    kode,
    kodeCabang: padded.substring(3, 6).trim(),
    nomorUrut: padded.substring(7, 10).trim(),
  };
}

function validateSewaInput(data) {
  const kode = String(data.kode || "").trim();
  if (!kode) {
    return "Kode wajib diisi.";
  }
  if (kode.length > 11) {
    return "Maksimal kode adalah 11 karakter.";
  }
  if (kode.length < 10) {
    return "Kode minimal 10 karakter agar cabang & nomor urut bisa dibaca.";
  }

  const lama = Number(data.lamaSewa);
  if (!Number.isFinite(lama) || lama < 1) {
    return "Lama sewa minimal 1 hari.";
  }
  return "";
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/** Contoh transaksi terlambat + kena denda. */
function buatContohTransaksiTerlambat() {
  const now = Date.now();
  const lamaSewa = 2;
  const tarif = 800000;
  // Lewat 3 hari → denda 3 × tarif denda/hari
  const hariTerlambatContoh = 3;
  const waktuPemesanan = new Date(
    now - (lamaSewa + hariTerlambatContoh) * DAY_MS + 60 * 1000
  ).toISOString();
  const masaBerakhir = new Date(
    now - hariTerlambatContoh * DAY_MS + 60 * 1000
  ).toISOString();
  const biayaSewa = lamaSewa * tarif;
  const live = evaluasiRealtime({
    waktuPemesanan,
    masaBerakhir,
    lamaSewa,
    biayaSewa,
    sudahKembali: false,
  });

  return {
    id: "contoh-telat-001",
    kode: "SEWJKT1001A",
    kodeKendaraan: "SEWJKT1001A",
    kodeCabang: "JKT",
    nomorUrut: "001",
    nama: "Budi Santoso",
    nomor: "081234567890",
    kendaraan: "Fortuner",
    tarif,
    waktuPemesanan,
    masaBerakhir,
    lamaSewa,
    biayaSewa,
    denda: live.denda,
    totalTagihan: live.totalTagihan,
    statusPengembalian: live.statusPengembalian,
    statusDenda: live.statusDenda,
    berlangsung: false,
    sudahKembali: false,
    statusAcc: "disetujui",
    waktuPengajuan: waktuPemesanan,
    sumber: "user",
    dibuatOleh: "User",
    isContoh: true,
  };
}

function seedContohTerlambat(force = false) {
  const list = loadTransaksi();
  const existingIndex = list.findIndex((item) => item.id === "contoh-telat-001");

  // Jangan timpa status Selesai / denda manual yang sudah diubah admin
  if (existingIndex !== -1 && !force) {
    return list;
  }

  const contoh = buatContohTransaksiTerlambat();
  if (existingIndex !== -1) {
    const prev = list[existingIndex];
    contoh.sudahKembali = Boolean(prev.sudahKembali);
    contoh.waktuKembali = prev.waktuKembali || "";
    contoh.statusAcc = prev.statusAcc || "disetujui";
    if (prev.dendaManual != null) contoh.dendaManual = prev.dendaManual;
    list[existingIndex] = contoh;
  } else {
    list.unshift(contoh);
  }

  saveTransaksi(list);
  return list;
}

