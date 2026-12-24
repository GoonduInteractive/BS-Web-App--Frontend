export type PlayerHotspot = {
  id: string;
  slug: string;
  city: string;
  country: string;
  lon: number;
  lat: number;
  active: number;
};

export type ActivePlayers = {
  hotspots: readonly PlayerHotspot[];
  active: number | null;
  regions: readonly { slug: string; name: string; active: number }[];
};
