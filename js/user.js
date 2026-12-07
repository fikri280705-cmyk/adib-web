const currentUser = requireUserSession();
if (!currentUser) {
  /* redirect handled */
} else {
  setupUserChrome(currentUser);

  const grid = document.getElementById("fleetGrid");
  const filterTipe = document.getElementById("filterTipe");
  const fleetCount = document.getElementById("fleetCount");
  const bookingModal = document.getElementById("bookingModal");
  const bookingForm = document.getElementById("bookingForm");
  const bookingError = document.getElementById("bookingError");
  const bookingSuccess = document.getElementById("bookingSuccess");
  const bookingPreview = document.getElementById("bookingPreview");
  const bookingCarLabel = document.getElementById("bookingCarLabel");
  const dayChips = document.getElementById("dayChips");
  const bookingLamaSewa = document.getElementById("bookingLamaSewa");
  const bookingMasaSewa = document.getElementById("bookingMasaSewa");
  const bookingEstimasi = document.getElementById("bookingEstimasi");
  const bookingTarif = document.getElementById("bookingTarif");

  let fleet = getFleet();
  let selectedCar = null;

  function renderFleet(list) {
    fleetCount.textContent = `${list.length} mobil tersedia`;

    if (!list.length) {
      grid.innerHTML = `<p class="fleet-empty">Tidak ada mobil pada filter ini.</p>`;
      return;
    }

    grid.innerHTML = list
      .map((car, index) => {
        const visual = car.gambar
          ? `<img class="fleet-photo" src="${car.gambar}" alt="${escapeHtml(car.nama)}" />`
          : `<div class="fleet-car-shape"></div>`;

        return `
        <article class="fleet-item" style="--fleet-accent:${car.accent}; --delay:${index * 0.05}s">
          <div class="fleet-visual">
            ${visual}
            <span class="fleet-tipe">${escapeHtml(car.tipe)}</span>
          </div>
          <div class="fleet-body">
            <h2>${escapeHtml(car.nama)}</h2>
            <p>${escapeHtml(car.deskripsi)}</p>
            <ul class="fleet-meta">
              <li>${escapeHtml(car.kapasitas)}</li>
              <li>${escapeHtml(car.transmisi)}</li>
            </ul>
            <div class="fleet-price">
              <span>Harga sewa</span>
              <strong>${formatTarif(car.tarif)}<small>/ hari</small></strong>
            </div>
            <button type="button" class="btn btn-primary" data-select="${car.id}">
              Sewa Mobil Ini
            </button>
          </div>
        </article>`;
      })
      .join("");
  }

  function syncFilterOptions() {
    const current = filterTipe.value || "semua";
    const types = [...new Set(fleet.map((car) => car.tipe))].sort();
    filterTipe.innerHTML =
      `<option value="semua">Semua</option>` +
      types
        .map(
          (tipe) =>
            `<option value="${escapeHtml(tipe)}">${escapeHtml(tipe)}</option>`
        )
        .join("");
    filterTipe.value = types.includes(current) || current === "semua" ? current : "semua";
  }

  function applyFilter() {
    fleet = getFleet();
    syncFilterOptions();
    const value = filterTipe.value;
    const list =
      value === "semua" ? fleet : fleet.filter((car) => car.tipe === value);
    renderFleet(list);
  }

  function setActiveChip(days) {
    dayChips.querySelectorAll(".day-chip").forEach((chip) => {
      chip.classList.toggle("active", Number(chip.dataset.days) === Number(days));
    });
  }

  function syncBookingEstimate() {
    const lama = Number(bookingLamaSewa.value) || 0;
    const tarif = Number(bookingTarif.value) || 0;

    bookingMasaSewa.value =
      lama > 0
        ? `${lama} hari dari waktu pemesanan (timer realtime)`
        : "-";

    bookingEstimasi.value =
      lama > 0 && tarif > 0
        ? `${formatRupiah(lama * tarif)} (${lama} hari)`
        : "Rp0";

    setActiveChip(lama);
  }

  function openBooking(car) {
    selectedCar = car;
    bookingError.hidden = true;
    bookingSuccess.hidden = true;
    bookingForm.reset();

    bookingCarLabel.textContent = `${car.nama} · ${formatTarif(car.tarif)} / hari`;
    document.getElementById("bookingCarId").value = car.id;
    document.getElementById("bookingKendaraan").value = car.nama;
    bookingTarif.value = car.tarif;
    document.getElementById("bookingTarifDisplay").value = `${formatTarif(car.tarif)} / hari`;
    bookingLamaSewa.value = "2";

    const visual = car.gambar
      ? `<img src="${car.gambar}" alt="${escapeHtml(car.nama)}" />`
      : `<div class="fleet-car-shape" style="--fleet-accent:${car.accent}"></div>`;

    bookingPreview.innerHTML = `
      <div class="booking-preview-visual" style="--fleet-accent:${car.accent}">
        ${visual}
      </div>
      <h3>${escapeHtml(car.nama)}</h3>
      <p>${escapeHtml(car.deskripsi)}</p>
    `;

    syncBookingEstimate();
    bookingModal.hidden = false;
    document.body.classList.add("modal-open");
    document.getElementById("bookingKode").focus();
  }

  function closeBooking() {
    selectedCar = null;
    bookingModal.hidden = true;
    document.body.classList.remove("modal-open");
    bookingForm.reset();
    bookingError.hidden = true;
    bookingSuccess.hidden = true;
  }

  grid.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-select]");
    if (!btn) return;
    const car = fleet.find((item) => item.id === btn.getAttribute("data-select"));
    if (car) openBooking(car);
  });

  document.getElementById("cancelBookingBtn").addEventListener("click", closeBooking);
  document.getElementById("closeBookingBtn").addEventListener("click", closeBooking);

  bookingModal.addEventListener("click", (event) => {
    if (event.target === bookingModal) closeBooking();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !bookingModal.hidden) closeBooking();
  });

  dayChips.addEventListener("click", (event) => {
    const chip = event.target.closest(".day-chip");
    if (!chip) return;
    bookingLamaSewa.value = chip.dataset.days;
    syncBookingEstimate();
  });

  bookingLamaSewa.addEventListener("input", syncBookingEstimate);

  bookingForm.addEventListener("submit", (event) => {
    event.preventDefault();
    bookingError.hidden = true;
    bookingSuccess.hidden = true;
    syncBookingEstimate();

    if (!selectedCar) {
      bookingError.hidden = false;
      bookingError.textContent = "Pilih mobil terlebih dahulu.";
      return;
    }

    const data = {
      kode: document.getElementById("bookingKode").value.trim().toUpperCase(),
      nama: document.getElementById("bookingNama").value.trim(),
      nomor: document.getElementById("bookingNomor").value.trim(),
      kendaraan: document.getElementById("bookingKendaraan").value,
      tarif: bookingTarif.value,
      lamaSewa: bookingLamaSewa.value,
      waktuPengajuan: new Date().toISOString(),
      sumber: "user",
      dibuatOleh: currentUser,
      statusAcc: "menunggu",
    };

    const error = validateSewaInput(data);
    if (error) {
      bookingError.hidden = false;
      bookingError.textContent = error;
      return;
    }

    const list = loadTransaksi();
    list.push(hitungTransaksi(data));
    saveTransaksi(list);

    bookingSuccess.hidden = false;
    bookingSuccess.innerHTML = `Pengajuan sewa tersimpan. Status <strong>Menunggu</strong> ACC admin.`;

    setTimeout(() => {
      closeBooking();
      window.location.href = "riwayat.html";
    }, 800);
  });

  filterTipe.addEventListener("change", applyFilter);
  applyFilter();
}
