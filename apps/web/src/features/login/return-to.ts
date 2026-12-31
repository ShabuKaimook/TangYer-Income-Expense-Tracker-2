/** The page someone wanted before the login. Only a path inside this app, never another website. */
export const safePath = (path: unknown): string | undefined => {
  if (typeof path !== "string" || !path.startsWith("/")) return undefined;
  const { origin, pathname, search } = new URL(path, "http://app.invalid");
  return origin === "http://app.invalid" ? pathname + search : undefined;
};
