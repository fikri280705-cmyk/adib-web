const AUTH_KEY = "adib_rent_auth";
const ROLE_KEY = "adib_rent_role";
const USER_KEY = "adib_rent_user";

if (sessionStorage.getItem(AUTH_KEY) !== "1") {
  window.location.href = "index.html";
}

if (sessionStorage.getItem(ROLE_KEY) !== "admin") {
  window.location.href = "user.html";
}

const userBadge = document.getElementById("userBadge");
userBadge.textContent = sessionStorage.getItem(USER_KEY) || "Admin";

document.getElementById("logoutBtn").addEventListener("click", () => {
  sessionStorage.removeItem(AUTH_KEY);
  sessionStorage.removeItem(ROLE_KEY);
  sessionStorage.removeItem(USER_KEY);
  window.location.href = "index.html";
});

const VIEW_META = {
  overview: { label: "Overview", title: "Ringkasan Operasional" },
  armada: { label: "Armada", title: "Kelola Armada & Foto Mobil" },
  transaksi: { label: "Transaksi", title: "Input Data Sewa" },
  laporan: { label: "Laporan", title: "Laporan Transaksi" },
  feedback: { label: "Feedback", title: "Kritik & Saran User" },
  pengaturan: { label: "Pengaturan", title: "Pengaturan Denda" },
};

const nav = document.getElementById("adminNav");
const viewLabel = document.getElementById("viewLabel");
const viewTitle = document.getElementById("viewTitle");

function switchView(view) {
  document.querySelectorAll(".admin-view").forEach((panel) => {
    panel.classList.toggle("active", panel.dataset.viewPanel === view);
  });
  nav.querySelectorAll(".nav-link").forEach((link) => {
    link.classList.toggle("active", link.dataset.view === view);
  });
  const meta = VIEW_META[view] || VIEW_META.overview;
  viewLabel.textContent = meta.label;
  viewTitle.textContent = meta.title;
  if (view === "feedback") renderFeedbackAdmin();
}

nav.addEventListener("click", (event) => {
  const btn = event.target.closest("[data-view]");
  if (!btn) return;
  switchView(btn.dataset.view);
});

const form = document.getElementById("sewaForm");
const formError = document.getElementById("formError");
const armadaError = document.getElementById("armadaError");
const armadaSuccess = document.getElementById("armadaSuccess");
const armadaForm = document.getElementById("armadaForm");
const tbody = document.getElementById("laporanBody");
const kendaraanSelect = document.getElementById("kendaraan");
const tarifInput = document.getElementById("tarif");
const lamaSewaInput = document.getElementById("lamaSewa");
const estimasiDurasi = document.getElementById("estimasiDurasi");
const estimateBox = document.getElementById("adminEstimate");
const armadaAdminGrid = document.getElementById("armadaAdminGrid");

let fleet = getFleet();
let transaksi = loadTransaksi();

function refreshFleetUI() {
  fleet = getFleet();
  fillKendaraanOptions();
  renderArmadaAdmin();
}

function fillKendaraanOptions() {
  const current = kendaraanSelect.value;
  kendaraanSelect.innerHTML =
    `<option value="">Pilih kendaraan</option>` +
    fleet
      .map((car) => `<option value="${escapeHtml(car.nama)}">${escapeHtml(car.nama)}</option>`)
      .join("");
  if (current) kendaraanSelect.value = current;
}

function syncEstimasi() {
  const lama = Number(lamaSewaInput.value) || 0;
  const tarif = Number(tarifInput.value) || 0;
  estimasiDurasi.value =
    lama > 0
      ? `${lama} hari realtime dari waktu pemesanan`
      : "Isi lama sewa";
  estimateBox.querySelector("strong").textContent = formatRupiah(
    lama > 0 && tarif > 0 ? lama * tarif : 0
  );
}

function renderArmadaAdmin() {
  armadaAdminGrid.innerHTML = fleet
    .map((car) => {
      const preview = car.gambar
        ? `<img src="${car.gambar}" alt="${escapeHtml(car.nama)}" />`
        : `<div class="fleet-car-shape"></div>`;

      return `
        <article class="armada-admin-card" style="--fleet-accent:${car.accent}" data-id="${car.id}">
          <div class="armada-admin-preview">${preview}</div>
          <div class="armada-admin-body">
            <h3>${escapeHtml(car.nama)}${car.custom ? ' <small class="unit-tag">Baru</small>' : ""}</h3>
            <p>${escapeHtml(car.tipe)} · ${formatTarif(car.tarif)}/hari</p>
            <label class="file-btn">
              <span>${car.gambar ? "Ganti Gambar" : "Upload Gambar"}</span>
              <input type="file" accept="image/*" data-upload="${car.id}" />
            </label>
            ${
              car.gambar
                ? `<button type="button" class="btn-danger" data-remove-img="${car.id}">Hapus Gambar</button>`
                : ""
            }
            ${
              car.custom
                ? `<button type="button" class="btn-danger" data-delete-unit="${car.id}">Hapus Unit</button>`
                : ""
            }
          </div>
        </article>`;
    })
    .join("");
}

armadaForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  armadaError.hidden = true;
  armadaSuccess.hidden = true;

  try {
    let gambar = "";
    const file = document.getElementById("armadaGambar").files?.[0];
    if (file) gambar = await fileToCompressedDataUrl(file);

    fleet = addFleetCar({
      nama: document.getElementById("armadaNama").value,
      tipe: document.getElementById("armadaTipe").value,
      kapasitas: document.getElementById("armadaKapasitas").value,
      transmisi: document.getElementById("armadaTransmisi").value,
      tarif: document.getElementById("armadaTarif").value,
      deskripsi: document.getElementById("armadaDeskripsi").value,
      gambar,
    });

    armadaForm.reset();
    refreshFleetUI();
    armadaSuccess.hidden = false;
    setTimeout(() => {
      armadaSuccess.hidden = true;
    }, 1800);
  } catch (err) {
    armadaError.hidden = false;
    armadaError.textContent = err.message || "Gagal menambah unit.";
  }
});

armadaAdminGrid.addEventListener("change", async (event) => {
  const input = event.target.closest("[data-upload]");
  if (!input || !input.files?.[0]) return;

  armadaError.hidden = true;
  const id = input.getAttribute("data-upload");

  try {
    const gambar = await fileToCompressedDataUrl(input.files[0]);
    fleet = updateFleetCar(id, { gambar });
    renderArmadaAdmin();
  } catch (err) {
    armadaError.hidden = false;
    armadaError.textContent = err.message || "Gagal upload gambar.";
  } finally {
    input.value = "";
  }
});

armadaAdminGrid.addEventListener("click", (event) => {
  const removeImg = event.target.closest("[data-remove-img]");
  if (removeImg) {
    fleet = updateFleetCar(removeImg.getAttribute("data-remove-img"), {
      gambar: "",
    });
    renderArmadaAdmin();
    return;
  }

  const deleteUnit = event.target.closest("[data-delete-unit]");
  if (deleteUnit) {
    try {
      const id = deleteUnit.getAttribute("data-delete-unit");
      if (!confirm("Hapus unit armada ini?")) return;
      fleet = deleteFleetCar(id);
      refreshFleetUI();
    } catch (err) {
      armadaError.hidden = false;
      armadaError.textContent = err.message || "Gagal menghapus unit.";
    }
  }
});

kendaraanSelect.addEventListener("change", () => {
  const car = fleet.find((item) => item.nama === kendaraanSelect.value);
  if (car) {
    tarifInput.value = car.tarif;
    syncEstimasi();
  }
});

[lamaSewaInput, tarifInput].forEach((el) => {
  el.addEventListener("input", syncEstimasi);
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  formError.hidden = true;
  syncEstimasi();

  const data = {
    kode: document.getElementById("kode").value.trim().toUpperCase(),
    nama: document.getElementById("nama").value.trim(),
    nomor: document.getElementById("nomor").value.trim(),
    kendaraan: document.getElementById("kendaraan").value,
    tarif: tarifInput.value,
    lamaSewa: lamaSewaInput.value,
    waktuPemesanan: new Date().toISOString(),
    sumber: "admin",
    dibuatOleh: sessionStorage.getItem(USER_KEY) || "Admin",
  };

  const error = validateSewaInput(data);
  if (error) {
    formError.hidden = false;
    formError.textContent = error;
    return;
  }

  transaksi.push(hitungTransaksi(data));
  saveTransaksi(transaksi);
  render();
  form.reset();
  lamaSewaInput.value = "2";
  syncEstimasi();
  switchView("laporan");
});

form.addEventListener("reset", () => {
  setTimeout(() => {
    lamaSewaInput.value = "2";
    syncEstimasi();
  }, 0);
});

const dendaForm = document.getElementById("dendaForm");
const dendaPerHariInput = document.getElementById("dendaPerHariInput");
const dendaPreview = document.getElementById("dendaPreview");
const dendaContohHitung = document.getElementById("dendaContohHitung");
const dendaSaveMsg = document.getElementById("dendaSaveMsg");
const dendaTopbarLabel = document.getElementById("dendaTopbarLabel");

function syncDendaUI() {
  const denda = getDendaPerHari();
  dendaPerHariInput.value = denda;
  dendaPreview.value = `${formatRupiah(denda)} / hari`;
  dendaContohHitung.textContent = formatRupiah(denda * 3);
  dendaTopbarLabel.textContent = `Denda ${formatRupiah(denda)} / hari`;
}

dendaPerHariInput.addEventListener("input", () => {
  const denda = Math.max(0, Number(dendaPerHariInput.value) || 0);
  dendaPreview.value = `${formatRupiah(denda)} / hari`;
  dendaContohHitung.textContent = formatRupiah(denda * 3);
});

dendaForm.addEventListener("submit", (event) => {
  event.preventDefault();
  setDendaPerHari(dendaPerHariInput.value);
  syncDendaUI();
  dendaSaveMsg.hidden = false;
  render();
  setTimeout(() => {
    dendaSaveMsg.hidden = true;
  }, 1800);
});

document.getElementById("resetDendaBtn").addEventListener("click", () => {
  setDendaPerHari(DEFAULT_DENDA_PER_HARI);
  syncDendaUI();
  dendaSaveMsg.hidden = false;
  dendaSaveMsg.textContent = "Denda dikembalikan ke Rp50.000 / hari.";
  render();
  setTimeout(() => {
    dendaSaveMsg.hidden = true;
    dendaSaveMsg.textContent = "Pengaturan denda tersimpan.";
  }, 1800);
});

document.getElementById("seedLateBtn").addEventListener("click", () => {
  // Force hanya dari tombol: refresh timer contoh, tetap jaga status Selesai jika ada
  transaksi = seedContohTerlambat(true);
  render(true);
  switchView("laporan");
});

tbody.addEventListener("click", (event) => {
  const deleteBtn = event.target.closest("[data-delete]");
  if (deleteBtn) {
    const id = deleteBtn.getAttribute("data-delete");
    transaksi = transaksi.filter((item) => item.id !== id);
    saveTransaksi(transaksi);
    render(true);
    return;
  }

  const accBtn = event.target.closest("[data-acc]");
  if (accBtn) {
    const id = accBtn.getAttribute("data-acc");
    const setujui = accBtn.getAttribute("data-setujui") === "1";
    transaksi = transaksi.map((item) =>
      item.id === id ? setujuiSewa(item, setujui) : item
    );
    saveTransaksi(transaksi);
    render(true);
    return;
  }

  const selesaiBtn = event.target.closest("[data-selesai]");
  if (selesaiBtn) {
    const id = selesaiBtn.getAttribute("data-selesai");
    const makeDone = selesaiBtn.getAttribute("data-done") === "1";
    transaksi = transaksi.map((item) =>
      item.id === id ? tandaiSelesai(item, makeDone) : item
    );
    saveTransaksi(transaksi);
    render(true);
    return;
  }

  const resetBtn = event.target.closest("[data-reset-denda]");
  if (resetBtn) {
    const id = resetBtn.getAttribute("data-reset-denda");
    transaksi = transaksi.map((item) => {
      if (item.id !== id) return item;
      const next = { ...item };
      delete next.dendaManual;
      return next;
    });
    saveTransaksi(transaksi);
    render(true);
  }
});

tbody.addEventListener("change", (event) => {
  const input = event.target.closest("[data-edit-denda]");
  if (!input) return;
  const id = input.getAttribute("data-edit-denda");
  const value = Math.max(0, Number(input.value) || 0);
  transaksi = transaksi.map((item) =>
    item.id === id ? { ...item, dendaManual: value } : item
  );
  saveTransaksi(transaksi);
  renderSummary();
  const resetBtn = input.parentElement.querySelector("[data-reset-denda]");
  if (!resetBtn) {
    input.insertAdjacentHTML(
      "afterend",
      `<button type="button" class="btn-danger" data-reset-denda="${id}">Auto</button>`
    );
  }
});

function getKodeParts(item) {
  if (item.kodeCabang && item.nomorUrut) {
    return { kodeCabang: item.kodeCabang, nomorUrut: item.nomorUrut };
  }
  return parseKodeParts(item.kode || item.kodeKendaraan || "");
}

function renderTable() {
  if (!transaksi.length) {
    tbody.innerHTML = `
      <tr class="empty-row">
        <td colspan="11">Belum ada transaksi.</td>
      </tr>`;
    return;
  }

  tbody.innerHTML = transaksi
    .map((item) => {
      const live = evaluasiRealtime(item);
      const parts = getKodeParts(item);
      const statusClass = statusBadgeClass(live.statusPengembalian);
      const dendaClass = live.melewatiBatas ? "badge-warn" : "badge-muted";
      const manual = item.dendaManual != null;
      let actionBtn = "";
      if (live.menunggu) {
        actionBtn = `
          <button type="button" class="btn btn-primary btn-tiny" data-acc="${item.id}" data-setujui="1">ACC</button>
          <button type="button" class="btn btn-ghost btn-tiny" data-acc="${item.id}" data-setujui="0">Tolak</button>`;
      } else if (live.ditolak) {
        actionBtn = `<span class="feedback-meta">Ditolak</span>`;
      } else if (live.selesai) {
        actionBtn = `<button type="button" class="btn btn-ghost btn-tiny" data-selesai="${item.id}" data-done="0">Buka Lagi</button>`;
      } else {
        actionBtn = `<button type="button" class="btn btn-primary btn-tiny" data-selesai="${item.id}" data-done="1">Selesai</button>`;
      }

      return `
        <tr data-row-id="${item.id}">
          <td>${escapeHtml(item.nama)}</td>
          <td>${escapeHtml(item.nomor)}</td>
          <td>${escapeHtml(item.kendaraan)}</td>
          <td>${escapeHtml(parts.kodeCabang || "-")}</td>
          <td>${escapeHtml(parts.nomorUrut || "-")}</td>
          <td>
            ${item.lamaSewa} hari
            <div class="timer-text ${live.terlambat ? "late" : ""}" data-timer="${item.id}">${live.countdownLabel}</div>
          </td>
          <td>${formatRupiah(live.ditolak ? 0 : item.biayaSewa)}</td>
          <td>
            <div class="denda-edit">
              <input type="number" min="0" step="1000" value="${live.denda}" data-edit-denda="${item.id}" ${live.menunggu || live.ditolak ? "disabled" : ""} />
              ${
                manual
                  ? `<button type="button" class="btn-danger" data-reset-denda="${item.id}">Auto</button>`
                  : ""
              }
            </div>
          </td>
          <td><span class="badge ${statusClass}" data-status="${item.id}">${live.statusPengembalian}</span></td>
          <td><span class="badge ${dendaClass}" data-status-denda="${item.id}">${live.statusDenda}</span></td>
          <td class="aksi-cell">
            ${actionBtn}
            <button type="button" class="btn-danger" data-delete="${item.id}">Hapus</button>
          </td>
        </tr>`;
    })
    .join("");
}

function updateTimersOnly() {
  const activeInput = document.activeElement;
  const editingDenda =
    activeInput && activeInput.matches?.("[data-edit-denda]");

  transaksi.forEach((item) => {
    const live = evaluasiRealtime(item);
    const timerEl = tbody.querySelector(`[data-timer="${item.id}"]`);
    if (timerEl) {
      timerEl.textContent = live.countdownLabel;
      timerEl.classList.toggle("late", live.terlambat);
    }

    const statusEl = tbody.querySelector(`[data-status="${item.id}"]`);
    if (statusEl) {
      statusEl.textContent = live.statusPengembalian;
      statusEl.className = `badge ${statusBadgeClass(live.statusPengembalian)}`;
    }

    const statusDendaEl = tbody.querySelector(`[data-status-denda="${item.id}"]`);
    if (statusDendaEl) {
      statusDendaEl.textContent = live.statusDenda;
      statusDendaEl.className = `badge ${live.melewatiBatas ? "badge-warn" : "badge-muted"}`;
    }

    if (!editingDenda && item.dendaManual == null) {
      const input = tbody.querySelector(`[data-edit-denda="${item.id}"]`);
      if (input && Number(input.value) !== live.denda) {
        input.value = live.denda;
      }
    }
  });

  renderSummary();
}

function renderSummary() {
  const liveItems = transaksi.map((item) => ({
    item,
    live: evaluasiRealtime(item),
  }));

  const totalTransaksi = transaksi.length;
  const dikembalikan = liveItems.filter((row) => row.live.selesai).length;
  const masihDisewa = liveItems.filter(
    (row) => row.live.berlangsung || row.live.terlambat || row.live.menunggu
  ).length;
  const totalBiaya = transaksi.reduce((sum, t) => sum + t.biayaSewa, 0);
  const totalDenda = liveItems.reduce((sum, row) => sum + row.live.denda, 0);
  const totalTagihan = liveItems.reduce(
    (sum, row) => sum + row.live.totalTagihan,
    0
  );

  document.getElementById("statTransaksi").textContent = totalTransaksi;
  document.getElementById("statKembali").textContent = dikembalikan;
  document.getElementById("statDisewa").textContent = masihDisewa;
  document.getElementById("statTagihan").textContent = formatRupiah(totalTagihan);

  document.getElementById("sumTransaksi").textContent = totalTransaksi;
  document.getElementById("sumKembali").textContent = dikembalikan;
  document.getElementById("sumDisewa").textContent = masihDisewa;
  document.getElementById("sumBiaya").textContent = formatRupiah(totalBiaya);
  document.getElementById("sumDenda").textContent = formatRupiah(totalDenda);
  document.getElementById("sumTagihan").textContent = formatRupiah(totalTagihan);
}

const feedbackAdminList = document.getElementById("feedbackAdminList");
const feedbackUnreadBadge = document.getElementById("feedbackUnreadBadge");

function renderFeedbackAdmin() {
  const list = loadFeedback();
  const unread = list.filter((item) => !item.dibaca).length;
  feedbackUnreadBadge.textContent = `${unread} belum dibaca`;

  if (!list.length) {
    feedbackAdminList.innerHTML = `
      <div class="fleet-empty">Belum ada kritik/saran dari user.</div>`;
    return;
  }

  feedbackAdminList.innerHTML = list
    .map((item) => {
      const waktu = formatDateTime(item.waktu);
      return `
        <article class="feedback-card ${item.dibaca ? "" : "is-unread"}" data-feedback-id="${item.id}">
          <div class="feedback-card-top">
            <div>
              <strong>${escapeHtml(item.nama)}</strong>
              <span class="feedback-time">${escapeHtml(waktu)}</span>
            </div>
            <span class="badge badge-run">${escapeHtml(item.kategori)}</span>
          </div>
          <p class="feedback-body">${escapeHtml(item.isi)}</p>
          <p class="feedback-meta">
            Akun: ${escapeHtml(item.dari)}
            ${item.kontak ? ` · Kontak: ${escapeHtml(item.kontak)}` : ""}
            · ${item.dibaca ? "Sudah dibaca" : "Belum dibaca"}
          </p>
          <div class="aksi-cell">
            ${
              item.dibaca
                ? `<button type="button" class="btn btn-ghost btn-tiny" data-feedback-unread="${item.id}">Tandai Belum Dibaca</button>`
                : `<button type="button" class="btn btn-primary btn-tiny" data-feedback-read="${item.id}">Tandai Dibaca</button>`
            }
            <button type="button" class="btn-danger" data-feedback-delete="${item.id}">Hapus</button>
          </div>
        </article>`;
    })
    .join("");
}

feedbackAdminList.addEventListener("click", (event) => {
  const readBtn = event.target.closest("[data-feedback-read]");
  if (readBtn) {
    markFeedbackRead(readBtn.getAttribute("data-feedback-read"), true);
    renderFeedbackAdmin();
    return;
  }

  const unreadBtn = event.target.closest("[data-feedback-unread]");
  if (unreadBtn) {
    markFeedbackRead(unreadBtn.getAttribute("data-feedback-unread"), false);
    renderFeedbackAdmin();
    return;
  }

  const deleteBtn = event.target.closest("[data-feedback-delete]");
  if (deleteBtn) {
    if (!confirm("Hapus kritik/saran ini?")) return;
    deleteFeedback(deleteBtn.getAttribute("data-feedback-delete"));
    renderFeedbackAdmin();
  }
});

function render(full = true) {
  if (full) renderTable();
  renderSummary();
  syncDendaUI();
  renderFeedbackAdmin();
}

fillKendaraanOptions();
renderArmadaAdmin();
syncEstimasi();
syncDendaUI();
transaksi = seedContohTerlambat(false).map((item) => {
  const lama = Math.max(1, Number(item.lamaSewa) || 1);
  const mulai = new Date(item.waktuPemesanan || Date.now()).getTime();
  return {
    ...item,
    masaBerakhir: new Date(mulai + lama * DAY_MS).toISOString(),
  };
});
saveTransaksi(transaksi);
render(true);
setInterval(updateTimersOnly, 1000);
