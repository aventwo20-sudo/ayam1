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

// Titik bantu agar jalur mengikuti koridor yang jaraknya sesuai CSV.
// Urutan titik mengikuti nama kota menurut abjad.
const LEWAT = {
  'Banyuwangi|Probolinggo': [[-7.7063, 114.0095]],   // pantura via Situbondo
  'Banyuwangi|Malang': [[-8.1724, 113.6995], [-8.1335, 113.2248], [-8.1686, 112.6911]] // Jember, Lumajang, Turen
};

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
  for (let i = 0; i < sisi.length; i++) {
    const [a, b] = [sisi[i].asal, sisi[i].tujuan].sort();
    const k = kunci(a, b);
    lapor(`Memuat rute jalan ${i + 1} / ${sisi.length}...`);
    let titik = null;
    try { titik = JSON.parse(localStorage.getItem('jalan2:' + k)); } catch (e) {}
    if (!titik) {
      try {
        const p = [KOORDINAT[a], ...(LEWAT[k] || []), KOORDINAT[b]].map(([y, x]) => `${x},${y}`).join(';');
        const r = await fetch(`https://router.project-osrm.org/route/v1/driving/${p}?overview=full&geometries=geojson`);
        const d = await r.json();
        titik = d.routes[0].geometry.coordinates.map(([x, y]) => [y, x]);
        try { localStorage.setItem('jalan2:' + k, JSON.stringify(titik)); } catch (e) {}
      } catch (e) { gagal++; }
      await new Promise(s => setTimeout(s, 1100));
    }
    if (titik) {
      // sambungkan ujung jalan ke titik kota agar tidak ada celah
      jalan[k] = [KOORDINAT[a], ...titik, KOORDINAT[b]];
      // label bobot diletakkan di atas jalannya
      labelBobot[k].setLatLng(titik[Math.floor(titik.length / 2)]);
      garis[k].setLatLngs(jalan[k]).setStyle({ dashArray: null });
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
