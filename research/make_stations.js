// Small per-station summary for the map and the city list, from app/data/replay.js. 2 days ahead.
// Run: node research/make_stations.js
const fs = require('fs'), path = require('path'), A = path.join(__dirname, '../app/data/');
global.window = {}; require(A + 'replay.js');
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const out = window.SIMMMER_REPLAY.stations.map(s => {
  const [pub, cor] = s.f[2], days = s.obs.map((_, i) => i).filter(i => s.obs[i] != null && pub[i] != null && cor[i] != null);
  const err = f => +mean(days.map(i => Math.abs(f[i] - s.obs[i]))).toFixed(3);
  return { id: s.id, name: s.name, lat: s.lat, lon: s.lon, pub: err(pub), cor: err(cor) };
});
fs.writeFileSync(A + 'stations.js', 'window.SIMMMER_STATIONS=' + JSON.stringify(out) + ';\n');
console.log(out.length, 'stations,', out.filter(s => s.cor < s.pub).length, 'closer');
