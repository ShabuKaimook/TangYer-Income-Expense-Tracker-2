import type { SlipService } from "@/modules/slip/slip.service";
import type { GuessedPart } from "@/modules/slip/slip-values";
import { AppError, type ErrorCode } from "@/utils/errors";

type Uploaded = Awaited<ReturnType<SlipService["upload"]>>;

const types = { expense: "รายจ่าย", income: "รายรับ", transfer: "โอน" } as const;
const parts: Record<GuessedPart, string> = {
  type: "ประเภท",
  name: "ชื่อ",
  category: "หมวดหมู่",
  date: "วันที่",
  account: "บัญชี",
};

const baht = (satang: number) =>
  `฿${(satang / 100).toLocaleString("en-US", { minimumFractionDigits: satang % 100 ? 2 : 0 })}`;

/** The iPhone shows this text in a notification, so the Shortcut needs no logic of its own. */
export const messageOf = (result: Uploaded) => {
  if (result.status === "unreadable") return "อ่านจำนวนเงินไม่ได้ ยังไม่ได้บันทึก ลองอีกครั้งหรือจดเองในแอป";
  if (result.status === "needs_review") return "รับสลิปแล้ว เปิดแอปเพื่อกรอกรายละเอียด";

  const { transaction, guessed } = result;
  const category = transaction.category ? ` (${transaction.category.name})` : "";
  const saved = `บันทึก${types[transaction.type as keyof typeof types]} ${baht(transaction.amountSatang)} ${transaction.name}${category}`;
  return guessed.length ? `${saved}\nเดาให้: ${guessed.map((part) => parts[part]).join(", ")}` : saved;
};

const errors: Partial<Record<ErrorCode, string>> = {
  unauthorized: "รหัสเชื่อมต่อไม่ถูกต้องหรือเลิกใช้แล้ว สร้างรหัสใหม่ในแอปแล้วใส่ในคำสั่งลัด",
  conflict: "เคยส่งสลิปนี้แล้ว ไม่ได้บันทึกซ้ำ",
  invalid: "ส่งได้เฉพาะรูปที่ไม่เกิน 4 MB",
};

export const errorMessageOf = (error: unknown) =>
  (error instanceof AppError && errors[error.code]) || "ส่งสลิปไม่สำเร็จ ลองอีกครั้ง";
