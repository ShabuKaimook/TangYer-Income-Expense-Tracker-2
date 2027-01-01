import { expect, test } from "bun:test";
import { eq } from "drizzle-orm";
import { createApp } from "@/app";
import type { PasswordLink } from "@/utils/email";
import { createDiskStorage } from "@/utils/image-storage";
import { createTestApp, ME } from "../../../test/app";

const { database } = await createTestApp();
const links: PasswordLink[] = [];
const allowedEmails = ["mom@example.com", "dad@example.com"];
const openApp = (limitRequests = false) =>
  createApp(database, createDiskStorage("unused"), {
    google: null,
    allowedEmails,
    limitRequests,
    sendPasswordLink: async (link) => void links.push(link),
  });
const app = openApp();

/** A browser: it keeps its cookie. */
const createBrowser = (target = app) => {
  let cookie = "";
  return async (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) => {
    const response = await target.handle(
      new Request(`http://localhost:5173/api${path}`, {
        method,
        headers: {
          origin: "http://localhost:5173",
          "content-type": "application/json",
          cookie,
          ...headers,
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
    );
    const sent = response.headers.getSetCookie();
    if (sent.length > 0) cookie = sent.map((value) => value.split(";")[0]).join("; ");
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : null, cookies: sent };
  };
};
const askLink = async (email: string) => {
  links.length = 0;
  const { status, body } = await createBrowser()("POST", "/auth/request-password-reset", { email });
  await Bun.sleep(5);
  return { status, body, token: links[0]?.url.split("#token=")[1] };
};
const setPassword = async (email: string, newPassword: string) => {
  const { token } = await askLink(email);
  return createBrowser()("POST", "/auth/reset-password", { token, newPassword });
};
const usersWith = (email: string) => database.db.$count(database.tables.users, eq(database.tables.users.email, email));

test("an allowed person sets a password with the link, signs in, and gets the default categories", async () => {
  expect(await usersWith("mom@example.com")).toBe(0);
  const { token } = await askLink("Mom@Example.com");
  expect(links).toEqual([{ email: "mom@example.com", url: `http://localhost:5173/set-password#token=${token}` }]);
  const browser = createBrowser();
  expect((await browser("POST", "/auth/reset-password", { token, newPassword: "mom-secret-1" })).status).toBe(200);

  const signedIn = await browser("POST", "/auth/sign-in/email", { email: "MOM@example.com", password: "mom-secret-1" });
  expect(signedIn.status).toBe(200);
  expect(signedIn.cookies[0]).toMatch(/HttpOnly/);
  expect(signedIn.cookies[0]).toMatch(/SameSite=Lax/);
  expect((await browser("GET", "/me")).body).toEqual({ name: "Mom", email: "mom@example.com" });
  expect((await browser("GET", "/categories")).body).toHaveLength(8);

  expect((await browser("POST", "/auth/sign-out", {})).status).toBe(200);
  expect((await browser("GET", "/me")).status).toBe(401);
});

test("create account uses the name that was written", async () => {
  const input = { email: "dad@example.com", name: "  พ่อ  " };
  await createBrowser()("POST", "/auth/request-password-reset", input);
  const [dad] = await database.db
    .select()
    .from(database.tables.users)
    .where(eq(database.tables.users.email, input.email));
  expect(dad?.name).toBe("พ่อ");
  // Someone else cannot change it by asking again.
  await createBrowser()("POST", "/auth/request-password-reset", { ...input, name: "X" });
  const again = await database.db
    .select()
    .from(database.tables.users)
    .where(eq(database.tables.users.email, input.email));
  expect(again.map(({ name }) => name)).toEqual(["พ่อ"]);
  await database.db.delete(database.tables.verifications);
  await database.db.delete(database.tables.users).where(eq(database.tables.users.email, input.email));
});

test("a link works once, and only its hash is saved", async () => {
  const { token } = await askLink("mom@example.com");
  const saved = JSON.stringify(await database.db.select().from(database.tables.verifications));
  expect(saved).not.toContain(token!);
  const use = () => createBrowser()("POST", "/auth/reset-password", { token, newPassword: "mom-secret-2" });
  expect((await use()).status).toBe(200);
  expect(await use()).toMatchObject({ status: 400, body: { error: { code: "invalid", reason: "INVALID_TOKEN" } } });
});

test("nobody else gets a link or a user, and the answer does not show it", async () => {
  const known = await askLink("mom@example.com");
  for (const email of ["stranger@example.com", "dev@example.com"]) {
    const answer = await askLink(email);
    expect(answer).toEqual({ status: known.status, body: known.body, token: undefined });
  }
  expect(await usersWith("stranger@example.com")).toBe(0);
});

test("there is no sign-up", async () => {
  const input = { email: "dad@example.com", password: "dad-secret-1", name: "Dad" };
  expect((await createBrowser()("POST", "/auth/sign-up/email", input)).status).toBeGreaterThanOrEqual(400);
  expect(await usersWith("dad@example.com")).toBe(0);
});

test("a wrong password and an unknown email give the same answer", async () => {
  const wrong = await createBrowser()("POST", "/auth/sign-in/email", {
    email: "mom@example.com",
    password: "nope-nope",
  });
  const unknown = await createBrowser()("POST", "/auth/sign-in/email", {
    email: "x@example.com",
    password: "nope-nope",
  });
  expect(wrong).toMatchObject({ status: 401, body: { error: { code: "unauthorized" } } });
  expect(unknown).toEqual(wrong);
});

test("a new password signs out every other device", async () => {
  await setPassword("mom@example.com", "mom-secret-3");
  const phone = createBrowser();
  await phone("POST", "/auth/sign-in/email", { email: "mom@example.com", password: "mom-secret-3" });
  expect((await phone("GET", "/me")).status).toBe(200);
  await setPassword("mom@example.com", "mom-secret-4");
  expect((await phone("GET", "/me")).status).toBe(401);
});

test("taking an email off the list ends its access at once, and the data stays", async () => {
  await setPassword("dad@example.com", "dad-secret-1");
  const browser = createBrowser();
  const signIn = () => browser("POST", "/auth/sign-in/email", { email: "dad@example.com", password: "dad-secret-1" });
  await signIn();
  expect((await browser("GET", "/me")).status).toBe(200);
  allowedEmails.pop();
  expect((await browser("GET", "/me")).status).toBe(401);
  expect((await signIn()).status).toBe(403);
  allowedEmails.push("dad@example.com");
  expect((await browser("GET", "/me")).status).toBe(200);
});

test("each person only sees their own data", async () => {
  await setPassword("mom@example.com", "mom-secret-5");
  const [mom, dad] = [createBrowser(), createBrowser()];
  await mom("POST", "/auth/sign-in/email", { email: "mom@example.com", password: "mom-secret-5" });
  await dad("POST", "/auth/sign-in/email", { email: "dad@example.com", password: "dad-secret-1" });
  const account = { bank: "KBANK", accountMasked: "xxx-x-x1234-x", accountName: "Mom" };
  await mom("POST", "/accounts", account);
  expect((await mom("GET", "/accounts")).body).toHaveLength(1);
  expect((await dad("GET", "/accounts")).body).toEqual([]);
  // Only the cookie counts. A caller cannot say who they are.
  expect((await dad("GET", "/me", undefined, { "x-user-id": ME })).body.email).toBe("dad@example.com");
});

test("a changed cookie or another website is refused", async () => {
  expect((await createBrowser()("GET", "/me", undefined, { cookie: "better-auth.session_token=abc.def" })).status).toBe(
    401,
  );
  const input = { email: "mom@example.com", redirectTo: "https://evil.example.com" };
  expect((await createBrowser()("POST", "/auth/request-password-reset", input)).status).toBe(403);
  const browser = createBrowser();
  await browser("POST", "/auth/sign-in/email", { email: "mom@example.com", password: "mom-secret-5" });
  const evil = await browser("POST", "/auth/sign-out", {}, { origin: "https://evil.example.com" });
  expect(evil.status).toBe(403);
});

test("too many tries are stopped", async () => {
  const browser = createBrowser(openApp(true));
  const statuses: number[] = [];
  for (let index = 0; index < 11; index++) {
    // A caller cannot get more tries by making up an address.
    const headers = { "x-client-ip": `10.0.0.${index}`, "x-forwarded-for": `10.0.0.${index}` };
    const input = { email: "mom@example.com", password: "wrong-wrong" };
    statuses.push((await browser("POST", "/auth/sign-in/email", input, headers)).status);
  }
  expect(statuses).toEqual([...Array(10).fill(401), 429]);
});

test("stays signed in for 400 days, and each day of use starts that again", async () => {
  await setPassword("dad@example.com", "dad-secret-1");
  const browser = createBrowser();
  const login = { email: "dad@example.com", password: "dad-secret-1" };
  expect((await browser("POST", "/auth/sign-in/email", login)).cookies[0]).toContain("Max-Age=34560000");
  expect((await browser("GET", "/me")).cookies).toEqual([]);

  // A login from when it was 30 days.
  const { sessions } = database.tables;
  await database.db.update(sessions).set({ expiresAt: new Date(Date.now() + 29 * 86_400_000) });
  expect((await browser("GET", "/me")).cookies.join()).toContain("Max-Age=34560000");
});
