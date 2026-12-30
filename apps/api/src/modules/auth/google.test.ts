import { afterAll, beforeEach, expect, spyOn, test } from "bun:test";
import { eq } from "drizzle-orm";
import { createApp } from "@/app";
import { createDiskStorage } from "@/utils/image-storage";
import { createTestApp } from "../../../test/app";

const WEB = "http://localhost:5173";
const { database } = await createTestApp();
const { loginMethods, users } = database.tables;
const openApp = (google: { clientId: string; clientSecret: string } | null) =>
  createApp(database, createDiskStorage("unused"), {
    google,
    allowedEmails: ["mom@gmail.com", "dad@gmail.com"],
    limitRequests: false,
    sendPasswordLink: async () => {},
  });
const app = openApp({ clientId: "id", clientSecret: "secret" });

/** Stands in for Google: gives back whoever is set here. */
let person = { sub: "1", email: "mom@gmail.com", email_verified: true, name: "Mom" };
const realFetch = globalThis.fetch;
const google = spyOn(globalThis, "fetch").mockImplementation((async (
  input: string | URL | Request,
  init?: RequestInit,
) => {
  const url = input instanceof Request ? input.url : String(input);
  if (!url.startsWith("https://oauth2.googleapis.com/token")) return realFetch(input, init);
  const part = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const id_token = `${part({ alg: "RS256" })}.${part({ iss: "https://accounts.google.com", aud: "id", ...person })}.x`;
  return Response.json({ access_token: "google-key", refresh_token: "google-key", id_token, token_type: "Bearer" });
}) as typeof fetch);
afterAll(() => google.mockRestore());
beforeEach(() => {
  person = { sub: "1", email: "mom@gmail.com", email_verified: true, name: "Mom" };
});

const send = (path: string, cookie = "", body?: unknown, target = app) =>
  target.handle(
    new Request(`${WEB}/api${path}`, {
      method: body ? "POST" : "GET",
      headers: { "x-user-id": "none", origin: WEB, "content-type": "application/json", cookie },
      body: body ? JSON.stringify(body) : undefined,
    }),
  );
const cookiesOf = (response: Response) =>
  response.headers
    .getSetCookie()
    .map((value) => value.split(";")[0])
    .join("; ");

/** Presses the button, says yes at Google, and comes back. */
const signIn = async () => {
  const start = await send("/auth/sign-in/social", "", { provider: "google", callbackURL: `${WEB}/` });
  const url = new URL(((await start.json()) as { url: string }).url);
  const back = await send(`/auth/callback/google?code=c&state=${url.searchParams.get("state")}`, cookiesOf(start));
  return { url, target: back.headers.get("location"), cookie: cookiesOf(back) };
};
const me = async (cookie: string) => (await send("/me", cookie)).json();

test("an allowed Google account signs in and gets the default categories", async () => {
  const { url, target, cookie } = await signIn();
  expect(url.origin).toBe("https://accounts.google.com");
  expect(url.searchParams.get("redirect_uri")).toBe(`${WEB}/api/auth/callback/google`);
  expect(target).toBe(`${WEB}/`);
  expect(await me(cookie)).toEqual({ name: "Mom", email: "mom@gmail.com" });
  expect(await (await send("/categories", cookie)).json()).toHaveLength(8);
});

test("signing in again keeps the same user, and the keys of Google are never saved", async () => {
  await signIn();
  await signIn();
  expect(await database.db.$count(users, eq(users.email, "mom@gmail.com"))).toBe(1);
  expect(JSON.stringify(await database.db.select().from(loginMethods))).not.toContain("google-key");
  expect(await database.db.select().from(loginMethods)).toMatchObject([{ idToken: null, accountId: "1" }]);
});

test("someone who used an email before keeps their user", async () => {
  await database.db.insert(users).values({ id: "dad", name: "Dad", email: "dad@gmail.com" });
  person = { sub: "2", email: "dad@gmail.com", email_verified: true, name: "Dad" };
  const { cookie } = await signIn();
  expect(await me(cookie)).toEqual({ name: "Dad", email: "dad@gmail.com" });
  expect(await database.db.$count(users, eq(users.email, "dad@gmail.com"))).toBe(1);
});

test("other people and unproven emails go back to the login page, and no user is made", async () => {
  person = { sub: "3", email: "stranger@gmail.com", email_verified: true, name: "X" };
  const stranger = await signIn();
  expect(stranger.target).toStartWith(`${WEB}/login?error=EMAIL_NOT_ALLOWED`);
  expect(await me(stranger.cookie)).toMatchObject({ error: { code: "unauthorized" } });
  expect(await database.db.$count(users, eq(users.email, "stranger@gmail.com"))).toBe(0);

  person = { sub: "4", email: "mom@gmail.com", email_verified: false, name: "X" };
  const unproven = await signIn();
  expect(unproven.target).toStartWith(`${WEB}/login?error=`);
  expect(await me(unproven.cookie)).toMatchObject({ error: { code: "unauthorized" } });
});

test("only one login is on", async () => {
  const input = { email: "mom@gmail.com", password: "mom-secret-1" };
  expect(await (await send("/auth/method")).json()).toEqual({ method: "google" });
  for (const path of ["/auth/sign-in/email", "/auth/request-password-reset", "/auth/reset-password"])
    expect((await send(path, "", input)).status).toBe(404);

  const withPassword = openApp(null);
  expect(await (await send("/auth/method", "", undefined, withPassword)).json()).toEqual({ method: "password" });
  expect((await send("/auth/sign-in/social", "", { provider: "google" }, withPassword)).status).toBe(404);
});
