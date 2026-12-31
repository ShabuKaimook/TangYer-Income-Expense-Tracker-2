import { expect, test } from "bun:test";

const online = {
  VERCEL: "1",
  VERCEL_PROJECT_PRODUCTION_URL: "tangyer.vercel.app",
  AUTH_SECRET: "x".repeat(32),
  DATABASE_URL: "libsql://name.turso.io",
  S3_ENDPOINT: "https://account.r2.cloudflarestorage.com/slips",
  S3_BUCKET: "slips",
  S3_ACCESS_KEY_ID: "id",
  S3_SECRET_ACCESS_KEY: "secret",
};

/** The settings are read once at the start, so each case is its own process. */
const load = (values: Record<string, string>) => {
  const script = `const { env } = await import("${import.meta.dir}/env.ts"); console.log(JSON.stringify(env));`;
  // An empty value wins from the `.env` file of the person who runs the tests.
  const empty = Object.fromEntries([...Object.keys(online), "APP_URL"].map((name) => [name, ""]));
  const { stdout, stderr } = Bun.spawnSync(["bun", "-e", script], {
    env: { PATH: process.env.PATH, ...empty, ...values },
  });
  return { env: JSON.parse(stdout.toString() || "null"), error: stderr.toString() };
};

test("on your own computer nothing is needed", () => {
  const { env } = load({});
  expect(env).toMatchObject({ isVercel: false, bucket: null, appUrl: "http://localhost:5173", isDevelopment: true });
});

test("on Vercel the address is known, and the endpoint may have the bucket behind it", () => {
  const { env } = load(online);
  expect(env).toMatchObject({ isVercel: true, appUrl: "https://tangyer.vercel.app", isDevelopment: false });
  expect(env.bucket.endpoint).toBe("https://account.r2.cloudflarestorage.com");
  expect(load({ ...online, APP_URL: "https://money.example.com/" }).env.appUrl).toBe("https://money.example.com");
});

test("on Vercel a missing setting says what to do", () => {
  expect(load({ ...online, DATABASE_URL: "" }).error).toContain("set DATABASE_URL to Turso or Postgres");
  expect(load({ ...online, S3_BUCKET: "" }).error).toContain("Set S3_ENDPOINT, S3_BUCKET");
  expect(load({ ...online, AUTH_SECRET: "" }).error).toContain("AUTH_SECRET must have");
  expect(load({ ...online, VERCEL_PROJECT_PRODUCTION_URL: "" }).error).toContain("Set APP_URL");
});

test("half a bucket is a mistake everywhere", () => {
  expect(load({ S3_BUCKET: "slips" }).error).toContain("Set S3_ENDPOINT, S3_BUCKET");
});
