import { writeFile } from 'node:fs/promises'

// Optional named lookups: one request at a time, with a two-second interval.
const names = ['Hòn Khô', 'Cù Lao Xanh', 'Trung tâm Khám phá Khoa học', 'Bãi Xếp', 'Cầu Thị Nại', 'Đồi cát Phương Mai', 'Mộ Hàn Mặc Tử']
const responses = []
const elements = []
for (const name of names) {
  const url = new URL('https://nominatim.openstreetmap.org/search')
  url.search = new URLSearchParams({ q: name, format: 'jsonv2', viewbox: '109.08,13.96,109.41,13.57', bounded: '1', limit: '1', 'accept-language': 'vi' })
  const res = await fetch(url, { headers: { 'User-Agent': 'QuyNhonDiChoi/1.0 (github.com/shirmtry/quynhon-di-choi)' }, signal: AbortSignal.timeout(20000) })
  if (!res.ok) throw new Error(`Nominatim HTTP ${res.status}; retain the existing snapshot`)
  const data = await res.json()
  responses.push({ name, data })
  const match = data[0]
  if (match) elements.push({ type: match.osm_type, id: match.osm_id, lat: Number(match.lat), lon: Number(match.lon), tags: { name: match.name || name }, geocoder: 'Nominatim', displayName: match.display_name })
  console.log(name, match ? `${match.osm_type}/${match.osm_id} ${match.lat},${match.lon}` : 'No match; retain a labeled approximate point')
  await new Promise(resolve => setTimeout(resolve, 2000))
}
await writeFile('data/raw/osm-extra.json', JSON.stringify({ fetchedAt: new Date().toISOString(), source: 'https://nominatim.openstreetmap.org/', attribution: '© OpenStreetMap contributors', license: 'ODbL-1.0', elements, responses }, null, 2))
