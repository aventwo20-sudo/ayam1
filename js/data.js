// Data sisi: [kota asal, kota tujuan, jarak (km)]
const DATA_JALUR = [
  ['Jakarta', 'Bandung', 158],
  ['Bandung', 'Cirebon', 137],
  ['Bandung', 'Yogyakarta', 478],
  ['Cirebon', 'Semarang', 228],
  ['Yogyakarta', 'Semarang', 145],
  ['Yogyakarta', 'Solo', 71],
  ['Solo', 'Semarang', 107],
  ['Semarang', 'Surabaya', 351],
  ['Solo', 'Malang', 327],
  ['Malang', 'Surabaya', 95],
  ['Jakarta', 'Bogor', 62],
  ['Bogor', 'Bandung', 173],
  ['Jakarta', 'Cirebon', 223],
  ['Cirebon', 'Yogyakarta', 346],
  ['Cirebon', 'Tegal', 70],
  ['Tegal', 'Semarang', 157],
  ['Yogyakarta', 'Purwokerto', 166],
  ['Solo', 'Madiun', 113],
  ['Madiun', 'Surabaya', 165],
  ['Madiun', 'Kediri', 94],
  ['Kediri', 'Malang', 105],
  ['Bandung', 'Tasikmalaya', 110],
  ['Bogor', 'Sukabumi', 60],
  ['Tegal', 'Pekalongan', 66],
  ['Pekalongan', 'Semarang', 92],
  ['Yogyakarta', 'Magelang', 44],
  ['Magelang', 'Semarang', 84],
  ['Surabaya', 'Probolinggo', 107],
  ['Probolinggo', 'Jember', 96],
  ['Jember', 'Banyuwangi', 103],
  ['Sukabumi', 'Bandung', 94],
  ['Tasikmalaya', 'Purwokerto', 142],
  ['Banyuwangi', 'Malang', 305],
  ['Solo', 'Magelang', 84],
  ['Banyuwangi', 'Probolinggo', 198],
  // jalur tambahan (jarak jalan perkiraan)
  ['Jember', 'Malang', 153]
];

// Tetap digambar di peta, tetapi tidak dipakai rute Hamilton karena jalannya
// melintasi / memutar lewat kota lain (nama urut abjad)
const TIDAK_LANGSUNG = [
  'Cirebon|Yogyakarta', 'Bandung|Yogyakarta', 'Cirebon|Semarang', 'Semarang|Tegal',
  'Semarang|Yogyakarta', 'Malang|Solo', 'Banyuwangi|Malang'
];
