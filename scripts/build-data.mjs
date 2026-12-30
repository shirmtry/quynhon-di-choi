import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { guides, extraGuides } from '../data/guides.mjs'
const raw = JSON.parse(await readFile('data/raw/osm.json', 'utf8'))
let extra = { elements: [] }
try { extra = JSON.parse(await readFile('data/raw/osm-extra.json', 'utf8')) } catch {}
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replaceAll('đ', 'd').toLowerCase().replace(/[^a-z0-9]/g, '')
const excluded = new Map([
  ['node/667953368', 'Ngã ba giao thông được gắn nhầm là điểm du lịch'],
  ['node/4472649089', 'Tên Đầm Ô Loan không khớp vị trí địa lý trong vùng quét'],
  ['node/4464533796', 'Khu nghỉ dưỡng được gắn là tác phẩm nghệ thuật'],
  ['node/4464534290', 'Nhãn bãi biển được gắn nhầm là tác phẩm nghệ thuật'],
  ['node/5116739422', 'Nhãn quảng cáo dịch vụ, không phải tác phẩm nghệ thuật'],
  ['node/5116739423', 'Nhãn quảng cáo dịch vụ, không phải tác phẩm nghệ thuật'],
  ['node/5116744021', 'Nhãn quảng cáo dịch vụ, không phải tác phẩm nghệ thuật'],
  ['node/5202436724', 'Tên đảo được gắn nhầm là tác phẩm nghệ thuật'],
  ['node/5336414623', 'Nghĩa trang, ngoài phạm vi danh bạ ăn chơi'],
  ['node/11387521567', 'Nghĩa trang, ngoài phạm vi danh bạ ăn chơi'],
  ['node/6445883794', 'Tên nhãn không đủ tin cậy để đưa vào danh bạ'],
  ['way/1572277066', 'Khuôn viên đang xây dựng'],
  ['node/6009127188', 'Trùng quán Món Quê ở gần, giữ bản ghi có tên đầy đủ'],
  ['node/1636139793', 'Trùng điểm làng Quy Hòa, giữ một điểm đại diện'],
  ['node/5475266321', 'Trùng Quy Nhon Sports Bar gần đó'],
  ['node/14500699369', 'Trùng khu di tích Tháp Bánh Ít, giữ đa giác khu di tích'],
])
const zoneFor = (lat, lon) => {
  if (lat < 13.68 && lon > 109.32) return 'Cù Lao Xanh'
  if (lat > 13.84 && lon > 109.26) return 'Nhơn Lý · Kỳ Co'
  if (lat > 13.72 && lon > 109.26) return 'Nhơn Hải · Phương Mai'
  if (lat < 13.7) return 'Bãi Xếp · Phía nam'
  if (lat < 13.75 && lon > 109.19) return 'Ghềnh Ráng · Quy Hòa'
  if (lat < 13.8 && lon > 109.19) return 'Trung tâm Quy Nhơn'
  return 'Vùng lân cận Quy Nhơn'
}
const categoryFor = t => {
  if (['bar', 'pub', 'nightclub'].includes(t.amenity)) return 'dem'
  if (t.amenity === 'cafe' || t.amenity === 'ice_cream') return 'ca-phe'
  if (['restaurant', 'fast_food', 'food_court', 'marketplace'].includes(t.amenity)) return 'an-uong'
  if (t.natural === 'beach' || t.natural === 'island' || t.tourism === 'viewpoint' || t.tourism === 'picnic_site') return 'bien-dao'
  if (t.historic || ['museum', 'gallery', 'artwork'].includes(t.tourism) || t.amenity === 'place_of_worship') return 'van-hoa'
  return 'vui-choi'
}
const defaults = {
  'an-uong': ['Quán ăn hoặc chợ được cộng đồng ghi nhận trên bản đồ. Xem vị trí và kiểm tra thực đơn, giá tại điểm trước khi ghé.', ['Ăn uống', 'Khám phá địa phương']],
  'ca-phe': ['Một điểm đồ uống trên bản đồ cộng đồng. Lưu lại để chọn chỗ nghỉ chân phù hợp với hành trình của bạn.', ['Cà phê', 'Nghỉ chân']],
  'dem': ['Điểm đồ uống hoặc giải trí buổi tối do cộng đồng ghi nhận. Kiểm tra tình trạng hoạt động và quy định tại điểm trước khi đến.', ['Buổi tối', 'Đồ uống']],
  'bien-dao': ['Một điểm cảnh quan trên bản đồ cộng đồng. Xem vị trí để cân nhắc thêm vào hành trình khám phá Quy Nhơn.', ['Ngắm cảnh', 'Khám phá']],
  'van-hoa': ['Một điểm văn hóa trên bản đồ cộng đồng. Kiểm tra lối tiếp cận và thời gian tham quan với đơn vị quản lý trước khi đến.', ['Văn hóa', 'Tham quan']],
  'vui-choi': ['Một điểm vui chơi hoặc không gian công cộng được ghi nhận trên bản đồ. Kiểm tra dịch vụ và lịch hoạt động trước khi ghé.', ['Vui chơi', 'Khám phá']],
}
const elements = new Map(raw.elements.map(x => [`${x.type}/${x.id}`, x]))
const result = []
const audit = []
for (const e of raw.elements) {
  const osm = `${e.type}/${e.id}`
  const t = e.tags
  const excludeReason = excluded.get(osm) || (t.access === 'private' ? 'Điểm có quyền truy cập riêng tư' : null)
  if (excludeReason) { audit.push({ osm, name: t.name, reason: excludeReason }); continue }
  const lat = e.lat ?? e.center?.lat
  const lon = e.lon ?? e.center?.lon
  if (!lat || !lon) throw new Error(`Missing coordinates ${osm}`)
  const guide = guides.find(x => x.osm === osm)
  const category = guide?.category || categoryFor(t)
  const duplicate = result.find(x => norm(x.name) === norm(t.name) && Math.hypot(x.lat - lat, x.lon - lon) < 0.0008)
  if (duplicate && !guide) { audit.push({ osm, name: t.name, reason: `Trùng bản ghi gần ${duplicate.id}` }); continue }
  const website = t.website || t['contact:website']
  result.push({ id: guide?.id || `osm-${e.type}-${e.id}`, osm, name: guide?.name || t['name:vi'] || t.name, category, lat, lon, zone: zoneFor(lat, lon), description: guide?.description || defaults[category][0], tags: guide?.tags || defaults[category][1], duration: guide?.duration || 'Tự sắp xếp', tip: guide?.tip || 'Dữ liệu cộng đồng chưa xác nhận tình trạng hoạt động. Hỏi tại điểm để biết giá và giờ mở cửa hiện tại.', photo: guide?.photo || null, photoNote: guide?.photoNote || null, rank: guide?.rank || 100, curated: Boolean(guide), source: `https://www.openstreetmap.org/${osm}`, guideSource: guide?.source || null, address: [t['addr:housenumber'], t['addr:street']].filter(Boolean).join(' ') || null, openingHours: t.opening_hours || null, website: website && /^https?:\/\//.test(website) ? website : null, phone: t['contact:phone'] || t.phone || null, cuisine: t.cuisine || null, approximate: e.type !== 'node' })
}
for (const guide of [...guides.filter(g => !g.osm), ...extraGuides]) {
  const match = extra.elements.find(e => guide.match?.test(e.tags?.name || ''))
  const lat = match?.lat ?? match?.center?.lat ?? guide.lat
  const lon = match?.lon ?? match?.center?.lon ?? guide.lon
  const osm = match ? `${match.type}/${match.id}` : null
  result.push({ id: guide.id, osm, name: guide.name, category: guide.category, lat, lon, zone: zoneFor(lat, lon), description: guide.description, tags: guide.tags, duration: guide.duration, tip: guide.tip, photo: guide.photo || null, photoNote: guide.photoNote || null, rank: guide.rank, curated: true, source: osm ? `https://www.openstreetmap.org/${osm}` : guide.source, guideSource: guide.source, address: null, openingHours: null, website: guide.id === 'explorascience' ? 'https://explorascience.vn/' : null, phone: null, cuisine: null, approximate: !match || match.type !== 'node' })
}
result.sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name, 'vi'))
await mkdir('src/data', { recursive: true })
await writeFile('src/data/places.json', JSON.stringify(result, null, 2))
await writeFile('data/audit.json', JSON.stringify(audit, null, 2))
const report = { fetchedAt: raw.fetchedAt, builtAt: new Date().toISOString(), bbox: raw.bbox, rawCount: raw.elements.length, excludedCount: audit.length, supplementalCount: guides.filter(g => !g.osm).length + extraGuides.length, publishedCount: result.length, curatedCount: result.filter(p => p.curated).length, photosCount: JSON.parse(await readFile('src/data/photos.json', 'utf8')).length, categories: Object.fromEntries([...new Set(result.map(p => p.category))].map(c => [c, result.filter(p => p.category === c).length])), coverage: 'Vùng tọa độ 13.57–13.96°B, 109.08–109.41°Đ; gồm Quy Nhơn, một phần vùng lân cận, Nhơn Lý, Nhơn Hải và Cù Lao Xanh. Không phải ranh giới hành chính.', completeness: 'Quét toàn bộ bản ghi có tên theo các nhóm amenity, tourism, leisure, natural và historic đã công bố trong truy vấn. Không phải mọi cơ sở ngoài đời đều đã được lập bản đồ. Chưa xác minh tại chỗ; giá và tình trạng hoạt động cần kiểm tra trực tiếp.', attribution: '© OpenStreetMap contributors · ODbL 1.0', licenseUrl: 'https://www.openstreetmap.org/copyright' }
await writeFile('src/data/report.json', JSON.stringify(report, null, 2))
console.log(JSON.stringify(report, null, 2))
