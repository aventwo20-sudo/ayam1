// Tampilan graf (SVG): simpul = kota, sisi = jalur, posisi mengikuti letak geografis.
const posisi = n => [(KOORDINAT[n][1] - 106.5) * 180, (-KOORDINAT[n][0] - 5.9) * 420];

function gambarSVG(sisi, rute, n, sirkuit) {
  const garisSVG = (a, b, kelas) => {
    const [x1, y1] = posisi(a), [x2, y2] = posisi(b);
    // Malang - Banyuwangi dilengkungkan agar tidak menimpa Jember
    const lengkung = [a, b].sort().join('|') === 'Banyuwangi|Malang' ? 130 : 0;
    return `<path class="${kelas}" d="M${x1} ${y1} Q${(x1 + x2) / 2} ${(y1 + y2) / 2 + lengkung} ${x2} ${y2}"/>`;
  };
  let isi = sisi.map(s => garisSVG(s.asal, s.tujuan, 'g-sisi')).join('');
  for (let i = 0; i < n; i++) {
    const penutup = sirkuit && i === rute.length - 2;
    isi += garisSVG(rute[i], rute[i + 1], penutup ? 'g-tutup' : 'g-rute');
  }
  isi += sisi.map(s => {
    const [x1, y1] = posisi(s.asal), [x2, y2] = posisi(s.tujuan);
    const turun = [s.asal, s.tujuan].sort().join('|') === 'Banyuwangi|Malang' ? 65 : 0;
    return `<text class="g-bobot" x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 + turun}">${s.jarak} km</text>`;
  }).join('');
  isi += Object.keys(KOORDINAT).map(k => {
    const [x, y] = posisi(k);
    const r = rute && rute[n] === k ? 11 : 7;
    return `<circle class="g-simpul" cx="${x}" cy="${y}" r="${r}"/><text class="g-nama" x="${x}" y="${y - 12}">${k}</text>`;
  }).join('');
  document.getElementById('svgGraf').innerHTML = isi;
}

// Zoom dengan roda mouse, geser dengan drag
function pasangZoom(svg) {
  const v = [0, 0, 1500, 1040];
  const set = () => svg.setAttribute('viewBox', v.join(' '));
  svg.addEventListener('wheel', e => {
    e.preventDefault();
    const f = e.deltaY > 0 ? 1.15 : 1 / 1.15;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    v[0] = p.x - (p.x - v[0]) * f;
    v[1] = p.y - (p.y - v[1]) * f;
    v[2] *= f;
    v[3] *= f;
    set();
  }, { passive: false });
  svg.addEventListener('pointermove', e => {
    if (!e.buttons) return;
    const skala = svg.getScreenCTM().a;
    v[0] -= e.movementX / skala;
    v[1] -= e.movementY / skala;
    set();
  });
  set();
}
