export type SeedsBalance = {
  calabash: number;
  legacy: number;
  pending: number;
};

export type RewardTier = {
  name: string;
  discountPct: number;
  cost: number;
  capNaira: number;
};

export type RewardCode = {
  id: string;
  code: string;
  discountPct: number;
  cost: number;
  usable: boolean;
  usedAt?: string;
  createdAt: string;
};

export type PlayerNotification = {
  id: string;
  title: string;
  body: string;
  read: boolean;
  sentAt: string;
  href?: string;
};
