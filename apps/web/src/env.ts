/** The only file that reads `import.meta.env`. Everyone can read `VITE_` values, so never put a secret here. */
const loadEnv = () => {
  const readApiUrl = () => {
    const url = import.meta.env.VITE_API_URL || "/api";
    return url.replace(/\/$/, "");
  };

  return {
    apiUrl: readApiUrl(),
    /** Runs the app without the API. Nothing is saved. */
    useSampleData: import.meta.env.VITE_SAMPLE_DATA === "true",
    isDev: Boolean(import.meta.env.DEV),
  };
};

export const env = loadEnv();
