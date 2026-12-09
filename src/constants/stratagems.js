export const TRIPLE_CAPTAIN = "triple-captain";
export const UNLIMITED_TRANSFERS = "unlimited-transfers";
export const BENCH_BOOST = "bench-boost";

/** Each stratagem is free once a season; after that it costs this much (£m) from your budget. */
export const STRATAGEM_PRICE = 5;

export const STRATAGEMS = [
  {
    id: TRIPLE_CAPTAIN,
    title: "Triple Captain",
    short: "TC",
    description: "Your captain scores triple points instead of double.",
  },
  {
    id: UNLIMITED_TRANSFERS,
    title: "Unlimited Transfers",
    short: "UT",
    description: "Make as many swaps as you like in this transfer window, not just one.",
  },
  {
    id: BENCH_BOOST,
    title: "Bench Boost",
    short: "BB",
    description: "Your two substitutes score as well as your starting five.",
  },
];
