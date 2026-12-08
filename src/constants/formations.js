/** Pitch rows for each formation, as [start, end) slices of the starting five. */
export const FORMATIONS = {
  "1-1-2-1": {
    label: "1-1-2-1",
    layout: [
      [0, 1],
      [1, 2],
      [2, 4],
      [4, 5],
    ],
  },
  "1-3-1": {
    label: "1-3-1",
    layout: [
      [0, 1],
      [1, 4],
      [4, 5],
    ],
  },
  "1-2-2": {
    label: "1-2-2",
    layout: [
      [0, 1],
      [1, 3],
      [3, 5],
    ],
  },
  "1-2-1-1": {
    label: "1-2-1-1",
    layout: [
      [0, 1],
      [1, 3],
      [3, 4],
      [4, 5],
    ],
  },
  "1-1-1-2": {
    label: "1-1-1-2",
    layout: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 5],
    ],
  },
};

export const DEFAULT_FORMATION = "1-1-2-1";
