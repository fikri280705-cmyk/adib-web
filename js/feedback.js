const FEEDBACK_KEY = "adib_rent_feedback";

function loadFeedback() {
  try {
    const raw = localStorage.getItem(FEEDBACK_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveFeedback(list) {
  localStorage.setItem(FEEDBACK_KEY, JSON.stringify(list));
}

function addFeedback(data) {
  const list = loadFeedback();
  const item = {
    id: crypto.randomUUID(),
    nama: String(data.nama || "").trim(),
    kontak: String(data.kontak || "").trim(),
    kategori: String(data.kategori || "Saran").trim(),
    isi: String(data.isi || "").trim(),
    dari: String(data.dari || "User").trim(),
    waktu: new Date().toISOString(),
    dibaca: false,
  };

  if (!item.nama) throw new Error("Nama wajib diisi.");
  if (!item.isi || item.isi.length < 5) {
    throw new Error("Kritik/saran minimal 5 karakter.");
  }

  list.unshift(item);
  saveFeedback(list);
  return item;
}

function markFeedbackRead(id, dibaca = true) {
  const list = loadFeedback().map((item) =>
    item.id === id ? { ...item, dibaca } : item
  );
  saveFeedback(list);
  return list;
}

function deleteFeedback(id) {
  const list = loadFeedback().filter((item) => item.id !== id);
  saveFeedback(list);
  return list;
}
