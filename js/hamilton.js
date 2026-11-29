// Logika graf: baca CSV, cari lintasan/sirkuit Hamilton, hitung bobot.

function bacaCSV(teks) {
  const baris = teks.trim().split(/\r?\n/).slice(1);
  return baris.filter(b => b.trim()).map(b => {
    const k = b.split(',').map(s => s.trim());
    // kolom ke-4 = "jarak dipakai (km)"
    return { asal: k[0], tujuan: k[1], jarak: Number(k[3]) };
  });
}

// Graf tak berarah: graf[kota] = Map(tetangga -> jarak)
function buatGraf(sisi) {
  const graf = {};
  sisi.forEach(({ asal, tujuan, jarak }) => {
    (graf[asal] ||= new Map()).set(tujuan, jarak);
    (graf[tujuan] ||= new Map()).set(asal, jarak);
  });
  return graf;
}

function hitungBobot(graf, rute) {
  let total = 0;
  for (let i = 0; i < rute.length - 1; i++) total += graf[rute[i]].get(rute[i + 1]);
  return total;
}

// Backtracking (DFS): mencoba SEMUA kemungkinan dari titik awal.
// Lintasan = setiap kota dikunjungi tepat satu kali.
// Sirkuit  = lintasan yang ujungnya bisa kembali ke titik awal.
function cariHamilton(graf, awal) {
  const jumlah = Object.keys(graf).length;
  const dikunjungi = new Set([awal]);
  const rute = [awal];
  const lintasan = [];
  const sirkuit = [];

  (function telusuri(kota) {
    if (rute.length === jumlah) {
      lintasan.push({ rute: [...rute], bobot: hitungBobot(graf, rute) });
      if (graf[kota].has(awal)) {
        const tutup = [...rute, awal];
        sirkuit.push({ rute: tutup, bobot: hitungBobot(graf, tutup) });
      }
      return;
    }
    for (const tetangga of graf[kota].keys()) {
      if (dikunjungi.has(tetangga)) continue;
      dikunjungi.add(tetangga);
      rute.push(tetangga);
      telusuri(tetangga);
      rute.pop();
      dikunjungi.delete(tetangga);
    }
  })(awal);

  const urut = (a, b) => a.bobot - b.bobot;
  return { lintasan: lintasan.sort(urut), sirkuit: sirkuit.sort(urut) };
}

if (typeof module !== 'undefined') module.exports = { bacaCSV, buatGraf, hitungBobot, cariHamilton };
