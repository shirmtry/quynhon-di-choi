import { mkdir, readFile, writeFile, access } from 'node:fs/promises'

const selections = [
  ['ky-co', 'Ky Co beach, Quy Nhon city, Binh Dinh province, Vietnam.jpg', 'Bãi biển Kỳ Co'],
  ['eo-gio', 'Eo Gió - Nhơn Lý.jpg', 'Eo Gió, Nhơn Lý'],
  ['quynhon', 'Quy Nhon Beach Promenade.jpg', 'Đường ven biển Quy Nhơn'],
  ['queen-beach', "Queen's beach, Quy Nhon city, Binh Dinh province, Vietnam.jpg", 'Bãi tắm Hoàng Hậu, Ghềnh Ráng'],
  ['cu-lao-xanh', 'Cu Lao Xanh (Green Island) in Quy Nhon city (31334676355).jpg', 'Cù Lao Xanh'],
  ['nhon-hai', 'Nhơn Hải, Quy Nhơn - 33275233023.jpg', 'Làng chài Nhơn Hải'],
  ['nhon-ly', 'Nhơn Lý, Quy Nhơn - 33869263562.jpg', 'Làng chài Nhơn Lý'],
  ['night-market', 'Night market in Qui Nhon Vietnam.JPG', 'Chợ đêm tại Quy Nhơn (ảnh tư liệu)'],
  ['city', 'Quy Nhon city from above.jpg', 'Toàn cảnh Quy Nhơn'],
  ['ghenh-rang', 'Bãi Đá Trứng.jpg', 'Bãi Đá Trứng, Ghềnh Ráng'],
  ['han-mac-tu', 'MoHanMacTu.jpg', 'Mộ Hàn Mặc Tử'],
  ['merryland', 'MerryLand Quy Nhơn.jpg', 'MerryLand Quy Nhơn (ảnh tư liệu)'],
  ['ban-dao', 'Bán đảo Phương Mai.jpg', 'Bán đảo Phương Mai'],
  ['banh-xeo', 'Bánh xèo 1.jpg', 'Bánh xèo · ảnh món ăn minh họa, không phải ảnh một quán tại Quy Nhơn'],
  ['banh-hoi', 'Banh-hoi-1500px.jpg', 'Bánh hỏi · ảnh món ăn minh họa, không phải ảnh một quán tại Quy Nhơn'],
  ['bun-cha-ca', 'Bun cha ca.jpg', 'Bún chả cá · ảnh món ăn minh họa, không phải ảnh một quán tại Quy Nhơn'],
]
const strip = (s = '') => s.replace(/<[^>]*>/g, '').replaceAll('&amp;', '&').replaceAll('&#039;', "'").replaceAll('&quot;', '"').replace(/\s+/g, ' ').trim()
await mkdir('public/images', { recursive: true })
await mkdir('src/data', { recursive: true })
let old = []
try { old = JSON.parse(await readFile('src/data/photos.json', 'utf8')) } catch {}
const cachedPages = []
for (const path of ['commons-quynhon', 'commons-banh-xeo', 'commons-banh-hoi', 'commons-bun-cha-ca']) {
  try { const d = JSON.parse(await readFile(`data/raw/${path}.json`, 'utf8')); cachedPages.push(...Object.values(d.query?.pages || {})) } catch {}
}
const photos = []
const verifiedArtists = { 'han-mac-tu': 'Lê Thy' } // Author credit on the original Commons file page.
for (const [id, title, caption] of selections) {
  const existing = old.find(p => p.id === id)
  if (existing && existing.title === title) {
    try { await access(`public/${existing.src}`); photos.push({ ...existing, artist: existing.artist || verifiedArtists[id] || '' }); console.log(`Cached ${id}`); continue } catch {}
  }
  const url = new URL('https://commons.wikimedia.org/w/api.php')
  url.search = new URLSearchParams({ action: 'query', format: 'json', titles: `File:${title}`, prop: 'imageinfo', iiprop: 'url|extmetadata|size', iiurlwidth: id === 'ky-co' ? '1920' : '1200' })
  try {
    let info = cachedPages.find(p => p.title === `File:${title}`)?.imageinfo?.[0]
    if (!info) {
      await new Promise(resolve => setTimeout(resolve, 2500))
      const res = await fetch(url, { signal: AbortSignal.timeout(30000) })
      if (!res.ok) throw new Error(`Metadata HTTP ${res.status}`)
      const data = await res.json()
      info = Object.values(data.query.pages)[0]?.imageinfo?.[0]
    }
    if (!info) throw new Error('Missing file metadata')
    const meta = info.extmetadata
    const license = strip(meta.LicenseShortName?.value)
    if (!/^(CC BY|CC0|Public domain|PDM)/.test(license)) throw new Error(`Unsupported license: ${license}`)
    const imageUrl = info.thumburl || info.url
    const res = await fetch(imageUrl, { headers: { 'User-Agent': 'QuyNhonDiChoi/1.0 (github.com/shirmtry/quynhon-di-choi)' }, signal: AbortSignal.timeout(60000) })
    if (!res.ok) throw new Error(`Image HTTP ${res.status}`)
    const buffer = Buffer.from(await res.arrayBuffer())
    if (buffer.length < 1500 || !res.headers.get('content-type')?.startsWith('image/')) throw new Error('Invalid image')
    const src = `images/${id}.jpg`
    await writeFile(`public/${src}`, buffer)
    photos.push({ id, src, caption, title, artist: strip(meta.Artist?.value) || verifiedArtists[id] || '', credit: strip(meta.Credit?.value), license, licenseUrl: meta.LicenseUrl?.value || 'https://commons.wikimedia.org/wiki/Commons:Licensing', source: info.descriptionurl, originalUrl: info.url, downloadedUrl: imageUrl, width: info.thumbwidth || info.width, height: info.thumbheight || info.height, modifications: 'Bản thu nhỏ từ Wikimedia Commons; hiển thị cắt khung bằng CSS, không sửa nội dung ảnh.', fetchedAt: new Date().toISOString() })
    console.log(`Saved ${id}: ${buffer.length} bytes, ${license}`)
  } catch (error) { console.error(`${id}: ${error.message}`) }
  await writeFile('src/data/photos.json', JSON.stringify(photos, null, 2))
}
await writeFile('src/data/photos.json', JSON.stringify(photos, null, 2))
if (photos.length < 12) process.exitCode = 1
