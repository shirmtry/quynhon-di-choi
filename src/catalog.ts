import { Umbrella, UtensilsCrossed, Coffee, Sparkles, Landmark, Moon, Compass } from 'lucide-react'
import placesData from './data/places.json'
import photoData from './data/photos.json'
import type { Place, Photo } from './types'
export const places: Place[] = placesData
export const photos: Photo[] = photoData
export const categories = [
  { id: 'all', label: 'Tất cả', icon: Compass, color: '#136b64' },
  { id: 'bien-dao', label: 'Biển & đảo', icon: Umbrella, color: '#137a91' },
  { id: 'an-uong', label: 'Ăn ngon', icon: UtensilsCrossed, color: '#c46a36' },
  { id: 'ca-phe', label: 'Cà phê', icon: Coffee, color: '#87684b' },
  { id: 'vui-choi', label: 'Vui chơi', icon: Sparkles, color: '#a577b3' },
  { id: 'van-hoa', label: 'Văn hóa', icon: Landmark, color: '#678254' },
  { id: 'dem', label: 'Về đêm', icon: Moon, color: '#636296' },
]
export const cat = (id: string) => categories.find(c => c.id === id) || categories[0]
export const photoFor = (id: string | null) => photos.find(p => p.id === id)
export const asset = (src: string) => `${import.meta.env.BASE_URL}${src}`
export const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase()
export const directions = (p: Place) => `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}`
export const presets = [
  { id: 'sea', title: 'Một ngày theo tiếng sóng', subtitle: 'Nhơn Lý · Kỳ Co · Eo Gió', time: '1 ngày', photo: 'ky-co', color: 'sea', stops: ['cau-thi-nai', 'ky-co', 'mon-que', 'eo-gio', 'lang-bich-hoa'], note: 'Lịch gợi ý tự túc. Xác nhận vận chuyển và thời tiết trước chuyến đi.' },
  { id: 'city', title: 'Chầm chậm giữa phố biển', subtitle: 'Ăn sáng · Di sản · Biển chiều', time: '1 ngày', photo: 'quynhon', color: 'city', stops: ['bun-ca-ngoc-lien', 'thap-doi', 'santorino', 'ghenh-rang', 'bien-quy-nhon'], note: 'Có thể đổi thứ tự theo thời gian mở cửa và nơi bạn lưu trú.' },
  { id: 'family', title: 'Một ngày cùng cả nhà', subtitle: 'Khoa học · Ghềnh Ráng · Công viên', time: '1 ngày', photo: 'queen-beach', color: 'family', stops: ['explorascience', 'bai-hoang-hau', 'cong-vien-thieu-nhi', 'bien-quy-nhon'], note: 'Kiểm tra lịch trung tâm khoa học và chọn số chặng vừa sức trẻ.' },
]
