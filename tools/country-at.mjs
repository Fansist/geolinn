// Which of today's countries a map point lies in, from Natural Earth's country
// borders: for battles Wikidata places on the map but not in a country.
//   const countryAt = loadCountryAt('ne_10m_admin_0_countries.geojson');
//   countryAt(lon, lat) -> 'GR' | null
// A point at sea (a naval battle) takes the nearest country within about 100 km.

import fs from 'node:fs';

export function loadCountryAt(file) {
  const geo = JSON.parse(fs.readFileSync(file, 'utf8'));
  const shapes = [];
  for (const f of geo.features) {
    const p = f.properties;
    const cc = [p.ISO_A2_EH, p.ISO_A2, p.WB_A2].find((c) => c && c !== '-99');
    if (!cc || !f.geometry) continue;
    const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates : [];
    for (const rings of polys) {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const [x, y] of rings[0]) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
      shapes.push({ cc, rings, box: [x0, y0, x1, y1] });
    }
  }
  const inRing = (ring, x, y) => {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i];
      const [xj, yj] = ring[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  };
  const REACH = 1; // degrees, about 100 km
  return function countryAt(lon, lat) {
    for (const s of shapes) {
      const [x0, y0, x1, y1] = s.box;
      if (lon < x0 || lon > x1 || lat < y0 || lat > y1) continue;
      if (inRing(s.rings[0], lon, lat) && !s.rings.slice(1).some((h) => inRing(h, lon, lat))) return s.cc;
    }
    const k = Math.cos((lat * Math.PI) / 180);
    let best = null;
    let bestD = REACH * REACH;
    for (const s of shapes) {
      const [x0, y0, x1, y1] = s.box;
      if (lon < x0 - REACH / k || lon > x1 + REACH / k || lat < y0 - REACH || lat > y1 + REACH) continue;
      for (const [x, y] of s.rings[0]) {
        const d = ((x - lon) * k) ** 2 + (y - lat) ** 2;
        if (d < bestD) {
          bestD = d;
          best = s.cc;
        }
      }
    }
    return best;
  };
}
