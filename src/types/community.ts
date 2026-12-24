export type NoteTint = "cream" | "mint" | "sky" | "rose";

export type CommunityNote = {
  id: string;
  author: string;
  body: string;
  likes: number;
  postedAt: string;
  tint: NoteTint;
  x: number;
  y: number;
};

export type WallBounds = {
  width: number;
  height: number;
  origin: { x: number; y: number };
  narrowScale: number;
  narrowOrigin: { x: number; y: number };
};
