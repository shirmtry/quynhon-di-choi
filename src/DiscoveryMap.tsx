import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { ArrowUpRight, Info, MapPin } from 'lucide-react'
import { cat } from './catalog'
import type { Place } from './types'

export default function DiscoveryMap({ places, onSelect, position }: { places: Place[]; onSelect: (place: Place) => void; position: [number, number] | null }) {
  const ref = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null)
  const layer = useRef<L.LayerGroup | null>(null)
  const selectRef = useRef(onSelect)
  const [tileError, setTileError] = useState(false)
  const [active, setActive] = useState<string | null>(null)
  useEffect(() => { selectRef.current = onSelect }, [onSelect])
  useEffect(() => {
    if (!ref.current) return
    const m = L.map(ref.current, { scrollWheelZoom: false, zoomControl: true }).setView([13.789, 109.235], 12)
    map.current = m
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors', maxZoom: 19, minZoom: 5 }).on('tileerror', () => setTileError(true)).addTo(m)
    layer.current = L.layerGroup().addTo(m)
    const resize = new ResizeObserver(() => m.invalidateSize())
    resize.observe(ref.current)
    return () => { resize.disconnect(); m.remove(); map.current = null; layer.current = null }
  }, [])
  useEffect(() => {
    const m = map.current
    const group = layer.current
    if (!m || !group) return
    group.clearLayers()
    for (const p of places) {
      const category = cat(p.category)
      const marker = L.circleMarker([p.lat, p.lon], { radius: active === p.id ? 10 : 6, color: '#ffffff', weight: 2, fillColor: category.color, fillOpacity: 0.95 }).addTo(group)
      const content = document.createElement('div')
      content.className = 'map-popup'
      const title = document.createElement('strong'); title.textContent = p.name
      const detail = document.createElement('span'); detail.textContent = `${category.label} · ${p.zone}`
      const button = document.createElement('button'); button.type = 'button'; button.textContent = 'Xem địa điểm ↗'; button.addEventListener('click', () => selectRef.current(p))
      content.append(title, detail, button)
      marker.bindPopup(content).on('click', () => setActive(p.id))
    }
    if (position) L.circleMarker(position, { radius: 9, color: '#fff', weight: 3, fillColor: '#e36b49', fillOpacity: 1 }).bindTooltip('Vị trí của bạn').addTo(group)
    if (places.length > 1) m.fitBounds(L.latLngBounds(places.map(p => [p.lat, p.lon] as [number, number])), { padding: [30, 30], maxZoom: 14 })
    if (places.length === 1) m.setView([places[0].lat, places[0].lon], 15)
  }, [places, position])
  const focusPlace = (p: Place) => { setActive(p.id); map.current?.flyTo([p.lat, p.lon], 15, { duration: 0.7 }); onSelect(p) }
  return <div className="map-explorer"><div className="map-sidebar"><div className="map-sidebar-heading"><MapPin size={17} /><strong>{places.length} tọa độ trên bản đồ</strong></div><div className="map-place-list">{places.map(p => <button key={p.id} className={active === p.id ? 'map-place active' : 'map-place'} onClick={() => focusPlace(p)}><span className="map-color-dot" style={{ background: cat(p.category).color }} /><span><strong>{p.name}</strong><small>{p.zone}</small></span><ArrowUpRight size={16} /></button>)}</div></div><div className="map-stage"><div className="leaflet-map" ref={ref} role="region" aria-label="Bản đồ các địa điểm Quy Nhơn" />{tileError && <div className="map-tile-notice"><Info size={15} />Một số ô bản đồ chưa tải được. Danh sách và vị trí địa điểm vẫn có thể sử dụng.</div>}<div className="map-help">Bấm điểm màu để khám phá · Dùng nút + / − để thu phóng</div></div></div>
}
