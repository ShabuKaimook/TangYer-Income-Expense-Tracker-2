export type Bank = {
  /** Saved with an account. The AI answers with it too. */
  code: string;
  /** What people see, and what the AI looks for on a slip. */
  name: string;
};

/** Add a bank that is missing with `EXTRA_BANKS` in `.env`, or here for everyone. */
export const BANKS: readonly Bank[] = [
  { code: "KBANK", name: "กสิกรไทย" },
  { code: "SCB", name: "ไทยพาณิชย์" },
  { code: "BBL", name: "กรุงเทพ" },
  { code: "KTB", name: "กรุงไทย" },
  { code: "BAY", name: "กรุงศรีอยุธยา" },
  { code: "TTB", name: "ทหารไทยธนชาต" },
  { code: "GSB", name: "ออมสิน" },
  { code: "BAAC", name: "ธ.ก.ส." },
  { code: "GHB", name: "อาคารสงเคราะห์" },
  { code: "KKP", name: "เกียรตินาคินภัทร" },
  { code: "CIMBT", name: "ซีไอเอ็มบี ไทย" },
  { code: "TISCO", name: "ทิสโก้" },
  { code: "LHB", name: "แลนด์ แอนด์ เฮ้าส์" },
  { code: "UOB", name: "ยูโอบี" },
];
