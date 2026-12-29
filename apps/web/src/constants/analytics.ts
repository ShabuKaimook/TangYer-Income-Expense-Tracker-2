export const ANALYTICS_PERIODS = ["7d", "1m", "6m", "12m"] as const;
export type AnalyticsPeriod = (typeof ANALYTICS_PERIODS)[number];
