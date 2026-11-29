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
  // pantura via Situbondo, tidak lewat Jember
  'Banyuwangi|Probolinggo': [[-7.7063, 114.0095]],
  // Jenggawah dan Kencong (selatan Jember), Lumajang, Turen
  'Banyuwangi|Malang': [[-8.2870, 113.6480], [-8.2830, 113.3680], [-8.1335, 113.2248], [-8.1686, 112.6911]],
  // Wangon, Prupuk, Ciledug: menghindari pusat Purwokerto dan Tegal
  'Cirebon|Yogyakarta': [[-7.5169, 109.0541], [-7.0990, 109.0170], [-6.9060, 108.7430]]
};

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
    try { titik = JSON.parse(localStorage.getItem('jalan3:' + k)); } catch (e) {}
    if (!titik) {
      try {
        const p = [KOORDINAT[a], ...(LEWAT[k] || []), KOORDINAT[b]].map(([y, x]) => `${x},${y}`).join(';');
        const r = await fetch(`https://router.project-osrm.org/route/v1/driving/${p}?overview=full&geometries=geojson`);
        const d = await r.json();
        titik = d.routes[0].geometry.coordinates.map(([x, y]) => [y, x]);
        try { localStorage.setItem('jalan3:' + k, JSON.stringify(titik)); } catch (e) {}
      } catch (e) { gagal++; }
      await new Promise(s => setTimeout(s, 1100));
    }
    if (titik) {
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
