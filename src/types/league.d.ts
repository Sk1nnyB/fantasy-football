export type Position = "GK" | "DEF" | "MID" | "FWD";
export type LeaguePage = "home" | "market" | "table" | "how" | "admin";
export type AuthMode = "login" | "signup";

export interface MarketStatus {
  phase: "preseason" | "season" | "complete";
  currentWeek: number | null;
  nextWeek: number | null;
  daysUntilStart: number;
  startDate: Date;
  locked: boolean;
  canTrade: boolean;
}

export interface Player {
  id: string;
  name: string;
  position: Position;
  club: string;
  number: number;
  ownerUids?: string[];
  ownerUid?: string;
  listed: boolean;
  listedPrice?: number | null;
  value: number;
  points?: number;
  form?: string;
  ownerName?: string;
  valueHistory?: Record<number, number>;
  weeklyPoints?: Record<number, number>;
  jerseyColor?: string;
}

export interface Acquisition {
  acquiredWeek: number;
  purchasePrice: number;
  soldWeek?: number | null;
}

export interface Manager {
  uid: string;
  name: string;
  club?: string;
  points: number;
  rank?: number;
  role?: "member" | "admin";
  budget?: number;
  squad?: Record<string, Acquisition>;
  playerHistory?: Record<string, Acquisition[]>;
  seasonHistory?: Record<string, { points: number; weeklyPoints: Record<number, number>; rank?: number }>;
}

export interface ManagerProfile {
  name: string;
  role: "member" | "admin";
  createdAt?: string;
  budget?: number;
  squad?: Record<string, Acquisition>;
  playerHistory?: Record<string, Acquisition[]>;
  seasonHistory?: Record<string, { points: number; weeklyPoints: Record<number, number>; rank?: number }>;
}

export type PlayerDraft = Omit<Player, "id">;
