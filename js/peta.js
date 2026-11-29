// Peta Leaflet: titik kota dan jalur yang mengikuti jalan (layanan OSRM).
const map = L.map('map');
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19, attribution: '&copy; OpenStreetMap contributors | Rute: OSRM'
}).addTo(map);

const lapisSisi = L.layerGroup().addTo(map);
const lapisRute = L.layerGroup().addTo(map);
const lapisBobot = L.layerGroup().addTo(map);
const lapisKota = L.layerGroup().addTo(map);
const jalan = {};   // "A|B" -> daftar titik jalan dari A ke B
const garis = {};   // "A|B" -> polyline abu-abu
const labelKota = [];
const labelBobot = {};

// Titik bantu agar jalur mengikuti koridor yang jaraknya sesuai data.
// Urutan titik mengikuti nama kota menurut abjad.
const LEWAT = {
  'Banyuwangi|Malang': [[-8.1335, 113.2248], [-8.1686, 112.6911]],     // Lumajang, Turen
  'Banyuwangi|Probolinggo': [[-7.7063, 114.0095]],                      // pantura via Situbondo
  'Jember|Malang': [[-8.1335, 113.2248], [-8.1686, 112.6911]]           // Lumajang, Turen
};

// Hapus putaran: bila garis kembali ke titik yang hampir sama (< 80 m)
// setelah berkeliling kurang dari 8 km, bagian kelilingnya dibuang.
function rapikan(titik) {
  const km = (p, q) => Math.hypot(p[0] - q[0], (p[1] - q[1]) * 0.99) * 111;
  const jalur = [0];   // panjang kumulatif
  for (let i = 1; i < titik.length; i++) jalur[i] = jalur[i - 1] + km(titik[i - 1], titik[i]);
  const hasil = [];
  for (let i = 0; i < titik.length; i++) {
    hasil.push(titik[i]);
    for (let j = titik.length - 1; j > i; j--) {
      const keliling = jalur[j] - jalur[i];
      if (keliling > 0.3 && keliling < 8 && km(titik[i], titik[j]) < 0.08) { i = j; break; }
    }
  }
  return hasil;
}

// Kota lain (selain kedua ujung) yang jaraknya < 5 km dari garis jalan
function kotaTerlintasi(a, b, titik) {
  return Object.keys(KOORDINAT).filter(k => k !== a && k !== b && titik.some(([y, x]) =>
    Math.hypot(y - KOORDINAT[k][0], (x - KOORDINAT[k][1]) * 0.99) * 111 < 5));
}

const kunci = (a, b) => [a, b].sort().join('|');

// Titik jalan dari a ke b (dibalik bila arahnya berlawanan)
function titikJalan(a, b) {
  const k = kunci(a, b);
  const t = jalan[k] || [a, b].sort().map(n => KOORDINAT[n]);
  return k.startsWith(a + '|') ? t : [...t].reverse();
}

function gambarGraf(sisi) {
  sisi.forEach(({ asal, tujuan, jarak }) => {
    const titik = [KOORDINAT[asal], KOORDINAT[tujuan]];
    // putus-putus = rute jalan belum didapat
    garis[kunci(asal, tujuan)] = L.polyline(titik, { color: '#8a94a6', weight: 3, dashArray: '6 6' }).addTo(lapisSisi);
    const tengah = [(titik[0][0] + titik[1][0]) / 2, (titik[0][1] + titik[1][1]) / 2];
    labelBobot[kunci(asal, tujuan)] = L.tooltip({ permanent: true, direction: 'center', className: 'label-bobot' })
      .setLatLng(tengah).setContent(jarak + ' km').addTo(lapisBobot);
  });
  Object.keys(KOORDINAT).forEach(nama => {
    const m = L.circleMarker(KOORDINAT[nama], { radius: 6, color: '#155dfc', fillColor: '#fff', fillOpacity: 1 })
      .bindTooltip(nama, { permanent: true, direction: 'top', className: 'label-kota' })
      .addTo(lapisKota);
    labelKota.push(m);
  });
  map.fitBounds(Object.values(KOORDINAT), { padding: [20, 20] });
}

// Ambil geometri jalan satu per satu agar server OSRM gratis tidak menolak.
async function muatJalan(sisi, lapor, selesaiSatu) {
  let gagal = 0;
  $('lintasKota').innerHTML = '';
  for (let i = 0; i < sisi.length; i++) {
    const [a, b] = [sisi[i].asal, sisi[i].tujuan].sort();
    const k = kunci(a, b);
    lapor(`Memuat rute jalan ${i + 1} / ${sisi.length}...`);
    let titik = null;
    try { titik = JSON.parse(localStorage.getItem('jalan5:' + k)); } catch (e) {}
    if (!titik) {
      try {
        const p = [KOORDINAT[a], ...(LEWAT[k] || []), KOORDINAT[b]].map(([y, x]) => `${x},${y}`).join(';');
        const r = await fetch(`https://router.project-osrm.org/route/v1/driving/${p}?overview=full&geometries=geojson`);
        const d = await r.json();
        titik = d.routes[0].geometry.coordinates.map(([x, y]) => [y, x]);
        try { localStorage.setItem('jalan5:' + k, JSON.stringify(titik)); } catch (e) {}
      } catch (e) { gagal++; }
      await new Promise(s => setTimeout(s, 1100));
    }
    if (titik) {
      titik = rapikan(titik);
      // sambungkan ujung jalan ke titik kota agar tidak ada celah
      jalan[k] = [KOORDINAT[a], ...titik, KOORDINAT[b]];
      // label bobot diletakkan di atas jalannya
      labelBobot[k].setLatLng(titik[Math.floor(titik.length / 2)]);
      garis[k].setLatLngs(jalan[k]).setStyle({ dashArray: null });
      const lewat = kotaTerlintasi(a, b, titik);
      if (lewat.length) $('lintasKota').innerHTML += `<li>${a} – ${b}: melintasi ${lewat.join(', ')}</li>`;
      selesaiSatu();
    }
  }
  lapor(gagal ? `${gagal} jalur gagal dimuat (tetap putus-putus). Muat ulang halaman untuk mencoba lagi.`
              : 'Semua jalur sudah mengikuti jalan di peta.');
}

// Gambar rute Hamilton sampai langkah ke-n
function gambarRute(rute, n) {
  lapisRute.clearLayers();
  for (let i = 0; i < n; i++) {
    L.polyline(titikJalan(rute[i], rute[i + 1]), { color: '#e11d48', weight: 5 }).addTo(lapisRute);
  }
  L.circleMarker(KOORDINAT[rute[n]], { radius: 10, color: '#e11d48', fillOpacity: 0.8 }).addTo(lapisRute);
}

function tampilNama(ya) { labelKota.forEach(m => ya ? m.openTooltip() : m.closeTooltip()); }
