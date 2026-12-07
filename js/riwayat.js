const currentUser = requireUserSession();
if (!currentUser) {
  /* redirect handled */
} else {
  setupUserChrome(currentUser);
  // Hanya buat contoh jika belum ada — jangan reset status Selesai dari admin
  seedContohTerlambat(false);

  const riwayatList = document.getElementById("riwayatList");

  function getMine() {
    return loadTransaksi().filter(
      (item) => item.sumber === "user" && item.dibuatOleh === currentUser
    );
  }

  function renderRiwayat() {
    // Baca ulang dari storage supaya status Selesai dari admin langsung terlihat
    const mine = getMine();
    const liveRows = mine.map((item) => ({ item, live: evaluasiRealtime(item) }));

    const totalTagihan = liveRows.reduce(
      (sum, row) => sum + row.live.totalTagihan,
      0
    );
    const berjalan = liveRows.filter((row) => row.live.berlangsung).length;

    document.getElementById("histTotal").textContent = mine.length;
    document.getElementById("histBerjalan").textContent = berjalan;
    document.getElementById("histTagihan").textContent = formatRupiah(totalTagihan);

    if (!mine.length) {
      riwayatList.innerHTML = `
        <div class="fleet-empty">
          Belum ada riwayat pesanan. Mulai sewa dari menu Katalog Mobil.
        </div>`;
      return;
    }

    riwayatList.innerHTML = liveRows
      .map(({ item, live }) => {
        const statusClass = statusBadgeClass(live.statusPengembalian);
        const dendaClass = live.melewatiBatas ? "badge-warn" : "badge-muted";
        const timerLabel = live.menunggu
          ? "Status pengajuan"
          : live.ditolak
            ? "Status pengajuan"
            : live.selesai
              ? "Status masa sewa"
              : live.terlambat
                ? "Waktu keterlambatan"
                : "Sisa waktu sewa";

        return `
          <article class="riwayat-card ${live.terlambat ? "is-late" : live.selesai ? "is-done" : live.menunggu ? "is-wait" : ""}">
            <div class="riwayat-card-top">
              <div>
                <h3>${escapeHtml(item.kendaraan)}</h3>
                <p>${escapeHtml(item.nama)} · ${escapeHtml(item.nomor)}</p>
              </div>
              <span class="badge ${statusClass}">${live.statusPengembalian}</span>
            </div>

            <div class="timer-block">
              <span class="timer-label">${timerLabel}</span>
              <strong class="timer-value">${live.countdownLabel}</strong>
              <div class="timer-bar">
                <span style="width:${live.progress}%"></span>
              </div>
            </div>

            <div class="riwayat-meta">
              <div>
                <span>Nama</span>
                <strong>${escapeHtml(item.nama)}</strong>
              </div>
              <div>
                <span>Nomor</span>
                <strong>${escapeHtml(item.nomor)}</strong>
              </div>
              <div>
                <span>Kendaraan</span>
                <strong>${escapeHtml(item.kendaraan)}</strong>
              </div>
              <div>
                <span>Kode cabang</span>
                <strong>${escapeHtml(item.kodeCabang || parseKodeParts(item.kode).kodeCabang || "-")}</strong>
              </div>
              <div>
                <span>No. urut transaksi</span>
                <strong>${escapeHtml(item.nomorUrut || parseKodeParts(item.kode).nomorUrut || "-")}</strong>
              </div>
              <div>
                <span>Lama sewa</span>
                <strong>${item.lamaSewa} hari</strong>
              </div>
              <div>
                <span>Biaya sewa</span>
                <strong>${formatRupiah(item.biayaSewa)}</strong>
              </div>
              <div>
                <span>Denda</span>
                <strong>${formatRupiah(live.denda)}</strong>
              </div>
              <div>
                <span>Status pengembalian</span>
                <strong><span class="badge ${statusClass}">${live.statusPengembalian}</span></strong>
              </div>
              <div>
                <span>Status denda</span>
                <strong><span class="badge ${dendaClass}">${live.statusDenda}</span></strong>
              </div>
            </div>
          </article>`;
      })
      .join("");
  }

  renderRiwayat();
  setInterval(renderRiwayat, 1000);
}
