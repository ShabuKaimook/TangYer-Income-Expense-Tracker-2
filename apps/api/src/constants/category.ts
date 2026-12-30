export const CATEGORY_KINDS = ["expense", "income"] as const;
export type CategoryKind = (typeof CATEGORY_KINDS)[number];

/** Same keys as `utils/categories.ts` in the web app. The transfer icon belongs to transfers. */
export const CATEGORY_ICONS = [
  "utensils",
  "coffee",
  "bag",
  "cart",
  "shirt",
  "gift",
  "house",
  "zap",
  "phone",
  "car",
  "bus",
  "fuel",
  "plane",
  "ticket",
  "game",
  "heart",
  "pill",
  "gym",
  "school",
  "book",
  "pet",
  "cash",
  "work",
  "savings",
] as const;
export type CategoryIcon = (typeof CATEGORY_ICONS)[number];

/** Gray belongs to transfers. */
export const CATEGORY_COLORS = ["orange", "blue", "pink", "indigo", "purple", "teal", "green", "lime"] as const;
export type CategoryColor = (typeof CATEGORY_COLORS)[number];

export const CATEGORY_NAME_MAX = 30;

type DefaultCategory = { kind: CategoryKind; name: string; icon: CategoryIcon; color: CategoryColor };

/** Every new user gets their own copy. They cannot be edited or removed. */
export const DEFAULT_CATEGORIES: DefaultCategory[] = [
  { kind: "expense", name: "อาหาร", icon: "utensils", color: "orange" },
  { kind: "expense", name: "เดินทาง", icon: "car", color: "blue" },
  { kind: "expense", name: "ของใช้", icon: "bag", color: "pink" },
  { kind: "expense", name: "บ้านและบิล", icon: "house", color: "indigo" },
  { kind: "expense", name: "บันเทิง", icon: "ticket", color: "purple" },
  { kind: "expense", name: "สุขภาพ", icon: "heart", color: "teal" },
  { kind: "income", name: "เงินเดือน", icon: "cash", color: "green" },
  { kind: "income", name: "รายได้เสริม", icon: "work", color: "lime" },
];
