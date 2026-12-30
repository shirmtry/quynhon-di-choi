export type CategoryId = 'bien-dao' | 'an-uong' | 'ca-phe' | 'vui-choi' | 'van-hoa' | 'dem'
export type Place = {
  id: string; osm: string | null; name: string; category: string; lat: number; lon: number; zone: string;
  description: string; tags: string[]; duration: string; tip: string; photo: string | null; photoNote: string | null;
  rank: number; curated: boolean; source: string; guideSource: string | null; address: string | null;
  openingHours: string | null; website: string | null; phone: string | null; cuisine: string | null; approximate: boolean;
}
export type Photo = {
  id: string; src: string; caption: string; title: string; artist: string; credit: string; license: string;
  licenseUrl: string; source: string; width: number; height: number; modifications: string;
}
