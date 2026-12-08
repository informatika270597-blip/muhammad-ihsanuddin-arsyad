/* ===== Utilitas ===== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const page = document.body.dataset.page;                       // nama halaman aktif (dari atribut data-page)
const param = k => new URLSearchParams(location.search).get(k); // baca ?id=... dari alamat
const angka = n => n.toLocaleString("id-ID");
const waktuBaca = a => Math.max(1, Math.ceil(a.isi.join(" ").split(" ").length / 120));
const aman = t => t.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
// Penyimpanan di browser (localStorage) dengan try/catch agar tidak error saat diblokir
const ambil = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
const simpan = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const tersimpan = () => ambil("tersimpan", []);

/* ===== Menu hamburger, mode terang/gelap ===== */
$("#burger").onclick = () => $("#nav").classList.toggle("buka");
if (ambil("tema", "") === "terang") document.body.dataset.theme = "terang";
$("#tema").onclick = () => {
  const t = document.body.dataset.theme === "terang" ? "" : "terang";
  document.body.dataset.theme = t; simpan("tema", t);
};

/* ===== Breaking news berjalan ===== */
const teksJalan = artikel.map(a => `<a href="detail.html?id=${a.id}">${a.judul}</a>`).join("");
$("#header").insertAdjacentHTML("afterbegin",
  `<div class="ticker"><b>BREAKING</b><div class="jalan"><div>${teksJalan}${teksJalan}</div></div></div>`);

/* ===== Tombol kembali ke atas, gambar cadangan, pintasan "/" ===== */
const atas = document.createElement("button");
atas.id = "atas"; atas.textContent = "Atas"; atas.hidden = true;
atas.onclick = () => scrollTo({ top: 0, behavior: "smooth" });
document.body.append(atas);
addEventListener("scroll", () => atas.hidden = scrollY < 400);
const cadangan = "data:image/svg+xml," + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="560"><rect width="900" height="560" fill="#15171b"/><text x="450" y="290" fill="#ffe500" font-size="48" font-family="sans-serif" text-anchor="middle">BeritaKita</text></svg>`);
addEventListener("error", e => {                                // jika gambar gagal dimuat, pakai gambar cadangan
  if (e.target.tagName === "IMG" && !e.target.dataset.x) { e.target.dataset.x = 1; e.target.src = cadangan; }
}, true);
addEventListener("keydown", e => {                              // tekan "/" untuk fokus ke kotak cari
  if (e.key === "/" && $("#cari") && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); $("#cari").focus(); }
});

/* ===== Kartu berita ===== */
const kartu = a => `
 <a class="kartu" href="detail.html?id=${a.id}">
  <div class="gbr"><img src="${a.gambar}" alt="${a.judul}" loading="lazy"></div>
  <div class="isi"><div class="baris"><b>${a.kategori}</b><span>${a.tanggal}</span></div><h3>${a.judul}</h3></div>
 </a>`;
function tampil(list, el, kosong = "Tidak ada berita yang cocok. Coba kata kunci atau kategori lain.") {
  el.innerHTML = list.length ? list.map(kartu).join("") : `<p class="kosong">${kosong}</p>`;
}
const cocok = (a, q) => (a.judul + a.ringkasan + a.kategori).toLowerCase().includes(q);

/* ===== Beranda ===== */
if (page === "home") {
  // Slider berita utama (3 berita, ganti otomatis tiap 6 detik)
  const unggulan = artikel.slice(0, 3); let i = 0, timer;
  const slide = () => {
    const u = unggulan[i];
    $("#hero").innerHTML = `<a href="detail.html?id=${u.id}" style="background-image:linear-gradient(90deg,#0b0c0ef0 25%,#0b0c0e40),url(${u.gambar})">
      <span class="tag">${u.kategori}</span><h1>${u.judul}</h1><p>${u.ringkasan}</p><span class="btn">Baca berita</span></a>
      <div class="titik">${unggulan.map((_, n) => `<button class="${n === i ? "on" : ""}" data-n="${n}" aria-label="Berita ${n + 1}"></button>`).join("")}</div>`;
    $$(".titik button").forEach(b => b.onclick = () => { i = +b.dataset.n; slide(); });
  };
  const mulai = () => { clearInterval(timer); timer = setInterval(() => { i = (i + 1) % unggulan.length; slide(); }, 6000); };
  slide(); mulai();
  $("#hero").onmouseenter = () => clearInterval(timer);
  $("#hero").onmouseleave = mulai;

  $("#populer").innerHTML = [...artikel].sort((a, b) => b.dibaca - a.dibaca).slice(0, 5)
    .map(a => `<li><a href="detail.html?id=${a.id}">${a.judul}</a><small>${angka(a.dibaca)} dibaca</small></li>`).join("");
  $("#katcepat").innerHTML = daftarKategori.slice(1).map(k =>
    `<a class="kat" href="kategori.html?k=${k}"><b>${k}</b><small>${artikel.filter(a => a.kategori === k).length} berita</small></a>`).join("");

  const cari = () => {
    const q = $("#cari").value.toLowerCase().trim();
    const hasil = artikel.filter(a => cocok(a, q));
    tampil(q ? hasil : hasil.slice(0, 6), $("#grid"));          // tanpa kata kunci: tampilkan 6 terbaru
    $("#hasil").textContent = q ? `${hasil.length} berita ditemukan` : "";
    $("#semua").hidden = !!q;
  };
  $("#cari").oninput = cari; cari();
  $("#langganan").onsubmit = e => {
    e.preventDefault();
    $("#info-lg").textContent = `Terima kasih! ${$("#email").value} sudah terdaftar.`; e.target.reset();
  };
}

/* ===== Kategori: filter, cari, urutkan, muat lebih banyak ===== */
if (page === "kategori") {
  let aktif = daftarKategori.includes(param("k")) ? param("k") : "Semua", batas = 6;
  const filter = reset => {
    if (reset) batas = 6;
    const q = $("#cari").value.toLowerCase().trim();
    const h = artikel.filter(a => (aktif === "Semua" || a.kategori === aktif) && cocok(a, q));
    if ($("#urut").value === "populer") h.sort((a, b) => b.dibaca - a.dibaca);
    tampil(h.slice(0, batas), $("#grid"));
    $("#hasil").textContent = `${h.length} berita`;
    $("#lagi").hidden = h.length <= batas;
    $$(".chip").forEach(c => c.classList.toggle("on", c.dataset.k === aktif));
  };
  $("#chips").innerHTML = daftarKategori.map(k => `<button class="chip" data-k="${k}">${k}</button>`).join("");
  $$(".chip").forEach(c => c.onclick = () => { aktif = c.dataset.k; filter(true); });
  $("#cari").oninput = () => filter(true);
  $("#urut").onchange = () => filter(true);
  $("#lagi").onclick = () => { batas += 6; filter(); };
  filter(true);
}

/* ===== Detail berita (?id=...) ===== */
if (page === "detail") {
  const idx = Math.max(0, artikel.findIndex(x => x.id == param("id")));
  const a = artikel[idx];
  document.title = a.judul + " | BeritaKita";
  let suka = ambil("suka-" + a.id, 0), ukuran = ambil("ukuran", 1.08);
  $("#artikel").innerHTML = `
   <span class="tag">${a.kategori}</span><h1>${a.judul}</h1>
   <p class="meta">Oleh ${a.penulis} &nbsp; ${a.tanggal} &nbsp; ${waktuBaca(a)} menit baca &nbsp; ${angka(a.dibaca)} dibaca</p>
   <img src="${a.gambar}" alt="${a.judul}">
   <div class="teks">${a.isi.map(p => `<p>${p}</p>`).join("")}</div>
   <div class="aksi">
    <button id="suka" class="chip">Suka (${suka})</button><button id="simpanbtn" class="chip"></button>
    <button id="bagikan" class="chip">Bagikan</button>
    <button id="fkecil" class="chip" aria-label="Perkecil huruf">A-</button><button id="fbesar" class="chip" aria-label="Perbesar huruf">A+</button>
   </div>`;
  const atur = () => $(".teks").style.fontSize = ukuran + "rem";
  atur();
  $("#fkecil").onclick = () => { ukuran = Math.max(.9, ukuran - .1); simpan("ukuran", ukuran); atur(); };
  $("#fbesar").onclick = () => { ukuran = Math.min(1.6, ukuran + .1); simpan("ukuran", ukuran); atur(); };
  $("#suka").onclick = e => { simpan("suka-" + a.id, ++suka); e.target.textContent = `Suka (${suka})`; };
  const tombolSimpan = () => {
    const s = tersimpan().includes(a.id);
    $("#simpanbtn").textContent = s ? "Tersimpan" : "Simpan"; $("#simpanbtn").classList.toggle("on", s);
  };
  $("#simpanbtn").onclick = () => {
    const l = tersimpan();
    simpan("tersimpan", l.includes(a.id) ? l.filter(x => x !== a.id) : [...l, a.id]); tombolSimpan();
  };
  tombolSimpan();
  $("#bagikan").onclick = async e => {
    if (navigator.share) return navigator.share({ title: a.judul, url: location.href });
    try { await navigator.clipboard.writeText(location.href); e.target.textContent = "Tautan disalin"; } catch (x) {}
  };

  // Berita sebelumnya / berikutnya
  const baru = artikel[idx - 1], lama = artikel[idx + 1];
  $("#navartikel").innerHTML =
    (baru ? `<a class="navbtn" href="detail.html?id=${baru.id}"><small>Lebih baru</small><b>${baru.judul}</b></a>` : "<span></span>") +
    (lama ? `<a class="navbtn kanan" href="detail.html?id=${lama.id}"><small>Lebih lama</small><b>${lama.judul}</b></a>` : "");

  // Komentar (disimpan di browser)
  const tampilKomen = () => {
    const l = ambil("komen-" + a.id, []);
    $("#daftarkomen").innerHTML = l.length
      ? l.map(k => `<div class="komen"><b>${aman(k.nama)}</b><small>${k.waktu}</small><p>${aman(k.teks)}</p></div>`).join("")
      : `<p class="kosong">Belum ada komentar. Jadilah yang pertama.</p>`;
  };
  $("#fkomen").onsubmit = e => {
    e.preventDefault();
    const l = ambil("komen-" + a.id, []);
    l.unshift({ nama: $("#knama").value, teks: $("#kisi").value, waktu: new Date().toLocaleString("id-ID") });
    simpan("komen-" + a.id, l); e.target.reset(); tampilKomen();
  };
  tampilKomen();

  // Berita terkait: satu kategori dulu, sisanya dilengkapi dari kategori lain
  const lain = artikel.filter(x => x.id !== a.id);
  tampil([...lain.filter(x => x.kategori === a.kategori), ...lain.filter(x => x.kategori !== a.kategori)].slice(0, 3), $("#terkait"));

  // Bar progres membaca
  const bar = document.createElement("div"); bar.id = "progres"; $("#header").append(bar);
  addEventListener("scroll", () => bar.style.width = scrollY / (document.documentElement.scrollHeight - innerHeight) * 100 + "%");
}

/* ===== Halaman Tersimpan ===== */
if (page === "simpan") {
  const render = () => {
    const h = artikel.filter(a => tersimpan().includes(a.id));
    tampil(h, $("#grid"), "Belum ada berita tersimpan. Buka sebuah berita lalu tekan tombol Simpan.");
    $("#hasil").textContent = `${h.length} berita tersimpan`; $("#hapus").hidden = !h.length;
  };
  $("#hapus").onclick = () => { simpan("tersimpan", []); render(); };
  render();
}

/* ===== Tentang Kami: statistik berjalan + form kontak ===== */
if (page === "tentang") {
  const nilai = { artikel: artikel.length, kategori: daftarKategori.length - 1, dibaca: artikel.reduce((s, a) => s + a.dibaca, 0), tim: 4 };
  $$(".angka").forEach(el => {
    const target = nilai[el.dataset.k], langkah = Math.max(1, Math.ceil(target / 50)); let n = 0;
    const t = setInterval(() => { n = Math.min(target, n + langkah); el.textContent = angka(n); if (n >= target) clearInterval(t); }, 25);
  });
  $("#kontak").onsubmit = e => {
    e.preventDefault();
    $("#balas").textContent = `Terima kasih, ${$("#nama").value}! Pesanmu sudah kami terima.`; e.target.reset();
  };
}
