export type Position = "GK" | "DEF" | "MID" | "FWD";
export type LeaguePage = "home" | "market" | "weekly" | "table" | "how" | "admin";
export type AuthMode = "login" | "signup";

export interface MarketStatus {
  phase: "preseason" | "season" | "complete";
  currentWeek: number | null;
  nextWeek: number | null;
  daysUntilStart: number;
  /** Week 1's game day. */
  startDate: Date;
  /** The current week's game day (null once the season is over). */
  gameDate: Date | null;
  daysUntilGame: number | null;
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
  jerseyColor?: string | null;
  injured?: boolean;
  /** Written by an admin; shown in the player pop-up. */
  funFact?: string | null;
  /** Saved by "End season": the player's scores and values that season. */
  seasonHistory?: Record<
    string,
    { weeklyPoints: Record<number, number>; valueHistory: Record<number, number> }
  >;
}

/** A manager's saved results for one season (see domain/seasonArchive.js). */
export interface SeasonRecord {
  points: number;
  weeklyPoints: Record<number, number>;
  rank?: number;
  name?: string;
  club?: string | null;
  playerHistory?: Record<string, Acquisition[]>;
  weeklyPicks?: Record<number, WeekPicks>;
  stratagems?: Record<number, StratagemId>;
}

export type StratagemId = "triple-captain" | "unlimited-transfers" | "bench-boost";

/** The line-up and captain a manager picked for a week. */
export interface WeekPicks {
  lineupOrder: string[];
  captainId: string | null;
  formation?: string;
}

export interface Acquisition {
  acquiredWeek: number;
  purchasePrice: number;
  /** The week they were sold in (0 in pre-season); they don't score in it. */
  soldWeek?: number | null;
}

export interface Manager {
  uid: string;
  name: string;
  club?: string;
  photoURL?: string;
  points: number;
  rank?: number;
  role?: "member" | "admin";
  budget?: number;
  squad?: Record<string, Acquisition>;
  playerHistory?: Record<string, Acquisition[]>;
  seasonHistory?: Record<string, SeasonRecord>;
  /** The players the latest transfer brought in and let go; checked by firestore.rules. */
  lastTransfer?: { inId: string | null; outId: string | null };
  weeklyTransfer?: WeeklyTransfer;
  lineupOrder?: string[];
  captainId?: string | null;
  weeklyPicks?: Record<number, WeekPicks>;
  stratagems?: Record<number, StratagemId>;
  stratagemUses?: Partial<Record<StratagemId, number>>;
}

export interface WeeklyTransfer {
  week: number;
  outgoingId: string;
  incomingId: string;
  originalBudget: number;
  originalSquad: Record<string, Acquisition>;
  originalPlayerHistory: Record<string, Acquisition[]>;
}

export interface ManagerProfile {
  name: string;
  role: "member" | "admin";
  photoURL?: string;
  createdAt?: string;
  budget?: number;
  squad?: Record<string, Acquisition>;
  playerHistory?: Record<string, Acquisition[]>;
  seasonHistory?: Record<string, SeasonRecord>;
  weeklyTransfer?: WeeklyTransfer;
  lineupOrder?: string[];
  captainId?: string | null;
  weeklyPicks?: Record<number, WeekPicks>;
  stratagems?: Record<number, StratagemId>;
  stratagemUses?: Partial<Record<StratagemId, number>>;
  weeklyTransfers?: WeeklyTransfer[];
  formation?: "1-1-2-1" | "1-3-1" | "1-2-2" | "1-2-1-1" | "1-1-1-2";
}

export type PlayerDraft = Omit<Player, "id">;
