/** Vercel runs this for every deploy, through `vercel.json`. */

// Only the real app changes its database. A preview of a branch must not.
if (process.env.VERCEL_ENV === "production") await import("../src/db/migrate");

const result = await Bun.build({
  entrypoints: ["src/vercel.ts"],
  outdir: "dist",
  target: "bun",
  sourcemap: "inline",
  define: { "process.env.VERCEL": '"1"' },
  plugins: [
    {
      name: "turso-over-https",
      // The usual client needs a file made for one kind of computer, which does not reach Vercel.
      // It is only needed for a local database file.
      setup: (build) => {
        build.onResolve({ filter: /^@libsql\/client$/ }, () => ({
          path: Bun.resolveSync("@libsql/client/web", process.cwd()),
        }));
      },
    },
  ],
});
for (const { path } of result.outputs) console.log(`Built ${path}`);

export {};
