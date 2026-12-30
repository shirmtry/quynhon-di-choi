import { readFile, access } from 'node:fs/promises'
import assert from 'node:assert/strict'
const places = JSON.parse(await readFile('src/data/places.json', 'utf8'))
const photos = JSON.parse(await readFile('src/data/photos.json', 'utf8'))
const report = JSON.parse(await readFile('src/data/report.json', 'utf8'))
assert.equal(new Set(places.map(p => p.id)).size, places.length, 'Unique place IDs')
assert.equal(report.publishedCount, places.length, 'Published count')
assert.equal(report.rawCount - report.excludedCount + report.supplementalCount, places.length, 'Scan audit accounting')
for (const p of places) {
  assert(p.lat >= 13.57 && p.lat <= 13.96 && p.lon >= 109.08 && p.lon <= 109.41, `Coordinates: ${p.id}`)
  assert(p.name && p.source?.startsWith('https://') && p.description && p.category, `Required data: ${p.id}`)
  assert(!p.photo || photos.some(x => x.id === p.photo), `Photo reference: ${p.id}`)
}
for (const p of photos) {
  assert(p.artist && p.license && p.source && p.licenseUrl, `Attribution: ${p.id}`)
  await access(`public/${p.src}`)
}
console.log(`Validated ${places.length} places, ${photos.length} attributed photos, scan accounting and geographic bounds.`)
