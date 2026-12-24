export const PARTNER_PROGRAM_THRESHOLDS = {
  followers: 1000,
  views: 50000,
  likes: 1000,
} as const;

export interface VirtualGiftDef {
  id: string;
  name: string;
  emoji: string;
  coins: number;
  accent: string;
}

export const VIRTUAL_GIFTS: VirtualGiftDef[] = [
  { id: 'rose', name: 'Rose', emoji: '🌹', coins: 5, accent: 'from-rose-500 to-pink-600' },
  { id: 'heart', name: 'Gold Heart', emoji: '💛', coins: 10, accent: 'from-amber-400 to-yellow-600' },
  { id: 'star', name: 'Rising Star', emoji: '⭐', coins: 20, accent: 'from-sky-400 to-blue-600' },
  { id: 'mic', name: 'Studio Mic', emoji: '🎤', coins: 50, accent: 'from-emerald-400 to-teal-600' },
  { id: 'trophy', name: 'Champion Cup', emoji: '🏆', coins: 150, accent: 'from-amber-500 to-orange-600' },
  { id: 'crown', name: 'Royal Crown', emoji: '👑', coins: 500, accent: 'from-purple-500 to-amber-500' },
];

export interface CoinPackageDef {
  id: string;
  label: string;
  coins: number;
  bonusCoins: number;
  priceUsd: number;
  popular?: boolean;
}

export const COIN_PACKAGES: CoinPackageDef[] = [
  { id: 'starter-100', label: 'Starter Pack', coins: 100, bonusCoins: 0, priceUsd: 1 },
  { id: 'creator-500', label: 'Supporter Pack', coins: 500, bonusCoins: 50, priceUsd: 5, popular: true },
  { id: 'fan-1200', label: 'Superfan Pack', coins: 1200, bonusCoins: 150, priceUsd: 10 },
  { id: 'patron-3000', label: 'Patron Pack', coins: 3000, bonusCoins: 500, priceUsd: 25 },
];

export const CURATED_ARTIST_SOUNDS = [
  {
    id: 'tu-sound-giharo-pulse',
    title: 'Giharo Sunrise Beat (Instrumental)',
    artistName: 'Talent Unbound Studio',
    genre: 'Afrobeat',
    durationSeconds: 45,
    workWithArtists: true,
  },
  {
    id: 'tu-sound-peace-drums',
    title: 'Ingoma Peace Rhythm',
    artistName: 'Giharo Youth Drummers',
    genre: 'Traditional Percussion',
    durationSeconds: 60,
    workWithArtists: true,
  },
  {
    id: 'tu-sound-hope-anthem',
    title: 'Hope Through Sports Anthem',
    artistName: 'GRSEI Community Choir',
    genre: 'Acoustic & Vocals',
    durationSeconds: 30,
    workWithArtists: true,
  },
] as const;

export function getGiftById(giftId: string): VirtualGiftDef | undefined {
  return VIRTUAL_GIFTS.find((g) => g.id === giftId);
}

export function getCoinPackageById(packageId: string): CoinPackageDef | undefined {
  return COIN_PACKAGES.find((p) => p.id === packageId);
}
