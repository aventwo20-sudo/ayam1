// Menghubungkan data, logika Hamilton, peta, dan tombol.
const $ = id => document.getElementById(id);
let semuaSisi, graf, hasil, daftar = [], pilihan = 0, langkah = 0, timer = null;
let mode = 'lintasan', awal = 'Jakarta';

const aktif = () => daftar[pilihan];

// Gambar ulang tampilan graf sesuai kotak centang
function segarkanGraf() {
  const r = aktif();
  const tampil = r && $('cRute').checked;
  gambarSVG(semuaSisi, tampil ? r.rute : null, tampil ? langkah : 0, mode === 'sirkuit');
  const s = $('svgGraf').classList;
  s.toggle('tanpa-bobot', !$('cBobot').checked);
  s.toggle('tanpa-nama', !$('cNama').checked);
  s.toggle('tanpa-sisi', !$('cSisi').checked);
}

function gambar() {
  segarkanGraf();
  const r = aktif();
  if (!r) { lapisRute.clearLayers(); $('langkahInfo').textContent = ''; return; }
  gambarRute(r.rute, langkah);
  $('langkahInfo').textContent = `Langkah ${langkah} / ${r.rute.length - 1}`;
}

function jeda() { clearInterval(timer); timer = null; $('putar').textContent = 'Putar'; }

function maju() {
  if (!aktif() || langkah >= aktif().rute.length - 1) return jeda();
  langkah++;
  gambar();
}

function putar() {
  if (!aktif()) return;
  if (langkah >= aktif().rute.length - 1) langkah = 0;
  clearInterval(timer);
  timer = setInterval(maju, 1100 - $('cepat').value * 100);
  $('putar').textContent = 'Jeda';
}

function pilih(i) {
  jeda();
  pilihan = i;
  const r = aktif();
  langkah = r ? r.rute.length - 1 : 0;   // tampilkan rute penuh
  const ada = hasil.sirkuit.length > 0;
  let rincian = '';
  if (r) {
    const baris = r.rute.slice(1).map((k, j) =>
      `<li>${r.rute[j]} → ${k}: ${graf[r.rute[j]].get(k)} km</li>`).join('');
    rincian = `<p><b>Total bobot: ${r.bobot} km</b></p><p>${r.rute.join(' → ')}</p>
      <details><summary>Rincian perhitungan</summary><ol>${baris}</ol></details>`;
  }
  $('hasil').innerHTML = `
    <p>Lintasan Hamilton dari ${awal}: <b>${hasil.lintasan.length}</b></p>
    <p>Sirkuit Hamilton: <b>${ada ? `ADA (${hasil.sirkuit.length} urutan, termasuk arah sebaliknya)` : 'TIDAK ADA'}</b></p>
    ${rincian}`;
  [...$('alternatif').children].forEach((tr, j) => tr.classList.toggle('aktif', j === i));
  gambar();
}

function hitung() {
  hasil = cariHamilton(graf, awal);
  daftar = hasil[mode];
  $('alternatif').innerHTML = daftar.slice(0, 5).map((r, i) =>
    `<tr><td>${i + 1}${i === 0 ? ' (terpendek)' : ''}</td><td>${r.bobot}</td><td>+${r.bobot - daftar[0].bobot}</td></tr>`
  ).join('') || '<tr><td colspan="3">Tidak ada rute</td></tr>';
  [...$('alternatif').children].forEach((tr, i) => tr.onclick = () => daftar[i] && pilih(i));
  $('mLintasan').className = mode === 'lintasan' ? 'utama' : '';
  $('mSirkuit').className = mode === 'sirkuit' ? 'utama' : '';
  pilih(0);
}

function pasangKontrol() {
  $('awal').onchange = e => {
    const nama = Object.keys(graf).find(k => k.toLowerCase() === e.target.value.trim().toLowerCase());
    if (nama) { awal = nama; hitung(); }
    e.target.value = awal;
  };
  // kosongkan saat diklik agar semua pilihan kota muncul
  $('awal').onfocus = e => e.target.value = '';
  $('awal').onblur = e => e.target.value = awal;
  $('reset').onclick = () => { awal = graf.Jakarta ? 'Jakarta' : Object.keys(graf)[0]; mode = 'lintasan'; $('awal').value = awal; hitung(); };
  $('mLintasan').onclick = () => { mode = 'lintasan'; hitung(); };
  $('mSirkuit').onclick = () => { mode = 'sirkuit'; hitung(); };
  $('putar').onclick = () => timer ? jeda() : putar();
  $('langkah').onclick = () => {
    jeda();
    if (!aktif()) return;
    if (langkah >= aktif().rute.length - 1) { langkah = 0; gambar(); } else maju();
  };
  $('ulang').onclick = () => { jeda(); langkah = 0; gambar(); };
  $('cepat').oninput = () => timer && putar();
  const lapis = { cBobot: lapisBobot, cSisi: lapisSisi, cRute: lapisRute };
  Object.entries(lapis).forEach(([id, l]) => $(id).onchange = e => { e.target.checked ? l.addTo(map) : l.remove(); segarkanGraf(); });
  $('cNama').onchange = e => { tampilNama(e.target.checked); segarkanGraf(); };
  const tampilan = graf => {
    $('svgGraf').toggleAttribute('hidden', !graf);
    $('map').hidden = graf;
    $('tGraf').className = graf ? 'utama' : '';
    $('tPeta').className = graf ? '' : 'utama';
    if (!graf) map.invalidateSize();
  };
  $('tPeta').onclick = () => tampilan(false);
  $('tGraf').onclick = () => tampilan(true);
  pasangZoom($('svgGraf'));
}

async function mulai(berkas) {
  const sisi = bacaCSV(await berkas.text());
  const salah = sisi.filter(s => !KOORDINAT[s.asal] || !KOORDINAT[s.tujuan] || !(s.jarak > 0));
  if (!sisi.length || salah.length) {
    throw new Error('isi CSV tidak sesuai (cek nama kota dan kolom jarak dipakai)');
  }
  semuaSisi = sisi;
  graf = buatGraf(sisi);
  const kota = Object.keys(graf).sort();
  // peta dan graf hanya memuat 20 kota yang ada di koordinat.js
  Object.keys(KOORDINAT).forEach(k => { if (!graf[k]) delete KOORDINAT[k]; });
  if (!graf[awal]) awal = kota[0];
  $('daftarKota').innerHTML = kota.map(k => `<option value="${k}">`).join('');
  $('simpul').innerHTML = '<ol>' + kota.map(k => `<li>${k} (derajat ${graf[k].size})</li>`).join('') + '</ol>';
  $('sisi').innerHTML = '<ol>' + sisi.map(s => `<li>${s.asal} – ${s.tujuan}: ${s.jarak} km</li>`).join('') + '</ol>';
  $('awal').value = awal;
  $('isi').hidden = false;
  $('berkas').disabled = true;   // muat ulang halaman untuk ganti CSV
  gambarGraf(sisi);
  pasangKontrol();
  hitung();
  await muatJalan(sisi, t => $('status').textContent = t, gambar);
}

map.setView([-7.3, 110.5], 7);
$('berkas').onchange = e => e.target.files[0] &&
  mulai(e.target.files[0]).catch(err => $('status').textContent = 'Gagal memuat: ' + err.message);
