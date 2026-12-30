import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { ArrowDown, ArrowDownLeft, ArrowDownRight, ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight, Bookmark, Camera, Check, ChevronDown, Clock3, Code2, Compass, Download, ExternalLink, Heart, Info, Layers3, LayoutGrid, LocateFixed, Map, MapPin, Menu, Plus, Route, Search, Share2, SlidersHorizontal, Sparkles, Sun, Trash2, Waves, X } from 'lucide-react'
import { asset, cat, categories, directions, normalize, photoFor, photos, places, presets } from './catalog'
import report from './data/report.json'
import type { Photo, Place } from './types'

const DiscoveryMap = lazy(() => import('./DiscoveryMap'))
const validIds = new Set(places.map(p => p.id))
const zones = [...new Set(places.map(p => p.zone))].sort((a, b) => a.localeCompare(b, 'vi'))
const params = new URLSearchParams(window.location.search)

function useStoredIds(key: string, initial?: string[]) {
  const [ids, setIds] = useState<string[]>(() => {
    if (initial?.length) return [...new Set(initial.filter(id => validIds.has(id)))]
    try {
      const parsed: unknown = JSON.parse(localStorage.getItem(key) || '[]')
      return Array.isArray(parsed) ? [...new Set(parsed.filter((id): id is string => typeof id === 'string' && validIds.has(id)))] : []
    } catch { return [] }
  })
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(ids)) } catch { /* Read-only storage still permits an in-session itinerary. */ } }, [ids, key])
  return [ids, setIds] as const
}

function distance(a: [number, number], p: Place) {
  const rad = Math.PI / 180
  const dLat = (p.lat - a[0]) * rad
  const dLon = (p.lon - a[1]) * rad
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(p.lat * rad) * Math.sin(dLon / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
}

type ModalState = { kind: 'place'; id: string } | { kind: 'photo'; id: string } | { kind: 'sources' } | { kind: 'plan' } | null

function Modal({ children, onClose, label, wide = false }: { children: ReactNode; onClose: () => void; label: string; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    const previous = document.body.style.overflow
    dialog.showModal()
    document.body.style.overflow = 'hidden'
    const cancel = (event: Event) => { event.preventDefault(); onClose() }
    dialog.addEventListener('cancel', cancel)
    return () => { document.body.style.overflow = previous; dialog.removeEventListener('cancel', cancel); dialog.close() }
  }, [onClose])
  return <dialog ref={ref} className={`modal ${wide ? 'modal-wide' : ''}`} aria-label={label} onClick={e => { if (e.target === e.currentTarget) onClose() }}>
    <button type="button" className="icon-button modal-close" aria-label="Đóng" onClick={onClose}><X size={22} /></button>
    {children}
  </dialog>
}

function PlaceCard({ place, saved, onSave, onOpen, index, from }: { place: Place; saved: boolean; onSave: () => void; onOpen: () => void; index: number; from: [number, number] | null }) {
  const photo = photoFor(place.photo)
  const category = cat(place.category)
  const Icon = category.icon
  return <article className="place-card" style={{ animationDelay: `${Math.min(index, 11) * 35}ms` }}>
    <div className={`card-visual ${photo ? '' : 'card-illustration'}`} style={{ '--category-color': category.color } as CSSProperties}>
      <button type="button" className="card-image-button" aria-label={`Xem ${place.name}`} onClick={onOpen}>
        {photo ? <img src={asset(photo.src)} alt={photo.caption} loading="lazy" width={photo.width} height={photo.height} /> : <div className="place-art"><span className="art-ring ring-one" /><span className="art-ring ring-two" /><Icon size={49} strokeWidth={1.25} /><span className="art-location"><MapPin size={12} /> QUY NHƠN & VÙNG LÂN CẬN</span></div>}
      </button>
      <span className="card-category"><Icon size={13} />{category.label}</span>
      <button type="button" className={`save-button ${saved ? 'is-saved' : ''}`} aria-label={`${saved ? 'Bỏ lưu' : 'Lưu'} ${place.name}`} aria-pressed={saved} onClick={onSave}><Heart size={18} fill={saved ? 'currentColor' : 'none'} /></button>
      {photo && <span className="photo-mark" title={place.photoNote || photo.caption}><Camera size={12} />{place.photoNote ? 'Ảnh khu vực' : 'Ảnh có nguồn'}</span>}
    </div>
    <div className="card-body">
      <div className="card-zone"><MapPin size={12} /><span>{place.zone}</span></div>
      <button type="button" className="card-title" onClick={onOpen}>{place.name}<ArrowUpRight size={18} /></button>
      <p className="card-description">{place.description}</p>
      <div className="card-meta"><span><Clock3 size={13} />{place.duration}</span><span>{from ? `${distance(from, place).toFixed(1)} km đường chim bay` : place.curated ? 'Có gợi ý khám phá' : 'Bản đồ cộng đồng'}</span></div>
    </div>
  </article>
}

export default function App() {
  const [query, setQuery] = useState(params.get('q') || '')
  const [category, setCategory] = useState(categories.some(c => c.id === params.get('c')) ? params.get('c')! : 'all')
  const [zone, setZone] = useState(zones.includes(params.get('zone') || '') ? params.get('zone')! : 'all')
  const [sort, setSort] = useState('suggested')
  const [view, setView] = useState<'grid' | 'map'>('grid')
  const [onlySaved, setOnlySaved] = useState(false)
  const [limit, setLimit] = useState(12)
  const [saved, setSaved] = useStoredIds('quynhon:saved:v1')
  const [plan, setPlan] = useStoredIds('quynhon:plan:v1', (params.get('plan') || '').split(',').filter(Boolean))
  const [modal, setModal] = useState<ModalState>(null)
  const [toast, setToast] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const [position, setPosition] = useState<[number, number] | null>(null)
  const [locating, setLocating] = useState(false)
  const closeModal = useRef(() => setModal(null)).current
  const scanDate = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(report.fetchedAt))

  useEffect(() => { if (!toast) return; const timer = window.setTimeout(() => setToast(''), 4500); return () => clearTimeout(timer) }, [toast])
  useEffect(() => setLimit(12), [query, category, zone, onlySaved, sort])
  useEffect(() => {
    const url = new URL(window.location.href)
    for (const [key, value] of [['q', query], ['c', category === 'all' ? '' : category], ['zone', zone === 'all' ? '' : zone]]) value ? url.searchParams.set(key, value) : url.searchParams.delete(key)
    window.history.replaceState(null, '', url)
  }, [query, category, zone])

  const filtered = useMemo(() => {
    const words = normalize(query.trim()).split(/\s+/).filter(Boolean)
    const list = places.filter(p => (!onlySaved || saved.includes(p.id)) && (category === 'all' || p.category === category) && (zone === 'all' || p.zone === zone) && words.every(w => normalize([p.name, p.zone, ...p.tags, p.cuisine || '', p.address || ''].join(' ')).includes(w)))
    if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name, 'vi'))
    if (sort === 'distance' && position) list.sort((a, b) => distance(position, a) - distance(position, b))
    return list
  }, [query, category, zone, onlySaved, saved, sort, position])
  const plannedPlaces = plan.map(id => places.find(p => p.id === id)!).filter(Boolean)
  const selected = modal?.kind === 'place' ? places.find(p => p.id === modal.id) : null
  const selectedPhoto = modal?.kind === 'photo' ? photoFor(modal.id) : null

  const scrollDiscover = () => document.getElementById('kham-pha')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  const toggleSave = (p: Place) => { const exists = saved.includes(p.id); setSaved(ids => exists ? ids.filter(id => id !== p.id) : [...ids, p.id]); setToast(exists ? `Đã bỏ lưu ${p.name}` : `Đã lưu ${p.name} vào bộ sưu tập`) }
  const addToPlan = (p: Place) => { if (plan.includes(p.id)) { setToast('Địa điểm đã có trong lịch trình của bạn'); return } setPlan(ids => [...ids, p.id]); setToast(`Đã thêm ${p.name} vào lịch trình`) }
  const reset = () => { setQuery(''); setCategory('all'); setZone('all'); setOnlySaved(false); setSort('suggested') }
  const showSaved = () => { reset(); setOnlySaved(true); setMenuOpen(false); scrollDiscover() }
  const loadPreset = (stops: string[]) => { setPlan(ids => [...new Set([...ids, ...stops])]); setModal({ kind: 'plan' }); setToast('Đã thêm các điểm gợi ý vào lịch trình của bạn') }
  const moveStop = (index: number, direction: number) => setPlan(ids => { const next = [...ids]; [next[index], next[index + direction]] = [next[index + direction], next[index]]; return next })
  const downloadPlan = () => {
    const text = ['QUY NHƠN ĐI CHƠI — LỊCH TRÌNH CỦA TÔI', `Tạo ngày ${new Date().toLocaleDateString('vi-VN')}`, '', ...plannedPlaces.flatMap((p, i) => [`${i + 1}. ${p.name}`, `Khu vực: ${p.zone}`, `Thời lượng gợi ý: ${p.duration}`, `Chỉ đường: ${directions(p)}`, `Ghi chú: ${p.tip}`, '']), 'Thứ tự do bạn tự chọn, chưa tối ưu tuyến đường. Kiểm tra giá, giờ và điều kiện hoạt động trước khi đến.', 'https://shirmtry.github.io/quynhon-di-choi/'].join('\n')
    const url = URL.createObjectURL(new Blob(['\ufeff', text], { type: 'text/plain;charset=utf-8' }))
    const a = document.createElement('a'); a.href = url; a.download = 'lich-trinh-quy-nhon.txt'; a.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    setToast('Đã tải lịch trình dạng văn bản')
  }
  const sharePlan = async () => {
    const url = new URL(window.location.href); url.search = ''; url.hash = 'lich-trinh'; url.searchParams.set('plan', plan.join(','))
    try { await navigator.clipboard.writeText(url.toString()); setToast('Đã chép liên kết lịch trình. Gửi cho người bạn đi cùng nhé!') }
    catch { setToast('Trình duyệt chưa cho chép liên kết. Bạn vẫn có thể tải lịch trình.') }
  }
  const locate = () => {
    if (!navigator.geolocation) { setToast('Trình duyệt chưa hỗ trợ định vị'); return }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(p => { setPosition([p.coords.latitude, p.coords.longitude]); setSort('distance'); setLocating(false); setToast('Đã sắp xếp theo khoảng cách đường chim bay từ bạn') }, () => { setLocating(false); setToast('Chưa lấy được vị trí. Bạn có thể lọc theo khu vực.') }, { timeout: 12000, maximumAge: 300000 })
  }

  return <>
    <a className="skip-link" href="#kham-pha">Đến danh sách địa điểm</a>
    <header className="site-header">
      <a className="brand" href="#" aria-label="Quy Nhơn Đi Chơi — trang đầu"><span className="brand-symbol"><Waves size={26} strokeWidth={1.8} /><i /></span><span>quynhơn<span className="brand-sub">đi chơi thôi.</span></span><span className="brand-dot">®</span></a>
      <nav className={menuOpen ? 'main-nav is-open' : 'main-nav'} aria-label="Điều hướng chính">
        <a href="#kham-pha" onClick={() => setMenuOpen(false)}>Khám phá <ChevronDown size={12} /></a>
        <a href="#choi-gi" onClick={() => setMenuOpen(false)}>Chơi gì?</a>
        <a href="#lich-trinh" onClick={() => setMenuOpen(false)}>Lịch trình</a>
        <a href="#goc-anh" onClick={() => setMenuOpen(false)}>Góc ảnh</a>
      </nav>
      <div className="header-actions"><button className="header-saved" onClick={showSaved}><Heart size={17} /><span>Đã lưu</span><b>{saved.length}</b></button><button className="header-plan" onClick={() => setModal({ kind: 'plan' })}><Route size={17} /><span>Lịch của tôi</span>{plan.length > 0 && <b>{plan.length}</b>}</button><button className="icon-button mobile-menu" aria-label={menuOpen ? 'Đóng menu' : 'Mở menu'} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X /> : <Menu />}</button></div>
    </header>

    <main>
      <section className="hero page-width" aria-labelledby="hero-title">
        <div className="hero-copy">
          <div className="eyebrow hero-eyebrow"><span className="live-dot" /> HẸN NHAU Ở PHỐ BIỂN</div>
          <h1 id="hero-title">Một chút nắng.<br />Một trời<br /><em>hẹn vui.</em><span className="hero-sun"><Sun size={53} strokeWidth={1.2} /></span></h1>
          <p>Quy Nhơn có nhiều hơn một bãi biển đẹp.<br className="desktop-break" /> Tìm chỗ ăn ngon, một góc cà phê, hay một<br className="desktop-break" /> cuộc hẹn với biển. Cứ chọn, rồi mình đi.</p>
          <div className="hero-buttons"><a className="button button-primary" href="#kham-pha">Khám phá Quy Nhơn <ArrowUpRight size={19} /></a><a className="hero-secondary" href="#lich-trinh"><Route size={19} /> Lên lịch một ngày</a></div>
          <div className="hero-local"><span className="local-pin"><MapPin size={18} /></span><span>13°46′ B · 109°13′ Đ<small>Một thành phố, thật nhiều điều để yêu.</small></span></div>
        </div>
        <div className="hero-visual">
          <img className="hero-image" src={asset(photoFor('ky-co')!.src)} width={1920} height={1280} alt="Làn nước xanh trong và bãi cát Kỳ Co nhìn từ trên cao" fetchPriority="high" />
          <button className="hero-photo-pill" onClick={() => setModal({ kind: 'photo', id: 'ky-co' })}><Camera size={14} /> Một góc Kỳ Co <ArrowUpRight size={13} /></button>
          <div className="hero-image-caption"><span>01 / KHÁM PHÁ MIỀN BIỂN</span><h2>Chạm vào<br />một miền xanh.</h2><button aria-label="Khám phá Kỳ Co" onClick={() => setModal({ kind: 'place', id: 'ky-co' })}><ArrowUpRight size={26} /></button></div>
          <div className="hero-sticker"><Sun size={23} strokeWidth={1.4} /><span>Biển gọi.<br /><b>Mình đi!</b></span><ArrowDownLeft size={25} /></div>
        </div>
      </section>

      <div className="page-width hero-bottom"><div className="hero-stat"><strong>{places.length}<span>+</span></strong><span>tọa độ trên bản đồ</span></div><div className="hero-stat"><strong>06</strong><span>kiểu đi chơi, đủ mood</span></div><div className="hero-stat"><strong>{photos.length}</strong><span>khung hình có nguồn</span></div><div className="hero-bottom-note"><span>Không cần chờ một dịp đặc biệt.</span><b>Hôm nay cũng là một ngày đẹp để đi. <Sparkles size={15} /></b></div></div>

      <section className="discover-section" id="kham-pha" aria-labelledby="discover-title">
        <div className="page-width">
          <form className="search-bar" role="search" onSubmit={e => { e.preventDefault(); scrollDiscover() }}><label className="search-field"><Search size={22} /><span className="sr-only">Tìm địa điểm</span><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Bạn muốn đi đâu, ăn gì?" type="search" /></label><label className="search-zone"><MapPin size={19} /><span className="sr-only">Lọc theo khu vực</span><select aria-label="Khu vực" value={zone} onChange={e => setZone(e.target.value)}><option value="all">Mọi góc Quy Nhơn</option>{zones.map(z => <option key={z}>{z}</option>)}</select><ChevronDown size={14} /></label><button className="button button-primary" type="submit">Tìm cuộc vui <ArrowRight size={17} /></button></form>
          <div className="category-tabs" role="group" aria-label="Loại địa điểm">{categories.map(c => { const Icon = c.icon; return <button type="button" key={c.id} className={category === c.id ? 'category-tab active' : 'category-tab'} aria-pressed={category === c.id} onClick={() => setCategory(c.id)}><Icon size={19} strokeWidth={1.6} /><span>{c.label}</span><small>{c.id === 'all' ? places.length : places.filter(p => p.category === c.id).length}</small></button> })}</div>
          <div className="section-heading discovery-heading"><div><div className="eyebrow">THEO MỘT CHÚT NGẪU HỨNG</div><h2 id="discover-title">Đi đâu cũng <em>thấy vui.</em></h2><p>{onlySaved ? 'Những tọa độ bạn đã cất riêng cho lần hẹn tới.' : 'Từ những nơi quen tên đến một góc nhỏ chưa từng ghé.'}</p></div><a href="#choi-gi" className="text-link">Chưa biết chơi gì? <ArrowDownRight size={17} /></a></div>
          <div className="results-toolbar"><div className="results-count"><span className="small-line" /> <strong>{filtered.length}</strong> địa điểm{onlySaved && <button className="filter-tag" onClick={() => setOnlySaved(false)}>Đã lưu <X size={12} /></button>}{(query || category !== 'all' || zone !== 'all' || onlySaved) && <button className="reset-filter" onClick={reset}>Xóa bộ lọc</button>}</div><div className="results-controls"><button className={`near-button ${sort === 'distance' ? 'active' : ''}`} onClick={locate} disabled={locating}><LocateFixed size={15} />{locating ? 'Đang định vị…' : 'Gần tôi'}</button><label className="sort-control"><SlidersHorizontal size={14} /><select aria-label="Sắp xếp địa điểm" value={sort} onChange={e => setSort(e.target.value)}><option value="suggested">Gợi ý trước</option><option value="name">Tên A → Z</option>{position && <option value="distance">Khoảng cách</option>}</select></label><div className="view-toggle" role="group" aria-label="Chế độ hiển thị"><button className={view === 'grid' ? 'active' : ''} aria-label="Xem dạng lưới" aria-pressed={view === 'grid'} onClick={() => setView('grid')}><LayoutGrid size={17} /></button><button className={view === 'map' ? 'active' : ''} aria-label="Xem bản đồ" aria-pressed={view === 'map'} onClick={() => setView('map')}><Map size={18} /><span>Bản đồ</span></button></div></div></div>
          {filtered.length === 0 ? <div className="empty-state"><Compass size={45} strokeWidth={1.2} /><h3>Chưa tìm thấy tọa độ này</h3><p>Thử một từ khóa ngắn hơn hoặc chọn khu vực khác nhé.</p><button className="button button-primary" onClick={reset}>Khám phá tất cả <ArrowRight size={16} /></button></div> : view === 'map' ? <Suspense fallback={<div className="map-loading"><Map size={32} /><span>Đang mở bản đồ Quy Nhơn…</span></div>}><DiscoveryMap places={filtered} onSelect={p => setModal({ kind: 'place', id: p.id })} position={position} /></Suspense> : <><div className="places-grid">{filtered.slice(0, limit).map((p, i) => <PlaceCard key={p.id} place={p} saved={saved.includes(p.id)} onSave={() => toggleSave(p)} onOpen={() => setModal({ kind: 'place', id: p.id })} index={i} from={position} />)}</div>{limit < filtered.length && <div className="load-more"><button className="button button-outline" onClick={() => setLimit(l => l + 12)}>Thêm một chút khám phá <Plus size={17} /></button><span>Đang xem {Math.min(limit, filtered.length)} / {filtered.length} địa điểm</span></div>}</>}
          <div className="data-note"><Info size={15} /><span>Quét ngày {scanDate} · Vị trí từ OpenStreetMap và nguồn công khai. Giá, giờ mở cửa cần xác nhận tại điểm.</span><button onClick={() => setModal({ kind: 'sources' })}>Xem nguồn <ArrowUpRight size={13} /></button></div>
        </div>
      </section>

      <section className="mood-section page-width" id="choi-gi" aria-labelledby="mood-title"><div className="mood-intro"><span className="eyebrow">HÔM NAY BẠN THÍCH…</span><h2 id="mood-title">Đổi một chút gió.<br /><em>Thêm một chút vui.</em></h2><p>Không cần kế hoạch quá cầu kỳ.<br />Bắt đầu từ điều bạn đang muốn làm.</p><span className="hand-arrow"><ArrowDownRight size={48} strokeWidth={1} /></span></div><div className="mood-grid">{[
        { icon: Camera, title: 'Săn một khung hình', text: 'Biển xanh, bờ đá và những con ngõ.', category: 'bien-dao', query: '', shade: 'blue' },
        { icon: cat('an-uong').icon, title: 'Đi một vòng ăn ngon', text: 'Bún chả cá, bánh hỏi, bánh xèo…', category: 'an-uong', query: '', shade: 'peach' },
        { icon: cat('ca-phe').icon, title: 'Ngồi yên nghe phố', text: 'Tìm một quán nhỏ. Để thời gian trôi.', category: 'ca-phe', query: '', shade: 'sage' },
        { icon: Sparkles, title: 'Rủ cả nhà cùng chơi', text: 'Một buổi khoa học hay dạo công viên.', category: 'vui-choi', query: '', shade: 'lavender' },
      ].map(m => { const Icon = m.icon; return <button key={m.title} className={`mood-card ${m.shade}`} onClick={() => { setCategory(m.category); setQuery(m.query); setZone('all'); setOnlySaved(false); scrollDiscover() }}><span className="mood-icon"><Icon size={26} strokeWidth={1.5} /></span><ArrowUpRight className="mood-arrow" size={20} /><h3>{m.title}</h3><p>{m.text}</p></button> })}</div></section>

      <section className="food-strip"><div className="page-width food-inner"><div className="food-copy"><span className="eyebrow">MANG THEO MỘT CHIẾC BỤNG ĐÓI</span><h2>Vị phố biển,<br /><em>nhớ lâu hơn bạn nghĩ.</em></h2><p>Một tô bún nóng, đĩa bánh hỏi mềm,<br />hay tiếng bánh xèo vừa đổ trên chảo.</p><button className="text-link" onClick={() => { reset(); setCategory('an-uong'); scrollDiscover() }}>Tìm chỗ ăn ngon <ArrowUpRight size={18} /></button></div><div className="food-images">{[{ id: 'banh-xeo', title: 'Bánh xèo', query: 'bánh xèo' }, { id: 'banh-hoi', title: 'Bánh hỏi', query: 'bánh hỏi' }, { id: 'bun-cha-ca', title: 'Bún chả cá', query: 'bún' }].map((f, i) => <button className={`food-photo food-photo-${i}`} key={f.id} onClick={() => { reset(); setCategory('an-uong'); setQuery(f.query); scrollDiscover() }}><img src={asset(photoFor(f.id)!.src)} alt={photoFor(f.id)!.caption} loading="lazy" width={300} height={360} /><span>{f.title}<ArrowUpRight size={16} /></span></button>)}</div><span className="food-disclaimer">Ảnh món ăn minh họa · Không phải ảnh tại quán cụ thể</span></div></section>

      <section className="itinerary-section page-width" id="lich-trinh" aria-labelledby="itinerary-title"><div className="section-heading"><div><span className="eyebrow">CỨ ĐỂ MỘT NGÀY DẪN LỐI</span><h2 id="itinerary-title">Ít lên kế hoạch.<br className="mobile-break" /> <em>Nhiều trải nghiệm hơn.</em></h2><p>Ba hành trình gợi ý để bắt đầu. Bạn có thể thêm, bớt và đổi thứ tự.</p></div><button className="text-link" onClick={() => setModal({ kind: 'plan' })}>Lịch trình của tôi {plan.length > 0 && <b>({plan.length})</b>}<ArrowUpRight size={18} /></button></div><div className="itinerary-grid">{presets.map((p, i) => <article className="itinerary-card" key={p.id}><div className="itinerary-image"><img src={asset(photoFor(p.photo)!.src)} alt={photoFor(p.photo)!.caption} loading="lazy" width={600} height={430} /><span className="itinerary-number">0{i + 1}</span><span className="itinerary-time"><Clock3 size={13} />{p.time} · {p.stops.length} điểm</span></div><div className="itinerary-body"><span className="itinerary-subtitle">{p.subtitle}</span><h3>{p.title}</h3><div className="itinerary-stops">{p.stops.map((id, index) => <span key={id}><i>{index + 1}</i>{places.find(x => x.id === id)?.name}</span>)}</div><p className="itinerary-note">{p.note}</p><button className="button button-outline" onClick={() => loadPreset(p.stops)}>Chọn hành trình này <ArrowUpRight size={17} /></button></div></article>)}</div></section>

      <section className="gallery-section" id="goc-anh" aria-labelledby="gallery-title"><div className="page-width"><div className="section-heading"><div><span className="eyebrow">MỘT CHÚT QUY NHƠN MANG VỀ</span><h2 id="gallery-title">Ở đây, <em>góc nào cũng thương.</em></h2><p>Ảnh thật từ cộng đồng nhiếp ảnh. Chạm vào ảnh để xem tác giả và giấy phép.</p></div><span className="gallery-count"><Camera size={17} /> {photos.length} ảnh có nguồn</span></div><div className="photo-gallery">{['eo-gio', 'nhon-hai', 'cu-lao-xanh', 'night-market', 'nhon-ly'].map((id, i) => { const p = photoFor(id)!; return <button className={`gallery-item gallery-item-${i}`} key={id} onClick={() => setModal({ kind: 'photo', id })}><img src={asset(p.src)} alt={p.caption} loading="lazy" width={p.width} height={p.height} /><span>{p.caption}<ArrowUpRight size={17} /></span></button> })}</div><div className="gallery-bottom"><span>Chưa đi thì lưu lại. Đi rồi thì nhớ mãi.</span><button className="text-link" onClick={() => setModal({ kind: 'sources' })}>Tất cả ảnh & ghi nguồn <ArrowUpRight size={16} /></button></div></div></section>

      <section className="final-invite page-width"><div className="invite-icon"><Waves size={47} strokeWidth={1.2} /><Sun size={31} strokeWidth={1.2} /></div><span className="eyebrow">CHUYẾN ĐI HAY BẮT ĐẦU TỪ MỘT LỜI RỦ</span><h2>Hẹn nhau ở <em>Quy Nhơn nhé?</em></h2><p>Lưu vài tọa độ. Rủ một người bạn. Phần còn lại, để biển lo.</p><a className="button button-primary" href="#kham-pha">Tìm cuộc hẹn tiếp theo <ArrowUpRight size={18} /></a><span className="invite-doodle">đi thôi!</span></section>
    </main>

    <footer className="site-footer"><div className="page-width footer-main"><div><a className="brand footer-brand" href="#"><span className="brand-symbol"><Waves size={25} /><i /></span><span>quynhơn<span className="brand-sub">đi chơi thôi.</span></span></a><p>Một cuốn sổ nhỏ cho những ngày ở phố biển.<br />Khám phá tự túc, theo cách của bạn.</p></div><div className="footer-links"><span>ĐI MỘT VÒNG</span><a href="#kham-pha">Khám phá địa điểm</a><a href="#choi-gi">Hôm nay chơi gì</a><a href="#lich-trinh">Lịch trình gợi ý</a></div><div className="footer-links"><span>CHUYỆN CUỐN SỔ</span><button onClick={() => setModal({ kind: 'sources' })}>Nguồn dữ liệu & ảnh</button><a href="https://github.com/shirmtry/quynhon-di-choi" target="_blank" rel="noreferrer"><Code2 size={14} />Mã nguồn công khai</a><button onClick={showSaved}><Bookmark size={14} />Bộ sưu tập của tôi</button></div><div className="footer-note"><Compass size={28} strokeWidth={1.2} /><strong>Đi để thấy gần hơn.</strong><p>Dữ liệu quét ngày {scanDate}.<br />Danh bạ cộng đồng, chưa xác minh tại chỗ.<br />Lịch trình chỉ lưu trong trình duyệt của bạn.</p></div></div><div className="page-width footer-bottom"><span>© {new Date().getFullYear()} Quy Nhơn Đi Chơi · Mã nguồn MIT</span><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">Dữ liệu © OpenStreetMap contributors · ODbL</a><span>Made with <Heart size={12} /> & một chút gió biển.</span></div></footer>

    {plan.length > 0 && <button className="floating-plan" onClick={() => setModal({ kind: 'plan' })}><Route size={19} /><span>Lịch trình của tôi</span><b>{plan.length}</b><ArrowUpRight size={16} /></button>}
    {toast && <div className="toast" role="status"><Check size={17} />{toast}<button aria-label="Ẩn thông báo" onClick={() => setToast('')}><X size={15} /></button></div>}

    {modal && <Modal onClose={closeModal} label={selected?.name || selectedPhoto?.caption || (modal.kind === 'plan' ? 'Lịch trình của tôi' : 'Nguồn dữ liệu và ảnh')} wide={modal.kind === 'sources' || modal.kind === 'plan'}>
      {selected && <PlaceDetail place={selected} saved={saved.includes(selected.id)} planned={plan.includes(selected.id)} onSave={() => toggleSave(selected)} onPlan={() => addToPlan(selected)} onPhoto={id => setModal({ kind: 'photo', id })} />}
      {selectedPhoto && <PhotoDetail photo={selectedPhoto} />}
      {modal.kind === 'plan' && <div className="plan-content modal-content"><span className="eyebrow">MỘT NGÀY THEO CÁCH CỦA BẠN</span><h2>Lịch trình <em>của tôi.</em></h2><p className="muted">{plannedPlaces.length} điểm dừng · Lưu trên trình duyệt này. Dùng mũi tên để đổi thứ tự.</p>{!plannedPlaces.length ? <div className="empty-state"><Route size={48} strokeWidth={1.2} /><h3>Một trang mới đang chờ bạn</h3><p>Chọn hành trình gợi ý hoặc thêm điểm từ phần khám phá.</p><button className="button button-primary" onClick={() => { setModal(null); scrollDiscover() }}>Tìm điểm dừng đầu tiên <ArrowRight size={17} /></button></div> : <><ol className="plan-list">{plannedPlaces.map((p, index) => <li key={p.id}><span className="stop-index">{index + 1}</span><div className="stop-info"><button onClick={() => setModal({ kind: 'place', id: p.id })}>{p.name}<ArrowUpRight size={14} /></button><span>{p.zone} · {p.duration}</span><a href={directions(p)} target="_blank" rel="noreferrer">Chỉ đường <ExternalLink size={11} /></a></div><div className="stop-actions"><button className="icon-button" aria-label={`Đưa ${p.name} lên`} disabled={index === 0} onClick={() => moveStop(index, -1)}><ArrowUp size={16} /></button><button className="icon-button" aria-label={`Đưa ${p.name} xuống`} disabled={index === plan.length - 1} onClick={() => moveStop(index, 1)}><ArrowDown size={16} /></button><button className="icon-button" aria-label={`Xóa ${p.name} khỏi lịch trình`} onClick={() => setPlan(ids => ids.filter(id => id !== p.id))}><Trash2 size={16} /></button></div></li>)}</ol><div className="plan-notice"><Info size={17} /><p>Lịch trình chưa tối ưu tuyến đường hoặc tính thời gian di chuyển. Hãy kiểm tra giờ, giá và điều kiện thời tiết trước khi đi. Các hoạt động biển phụ thuộc điều kiện thực tế.</p></div><div className="plan-buttons"><button className="button button-primary" onClick={downloadPlan}><Download size={17} />Tải lịch trình</button><button className="button button-outline" onClick={sharePlan}><Share2 size={16} />Chép liên kết</button></div></>}</div>}
      {modal.kind === 'sources' && <div className="sources-content modal-content"><span className="eyebrow">RÕ NGUỒN, THÊM TIN TƯỞNG</span><h2>Chuyện của <em>cuốn sổ.</em></h2><p>Danh bạ du lịch tự túc từ dữ liệu công khai, được thu thập ngày {scanDate}. Chúng tôi chưa đi xác minh từng cơ sở và không công bố đánh giá sao hoặc giá vé chưa kiểm chứng.</p><div className="source-stats"><span><b>{report.rawCount}</b>bản ghi quét được</span><span><b>{report.excludedCount}</b>mục loại hoặc gộp</span><span><b>{report.supplementalCount}</b>điểm bổ sung</span><span><b>{places.length}</b>địa điểm công bố</span></div><h3>Phạm vi & nguồn dữ liệu</h3><p>{report.coverage}</p><p>{report.completeness}</p><div className="source-link-list"><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap · Dữ liệu theo ODbL 1.0 <ExternalLink size={14} /></a><a href="https://vietnam.travel/things-to-do/10-fun-things-do-quy-nhon" target="_blank" rel="noreferrer">Vietnam Tourism · Thông tin điểm đến Quy Nhơn <ExternalLink size={14} /></a><a href="https://gialaitourism.com.vn/" target="_blank" rel="noreferrer">Trung tâm thông tin du lịch Gia Lai <ExternalLink size={14} /></a><a href="https://explorascience.vn/" target="_blank" rel="noreferrer">ExploraScience · Thông tin hoạt động <ExternalLink size={14} /></a><a href="https://github.com/shirmtry/quynhon-di-choi/tree/main/data" target="_blank" rel="noreferrer">Truy vấn, dữ liệu gốc & nhật ký loại trùng <Code2 size={14} /></a></div><h3>Ảnh & giấy phép</h3><p>Ảnh từ Wikimedia Commons, có thể là ảnh tư liệu nhiều năm trước. Ảnh món ăn dùng minh họa loại món, không đại diện cho một quán cụ thể. Ảnh được cắt khung khi hiển thị.</p><div className="photo-credits">{photos.map(p => <article key={p.id}><img src={asset(p.src)} alt={p.caption} loading="lazy" width={90} height={65} /><div><strong>{p.caption}</strong><span>{p.artist || p.credit}</span><a href={p.source} target="_blank" rel="noreferrer">Trang ảnh gốc <ExternalLink size={11} /></a><a href={p.licenseUrl} target="_blank" rel="noreferrer">{p.license}</a></div></article>)}</div><h3>Thông tin cá nhân</h3><p>Không có tài khoản hoặc phân tích theo dõi. Điểm đã lưu và lịch trình nằm trong bộ nhớ trình duyệt. Tính năng “Gần tôi” chỉ xin vị trí khi bạn bấm; vị trí dùng để sắp xếp trên máy, không gửi lên máy chủ của website. Bản đồ tải ô ảnh từ OpenStreetMap; liên kết chỉ đường mở Google Maps.</p></div>}
    </Modal>}
  </>
}

function PlaceDetail({ place: p, saved, planned, onSave, onPlan, onPhoto }: { place: Place; saved: boolean; planned: boolean; onSave: () => void; onPlan: () => void; onPhoto: (id: string) => void }) {
  const photo = photoFor(p.photo)
  const category = cat(p.category)
  const Icon = category.icon
  return <><div className={`detail-visual ${photo ? '' : 'detail-art'}`} style={{ '--category-color': category.color } as CSSProperties}>{photo ? <img src={asset(photo.src)} alt={photo.caption} width={photo.width} height={photo.height} /> : <Icon size={65} strokeWidth={1.2} />}{photo && <button className="detail-credit" onClick={() => onPhoto(photo.id)}><Camera size={13} />{p.photoNote || 'Xem tác giả & giấy phép'}<ExternalLink size={12} /></button>}</div><div className="modal-content place-detail"><span className="detail-category"><Icon size={15} />{category.label} · {p.zone}</span><h2>{p.name}</h2><p>{p.description}</p><div className="detail-facts"><span><Clock3 size={18} /><small>Thời lượng gợi ý</small><b>{p.duration}</b></span><span><MapPin size={18} /><small>Vị trí{p.approximate ? ' tham khảo' : ' trên bản đồ'}</small><b>{p.lat.toFixed(4)}°, {p.lon.toFixed(4)}°</b></span></div><div className="detail-tags">{p.tags.map(t => <span key={t}>{t}</span>)}</div><div className="detail-tip"><Sun size={20} /><div><strong>Một chút lưu ý</strong><p>{p.tip}</p></div></div>{p.address && <p className="detail-address"><MapPin size={15} />Địa chỉ theo OSM: {p.address}</p>}{p.openingHours && <p className="detail-address"><Clock3 size={15} />Giờ theo OSM, chưa xác minh: <code>{p.openingHours}</code></p>}<div className="detail-actions"><a className="button button-primary" href={directions(p)} target="_blank" rel="noreferrer"><MapPin size={17} />Chỉ đường</a><button className="button button-outline" onClick={onPlan}>{planned ? <Check size={17} /> : <Plus size={17} />}{planned ? 'Đã trong lịch' : 'Thêm vào lịch'}</button><button className={`icon-button detail-save ${saved ? 'is-saved' : ''}`} aria-label={`${saved ? 'Bỏ lưu' : 'Lưu'} ${p.name}`} aria-pressed={saved} onClick={onSave}><Heart size={20} fill={saved ? 'currentColor' : 'none'} /></button></div><div className="detail-source"><span>Giá & tình trạng hoạt động: cần xác nhận trực tiếp.</span><a href={p.source} target="_blank" rel="noreferrer">Nguồn vị trí <ExternalLink size={12} /></a>{p.guideSource && <a href={p.guideSource} target="_blank" rel="noreferrer">Nguồn tham khảo <ExternalLink size={12} /></a>}{p.website && <a href={p.website} target="_blank" rel="noreferrer">Website theo nguồn <ExternalLink size={12} /></a>}</div></div></>
}

function PhotoDetail({ photo: p }: { photo: Photo }) {
  return <><img className="photo-detail-image" src={asset(p.src)} alt={p.caption} width={p.width} height={p.height} /><div className="modal-content photo-detail"><span className="eyebrow"><Camera size={14} /> MỘT KHUNG HÌNH CÓ NGUỒN</span><h2>{p.caption}</h2><p>Ảnh: {p.artist || p.credit}. Giấy phép: {p.license}.</p><p className="muted">{p.modifications} Ảnh tư liệu không phản ánh điều kiện thời tiết hoặc tình trạng dịch vụ hiện tại.</p><div className="plan-buttons"><a className="button button-primary" href={p.source} target="_blank" rel="noreferrer">Ảnh gốc & thông tin <ExternalLink size={15} /></a><a className="button button-outline" href={p.licenseUrl} target="_blank" rel="noreferrer">Xem giấy phép <ArrowUpRight size={15} /></a></div></div></>
}
