const FLEET_KEY = "adib_rent_fleet";

const DEFAULT_FLEET = [
  {
    id: "pajero",
    nama: "Pajero",
    tipe: "SUV",
    kapasitas: "7 penumpang",
    transmisi: "Automatic",
    tarif: 850000,
    deskripsi: "SUV tangguh untuk perjalanan keluarga dan medan jauh.",
    accent: "#5b8def",
    gambar: "",
    custom: false,
  },
  {
    id: "fortuner",
    nama: "Fortuner",
    tipe: "SUV",
    kapasitas: "7 penumpang",
    transmisi: "Automatic",
    tarif: 800000,
    deskripsi: "Nyaman, gagah, cocok untuk perjalanan bisnis maupun liburan.",
    accent: "#3ecf8e",
    gambar: "",
    custom: false,
  },
  {
    id: "innova",
    nama: "Innova",
    tipe: "MPV",
    kapasitas: "7 penumpang",
    transmisi: "Automatic",
    tarif: 550000,
    deskripsi: "MPV andalan dengan kabin luas dan konsumsi BBM efisien.",
    accent: "#e8a838",
    gambar: "",
    custom: false,
  },
  {
    id: "avanza",
    nama: "Avanza",
    tipe: "MPV",
    kapasitas: "7 penumpang",
    transmisi: "Manual / Automatic",
    tarif: 350000,
    deskripsi: "Pilihan ekonomis untuk perjalanan dalam kota maupun antar kota.",
    accent: "#ff7a59",
    gambar: "",
    custom: false,
  },
  {
    id: "xpander",
    nama: "Xpander",
    tipe: "MPV",
    kapasitas: "7 penumpang",
    transmisi: "Automatic",
    tarif: 400000,
    deskripsi: "Desain modern dengan ruang kabin fleksibel.",
    accent: "#9b7bff",
    gambar: "",
    custom: false,
  },
  {
    id: "hiace",
    nama: "Hiace",
    tipe: "Van",
    kapasitas: "14 penumpang",
    transmisi: "Manual",
    tarif: 900000,
    deskripsi: "Ideal untuk rombongan, wisata, dan antar jemput kantor.",
    accent: "#4ecdc4",
    gambar: "",
    custom: false,
  },
  {
    id: "alphard",
    nama: "Alphard",
    tipe: "Luxury MPV",
    kapasitas: "6 penumpang",
    transmisi: "Automatic",
    tarif: 1500000,
    deskripsi: "Kenyamanan premium untuk acara resmi dan perjalanan VIP.",
    accent: "#f0c674",
    gambar: "",
    custom: false,
  },
];

const ACCENT_OPTIONS = [
  "#5b8def",
  "#3ecf8e",
  "#e8a838",
  "#ff7a59",
  "#9b7bff",
  "#4ecdc4",
  "#f0c674",
  "#ef5da8",
];

function formatTarif(n) {
  return "Rp" + Number(n).toLocaleString("id-ID");
}

function slugifyId(nama) {
  return String(nama || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
}

function getFleet() {
  try {
    const raw = localStorage.getItem(FLEET_KEY);
    if (!raw) {
      localStorage.setItem(FLEET_KEY, JSON.stringify(DEFAULT_FLEET));
      return structuredClone(DEFAULT_FLEET);
    }

    const saved = JSON.parse(raw);
    const defaultIds = new Set(DEFAULT_FLEET.map((car) => car.id));

    const mergedDefaults = DEFAULT_FLEET.map((base) => {
      const match = saved.find((item) => item.id === base.id);
      return match
        ? { ...base, ...match, id: base.id, custom: false }
        : { ...base };
    });

    const customs = saved.filter(
      (item) => item.custom || !defaultIds.has(item.id)
    );

    return [...mergedDefaults, ...customs];
  } catch {
    return structuredClone(DEFAULT_FLEET);
  }
}

function saveFleet(fleet) {
  localStorage.setItem(FLEET_KEY, JSON.stringify(fleet));
}

function updateFleetCar(id, patch) {
  const fleet = getFleet();
  const index = fleet.findIndex((car) => car.id === id);
  if (index === -1) return getFleet();
  fleet[index] = { ...fleet[index], ...patch };
  saveFleet(fleet);
  return fleet;
}

function addFleetCar(data) {
  const fleet = getFleet();
  const nama = String(data.nama || "").trim();
  if (!nama) throw new Error("Nama kendaraan wajib diisi.");

  const exists = fleet.some(
    (car) => car.nama.toLowerCase() === nama.toLowerCase()
  );
  if (exists) throw new Error("Nama kendaraan sudah ada di armada.");

  let id = slugifyId(nama) || `unit-${Date.now()}`;
  if (fleet.some((car) => car.id === id)) {
    id = `${id}-${Date.now().toString().slice(-4)}`;
  }

  const car = {
    id,
    nama,
    tipe: String(data.tipe || "Lainnya").trim() || "Lainnya",
    kapasitas: String(data.kapasitas || "-").trim() || "-",
    transmisi: String(data.transmisi || "-").trim() || "-",
    tarif: Math.max(0, Number(data.tarif) || 0),
    deskripsi: String(data.deskripsi || "").trim() || `Unit ${nama} siap disewa.`,
    accent: data.accent || ACCENT_OPTIONS[fleet.length % ACCENT_OPTIONS.length],
    gambar: data.gambar || "",
    custom: true,
  };

  if (car.tarif <= 0) throw new Error("Tarif per hari harus lebih dari 0.");

  fleet.push(car);
  saveFleet(fleet);
  return fleet;
}

function deleteFleetCar(id) {
  const fleet = getFleet();
  const target = fleet.find((car) => car.id === id);
  if (!target) return fleet;
  if (!target.custom) {
    throw new Error("Unit default tidak bisa dihapus. Hanya unit tambahan yang bisa dihapus.");
  }
  const next = fleet.filter((car) => car.id !== id);
  saveFleet(next);
  return next;
}

function fileToCompressedDataUrl(file, maxWidth = 900, quality = 0.72) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith("image/")) {
      reject(new Error("File harus berupa gambar."));
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      reject(new Error("Ukuran gambar maksimal 4MB."));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Gagal membaca file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Gambar tidak valid."));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
