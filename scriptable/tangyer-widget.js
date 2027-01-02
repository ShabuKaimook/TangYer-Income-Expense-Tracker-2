// TangYer widgets for Scriptable (https://scriptable.app)
//
// 1. Run this script once and paste your connection code (Settings > Home Screen widget in the app).
// 2. Add a medium Scriptable widget to the Home Screen and choose this script.
//    It shows this month. For "safe to spend today", write  today  in the widget's Parameter.

/** The app fills this in when you copy the script there. */
const DEFAULT_ADDRESS = "";

const SETTINGS_KEY = "tangyer-widget";
const REFRESH_MINUTES = 30;

// The colors of the categories in the app. Dark cards have light dots and bars, and light cards have dark ones.
const DARK = {
  orange: "#934f00",
  blue: "#0f68a2",
  pink: "#94436d",
  indigo: "#545aa6",
  purple: "#7c4c92",
  teal: "#007176",
  green: "#2a7538",
  lime: "#586d03",
  gray: "#5a635b",
};
const LIGHT = {
  orange: "#ffb27a",
  blue: "#8fd3ff",
  pink: "#ffa9cf",
  indigo: "#bcc5ff",
  purple: "#e0b6f8",
  teal: "#7fe3e8",
  green: "#a8ecaf",
  lime: "#d8ec8f",
  gray: "#dbe3dd",
};

/** The card that people choose in the app. Green is the one of the app itself. */
const DARK_CARDS = { ...DARK, green: "#2e8552" };
const LIGHT_CARDS = {
  white: "#ffffff",
  "light-pink": "#ffe4f0",
  "light-orange": "#ffe8d6",
  "light-lime": "#e9f1d7",
  "light-green": "#def4e0",
  "light-teal": "#d3f4f6",
  "light-blue": "#daf0ff",
  "light-purple": "#f6e6fe",
};
/** `warm` is for expenses, and anything over the budget. */
const ON_DARK = { text: "#ffffff", quiet: "#e4f5e9", income: "#c9f5cf", warm: "#ffc7a6", categories: LIGHT };
const ON_LIGHT = { text: "#17241c", quiet: "#4a554e", income: "#1c6637", warm: "#964009", categories: DARK };

/** `share` of 0.8 keeps 80% of the light. */
const darken = (hex, share) =>
  `#${[1, 3, 5]
    .map((at) => Math.round(parseInt(hex.slice(at, at + 2), 16) * share))
    .map((part) => part.toString(16).padStart(2, "0"))
    .join("")}`;

const cardColors = (name) => {
  const light = LIGHT_CARDS[name];
  const background = light ?? DARK_CARDS[name] ?? DARK_CARDS.green;
  const [corner, pill, track] = light ? [0.97, 0.94, 0.86] : [0.9, 0.8, 0.67];
  return {
    background,
    corner: darken(background, corner),
    pill: darken(background, pill),
    track: darken(background, track),
    ...(light ? ON_LIGHT : ON_DARK),
  };
};

/** Changes to the chosen card before each widget is drawn. */
const COLORS = cardColors("green");
const categoryColor = (name) => COLORS.categories[name] ?? COLORS.categories.gray;

const MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
const SIGNS = { income: "+", expense: "-", transfer: "" };

const VIEWS = { month: "/widgets/month", today: "/widgets/safe-to-spend" };

const color = (hex) => new Color(hex);

/** Whole baht, so the numbers fit. */
const baht = (satang) => {
  const digits = String(Math.round(Math.abs(satang) / 100)).replace(/\B(?=(\d{3})+$)/g, ",");
  return `${satang <= -50 ? "-" : ""}฿${digits}`;
};

const monthName = (month) => {
  const [year, number] = month.split("-").map(Number);
  return `${MONTHS[number - 1]} ${year + 543}`;
};

// Settings: in the Keychain of this iPhone, never in the script.

const readSettings = () => (Keychain.contains(SETTINGS_KEY) ? JSON.parse(Keychain.get(SETTINGS_KEY)) : null);

const cleanAddress = (text) => {
  const address = text
    .trim()
    .replace(/\/+$/, "")
    .replace(/\/api$/, "");
  return /^https?:\/\//.test(address) ? address : `https://${address}`;
};

// Loading: the last answer is kept, so the widget still shows something without internet.

const files = FileManager.local();
const cachePath = (view) => files.joinPath(files.cacheDirectory(), `tangyer-${view}.json`);

const readCache = (view) => (files.fileExists(cachePath(view)) ? JSON.parse(files.readString(cachePath(view))) : null);

const clearCache = () => {
  for (const view of Object.keys(VIEWS)) if (files.fileExists(cachePath(view))) files.remove(cachePath(view));
};

const request = async ({ address, token }, view) => {
  const call = new Request(`${address}/api${VIEWS[view]}`);
  call.headers = { Authorization: `Bearer ${token}` };
  call.timeoutInterval = 15;
  // Only for trying it at home, such as http://192.168.1.5:3000.
  call.allowInsecureRequest = address.startsWith("http://");
  const answer = await call.loadJSON();
  return { status: call.response.statusCode, answer };
};

/** `{ data, time }`, or `{ problem }` with what to do. */
const load = async (view) => {
  const settings = readSettings();
  if (!settings) return { problem: "เปิดสคริปต์นี้ในแอป Scriptable เพื่อเชื่อมต่อ" };
  try {
    const { status, answer } = await request(settings, view);
    if (status === 401) {
      clearCache();
      return { problem: "รหัสเชื่อมต่อใช้ไม่ได้แล้ว เปิดสคริปต์นี้เพื่อใส่รหัสใหม่" };
    }
    if (status !== 200) throw new Error(`Status ${status}`);
    const loaded = { data: answer, time: Date.now() };
    files.writeString(cachePath(view), JSON.stringify(loaded));
    return loaded;
  } catch {
    const cached = readCache(view);
    return cached ? { ...cached, old: true } : { problem: "โหลดข้อมูลไม่สำเร็จ จะลองใหม่ให้เอง" };
  }
};

// Drawing

const addText = (stack, text, { size = 13, hex = COLORS.text, bold = false } = {}) => {
  const line = stack.addText(text);
  line.font = bold ? Font.semiboldSystemFont(size) : Font.systemFont(size);
  line.textColor = color(hex);
  line.lineLimit = 1;
  line.minimumScaleFactor = 0.6;
  return line;
};

const addRow = (stack) => {
  const row = stack.addStack();
  row.layoutHorizontally();
  row.centerAlignContent();
  return row;
};

const addColumn = (stack, width) => {
  const column = stack.addStack();
  column.layoutVertically();
  column.size = new Size(width, 0);
  return column;
};

/** Shortens the name, so there is always room for the amount. Thai vowels and tones above or below take no width. */
const shorten = (name, amount) => {
  const room = 16 - amount.length;
  let width = 0;
  let short = "";
  for (const letter of name) {
    if (!/\p{M}/u.test(letter)) width += 1;
    if (width > room) return `${short.trimEnd()}…`;
    short += letter;
  }
  return name;
};

const addDot = (row, name) => {
  addText(row, "●", { size: 11, hex: categoryColor(name) });
  row.addSpacer(5);
};

/** An amount in a darker box, like in the app. */
const addPill = (stack, label, amount, hex) => {
  const pill = addRow(stack);
  pill.backgroundColor = color(COLORS.pill);
  pill.cornerRadius = 7;
  pill.setPadding(2, 8, 2, 8);
  addText(pill, label, { size: 12, hex: COLORS.quiet });
  pill.addSpacer(5);
  addText(pill, amount, { size: 13, bold: true, hex });
};

/** Orange when more than everything is used. */
const addBar = (stack, part, whole, width, hex = COLORS.income) => {
  const height = 6;
  const share = whole > 0 ? Math.min(1, Math.max(0, part / whole)) : part > 0 ? 1 : 0;
  const draw = new DrawContext();
  draw.size = new Size(width, height);
  draw.opaque = false;
  draw.respectScreenScale = true;
  const fill = (size, hex) => {
    const path = new Path();
    path.addRoundedRect(new Rect(0, 0, size, height), height / 2, height / 2);
    draw.addPath(path);
    draw.setFillColor(color(hex));
    draw.fillPath();
  };
  fill(width, COLORS.track);
  if (share > 0) fill(Math.max(height, width * share), part > whole ? COLORS.warm : hex);
  const image = stack.addImage(draw.getImage());
  image.imageSize = new Size(width, height);
};

/** Says how old the numbers are when there was no internet. */
const addTitle = (stack, title, { time, old }) => {
  const clock = new Date(time);
  const at = `${String(clock.getHours()).padStart(2, "0")}:${String(clock.getMinutes()).padStart(2, "0")}`;
  addText(stack, old ? `ข้อมูลเมื่อ ${at}` : title, { size: 12, hex: COLORS.quiet });
};

const LEFT = 138;
const RIGHT = 150;

const drawMonth = (widget, loaded) => {
  const { month, netSatang, incomeSatang, expenseSatang, budgetSatang, latest } = loaded.data;
  const row = widget.addStack();
  row.layoutHorizontally();

  const left = addColumn(row, LEFT);
  addTitle(left, `คงเหลือ ${monthName(month)}`, loaded);
  addText(left, baht(netSatang), { size: 26, bold: true, hex: netSatang < 0 ? COLORS.warm : COLORS.text });
  left.addSpacer(4);
  addPill(left, "รับ", baht(incomeSatang), COLORS.income);
  left.addSpacer(4);
  addPill(left, "จ่าย", baht(expenseSatang), COLORS.warm);
  left.addSpacer();
  if (budgetSatang === null) addText(left, "ยังไม่ได้ตั้งงบ", { size: 12, hex: COLORS.quiet });
  else {
    const budgetLeft = budgetSatang - expenseSatang;
    const over = budgetLeft < 0;
    addText(left, over ? `เกินงบ ${baht(-budgetLeft)}` : `งบเหลือ ${baht(budgetLeft)}`, {
      size: 12,
      hex: over ? COLORS.warm : COLORS.quiet,
    });
    left.addSpacer(4);
    addBar(left, expenseSatang, budgetSatang, LEFT);
  }

  row.addSpacer();
  const right = addColumn(row, RIGHT);
  addText(right, "ล่าสุด", { size: 12, hex: COLORS.quiet });
  if (latest.length === 0) {
    right.addSpacer(6);
    addText(right, "ยังไม่มีรายการ");
  }
  for (const item of latest) {
    right.addSpacer(9);
    const line = addRow(right);
    const amount = `${SIGNS[item.type]}${baht(item.amountSatang)}`;
    addDot(line, item.color);
    addText(line, shorten(item.name, amount)).minimumScaleFactor = 1;
    line.addSpacer(6);
    line.addSpacer();
    addText(line, amount, {
      bold: true,
      hex: item.type === "income" ? COLORS.income : COLORS.text,
    });
  }
  right.addSpacer();
};

const drawToday = (widget, loaded) => {
  const { dailySatang, leftSatang, daysLeft, budgetSatang, topCategories } = loaded.data;
  const row = widget.addStack();
  row.layoutHorizontally();

  const left = addColumn(row, LEFT);
  addTitle(left, "วันนี้ใช้ได้", loaded);
  if (dailySatang === null) {
    left.addSpacer(6);
    const help = addText(left, "ตั้งงบรายเดือนในแอปก่อน");
    help.lineLimit = 2;
  } else {
    const over = leftSatang < 0;
    addText(left, baht(dailySatang), { size: 30, bold: true, hex: over ? COLORS.warm : COLORS.text });
    left.addSpacer(4);
    addPill(left, over ? "เกินงบ" : "งบเหลือ", baht(Math.abs(leftSatang)), over ? COLORS.warm : COLORS.income);
    left.addSpacer(5);
    addText(left, daysLeft === 1 ? "วันสุดท้ายของเดือน" : `อีก ${daysLeft} วัน`, { hex: COLORS.quiet });
    left.addSpacer();
    addBar(left, budgetSatang - leftSatang, budgetSatang, LEFT);
  }

  row.addSpacer();
  const right = addColumn(row, RIGHT);
  addText(right, "ใช้มากที่สุดเดือนนี้", { size: 12, hex: COLORS.quiet });
  if (topCategories.length === 0) {
    right.addSpacer(6);
    addText(right, "ยังไม่มีรายจ่าย");
  }
  // Without a budget of its own, a category is compared with the largest one.
  const largest = topCategories[0]?.amountSatang ?? 0;
  for (const category of topCategories) {
    right.addSpacer(7);
    const line = addRow(right);
    addDot(line, category.color);
    addText(line, shorten(category.name, baht(category.amountSatang))).minimumScaleFactor = 1;
    line.addSpacer(6);
    line.addSpacer();
    addText(line, baht(category.amountSatang), { bold: true });
    right.addSpacer(3);
    addBar(right, category.amountSatang, category.budgetSatang ?? largest, RIGHT, categoryColor(category.color));
  }
  right.addSpacer();
};

/** One color with a darker curve in the corner. iOS stretches it to the size of the widget. */
const drawBackground = () => {
  const draw = new DrawContext();
  draw.size = new Size(676, 316);
  draw.opaque = true;
  draw.setFillColor(color(COLORS.background));
  draw.fillRect(new Rect(0, 0, 676, 316));
  draw.setFillColor(color(COLORS.corner));
  draw.fillEllipse(new Rect(476, -200, 400, 400));
  return draw.getImage();
};

const createWidget = async (view) => {
  const loaded = await load(view);
  Object.assign(COLORS, cardColors(loaded.data?.cardColor));
  const widget = new ListWidget();
  widget.backgroundColor = color(COLORS.background);
  widget.backgroundImage = drawBackground();
  widget.setPadding(14, 16, 14, 16);
  widget.refreshAfterDate = new Date(Date.now() + REFRESH_MINUTES * 60 * 1000);
  if (loaded.problem) {
    addText(widget, "TangYer", { size: 16, bold: true });
    widget.addSpacer(6);
    addText(widget, loaded.problem, { hex: COLORS.quiet }).lineLimit = 3;
    return widget;
  }
  widget.url = loaded.data.appUrl;
  if (view === "today") drawToday(widget, loaded);
  else drawMonth(widget, loaded);
  return widget;
};

// In the Scriptable app: connect, then try the widgets.

const say = async (title, message) => {
  const alert = new Alert();
  alert.title = title;
  alert.message = message;
  alert.addAction("ตกลง");
  await alert.present();
};

const connect = async () => {
  const alert = new Alert();
  alert.title = "เชื่อมต่อ TangYer";
  alert.message = "สร้างรหัสในแอปที่ ตั้งค่า > วิดเจ็ตหน้าจอโฮม แล้ววางที่นี่";
  alert.addTextField("ที่อยู่แอป เช่น https://tangyer.vercel.app", readSettings()?.address ?? DEFAULT_ADDRESS);
  alert.addSecureTextField("รหัสเชื่อมต่อ");
  alert.addAction("เชื่อมต่อ");
  alert.addCancelAction("ยกเลิก");
  if ((await alert.presentAlert()) === -1) return false;
  const settings = { address: cleanAddress(alert.textFieldValue(0)), token: alert.textFieldValue(1).trim() };
  try {
    const { status } = await request(settings, "month");
    if (status === 200) {
      clearCache();
      Keychain.set(SETTINGS_KEY, JSON.stringify(settings));
      return true;
    }
    await say("เชื่อมต่อไม่สำเร็จ", status === 401 ? "รหัสไม่ถูกต้อง หรือถูกยกเลิกแล้ว" : `แอปตอบกลับว่า ${status}`);
  } catch {
    await say("เชื่อมต่อไม่สำเร็จ", "เช็กที่อยู่แอปและอินเทอร์เน็ต แล้วลองอีกครั้ง");
  }
  return false;
};

const openMenu = async () => {
  const menu = new Alert();
  menu.title = "TangYer";
  menu.addAction("ดูวิดเจ็ตเดือนนี้");
  menu.addAction("ดูวิดเจ็ตวันนี้ใช้ได้");
  menu.addAction("เปลี่ยนรหัสเชื่อมต่อ");
  menu.addCancelAction("ปิด");
  const choice = await menu.presentSheet();
  if (choice === 0) await (await createWidget("month")).presentMedium();
  if (choice === 1) await (await createWidget("today")).presentMedium();
  if (choice === 2) await connect();
};

// A Shortcut can run this script too, without opening the app. iOS then loads the widgets again.
if (!config.runsInApp) {
  const parameter = String(args.widgetParameter ?? "")
    .trim()
    .toLowerCase();
  Script.setWidget(await createWidget(parameter === "today" ? "today" : "month"));
} else if (readSettings() || (await connect())) {
  await openMenu();
}
Script.complete();
