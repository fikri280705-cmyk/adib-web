const currentUser = requireUserSession();
if (!currentUser) {
  /* redirect handled */
} else {
  setupUserChrome(currentUser);

  const form = document.getElementById("kritikForm");
  const errorEl = document.getElementById("kritikError");
  const successEl = document.getElementById("kritikSuccess");
  const listEl = document.getElementById("kritikList");
  const kategoriInput = document.getElementById("kritikKategori");
  const chips = document.getElementById("kategoriChips");

  document.getElementById("kritikNama").value = currentUser;

  chips.addEventListener("click", (event) => {
    const chip = event.target.closest("[data-kategori]");
    if (!chip) return;
    chips.querySelectorAll(".day-chip").forEach((el) => el.classList.remove("active"));
    chip.classList.add("active");
    kategoriInput.value = chip.dataset.kategori;
  });

  function renderMyFeedback() {
    const mine = loadFeedback().filter((item) => item.dari === currentUser);

    if (!mine.length) {
      listEl.innerHTML = `<div class="fleet-empty">Belum ada kritik/saran yang dikirim.</div>`;
      return;
    }

    listEl.innerHTML = mine
      .map((item) => {
        const waktu = formatDateTime(item.waktu);
        return `
          <article class="feedback-card">
            <div class="feedback-card-top">
              <span class="badge badge-run">${escapeHtml(item.kategori)}</span>
              <span class="feedback-time">${escapeHtml(waktu)}</span>
            </div>
            <p class="feedback-body">${escapeHtml(item.isi)}</p>
            <p class="feedback-meta">
              Status: ${item.dibaca ? "Sudah dibaca" : "Menunggu dibaca"}
            </p>
          </article>`;
      })
      .join("");
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    errorEl.hidden = true;
    successEl.hidden = true;

    try {
      addFeedback({
        nama: document.getElementById("kritikNama").value,
        kontak: document.getElementById("kritikKontak").value,
        kategori: kategoriInput.value,
        isi: document.getElementById("kritikIsi").value,
        dari: currentUser,
      });

      form.reset();
      document.getElementById("kritikNama").value = currentUser;
      kategoriInput.value = "Kritik";
      chips.querySelectorAll(".day-chip").forEach((el) => {
        el.classList.toggle("active", el.dataset.kategori === "Kritik");
      });

      successEl.hidden = false;
      successEl.textContent = "Kritik/saran berhasil dikirim.";
      renderMyFeedback();
    } catch (err) {
      errorEl.hidden = false;
      errorEl.textContent = err.message || "Gagal mengirim pesan.";
    }
  });

  renderMyFeedback();
}
