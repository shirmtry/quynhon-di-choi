import { mkdir, writeFile } from 'node:fs/promises'

// Quy Nhơn and the nearby coastal islands; deliberately not an administrative boundary.
export const bbox = [13.57, 109.08, 13.96, 109.41]
const query = `[out:json][timeout:100];(
  nwr["amenity"~"^(restaurant|cafe|fast_food|food_court|ice_cream|bar|pub|cinema|theatre|nightclub|marketplace)$"]["name"](${bbox});
  nwr["tourism"~"^(attraction|viewpoint|museum|gallery|theme_park|zoo|picnic_site|artwork)$"]["name"](${bbox});
  nwr["leisure"~"^(park|water_park|amusement_arcade|bowling_alley|sports_centre|swimming_pool|recreation_ground)$"]["name"](${bbox});
  nwr["natural"="beach"]["name"](${bbox});
  nwr["historic"~"^(monument|memorial|ruins|archaeological_site)$"]["name"](${bbox});
);out center body;`
const endpoints = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter']
await mkdir('data/raw', { recursive: true })
let success = false
for (const endpoint of endpoints) {
  try {
    const res = await fetch(endpoint, { method: 'POST', body: new URLSearchParams({ data: query }), headers: { 'User-Agent': 'QuyNhonDiChoi/1.0 (public travel directory; github.com/shirmtry/quynhon-di-choi)' }, signal: AbortSignal.timeout(140000) })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = await res.json()
    if (!Array.isArray(data.elements) || data.remark) throw new Error(data.remark || 'Invalid Overpass result')
    const result = { fetchedAt: new Date().toISOString(), endpoint, bbox, query, license: 'ODbL-1.0', attribution: '© OpenStreetMap contributors', ...data }
    await writeFile('data/raw/osm.json', JSON.stringify(result, null, 2))
    console.log(`Saved ${data.elements.length} OSM objects from ${endpoint}`)
    success = true
    break
  } catch (error) { console.error(`${endpoint}: ${error.message}`) }
}
if (!success) process.exitCode = 1
