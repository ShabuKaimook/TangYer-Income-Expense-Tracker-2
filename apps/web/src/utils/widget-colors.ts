/** The card of the Home Screen widgets. Class names are written in full so Tailwind can find them. */
export const widgetColors = {
  orange: { tile: "bg-cat-orange text-cat-orange", label: "ส้ม" },
  blue: { tile: "bg-cat-blue text-cat-blue", label: "ฟ้า" },
  pink: { tile: "bg-cat-pink text-cat-pink", label: "ชมพู" },
  indigo: { tile: "bg-cat-indigo text-cat-indigo", label: "คราม" },
  purple: { tile: "bg-cat-purple text-cat-purple", label: "ม่วง" },
  teal: { tile: "bg-cat-teal text-cat-teal", label: "เขียวน้ำทะเล" },
  green: { tile: "bg-primary text-primary", label: "เขียว" },
  lime: { tile: "bg-cat-lime text-cat-lime", label: "เขียวมะนาว" },
  white: { tile: "border border-input bg-card text-foreground", label: "ขาว" },
  "light-pink": { tile: "border border-cat-pink/40 bg-cat-pink-soft text-cat-pink", label: "ชมพูอ่อน" },
  "light-orange": { tile: "border border-cat-orange/40 bg-cat-orange-soft text-cat-orange", label: "ส้มอ่อน" },
  "light-lime": { tile: "border border-cat-lime/40 bg-cat-lime-soft text-cat-lime", label: "เขียวมะนาวอ่อน" },
  "light-green": { tile: "border border-cat-green/40 bg-cat-green-soft text-cat-green", label: "เขียวอ่อน" },
  "light-teal": { tile: "border border-cat-teal/40 bg-cat-teal-soft text-cat-teal", label: "เขียวน้ำทะเลอ่อน" },
  "light-blue": { tile: "border border-cat-blue/40 bg-cat-blue-soft text-cat-blue", label: "ฟ้าอ่อน" },
  "light-purple": { tile: "border border-cat-purple/40 bg-cat-purple-soft text-cat-purple", label: "ม่วงอ่อน" },
} as const;

export type WidgetColorKey = keyof typeof widgetColors;
export const widgetColorKeys = Object.keys(widgetColors) as WidgetColorKey[];
