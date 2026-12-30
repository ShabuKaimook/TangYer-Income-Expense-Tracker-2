import { env } from "@/env";

const ERROR_CODES = ["unauthorized", "not_found", "conflict", "invalid", "failed"] as const;
type ErrorCode = (typeof ERROR_CODES)[number];

export class ApiError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string = code,
  ) {
    super(message);
  }
}

type Options = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  /** A `File` is sent as an image. Everything else is sent as JSON. */
  body?: unknown;
  /** `undefined` and empty values are left out. */
  query?: Record<string, string | number | null | undefined>;
};

/** One call to the API. Every problem becomes an `ApiError`, also when the API cannot be reached. */
export const request = async <Answer>(path: string, { method = "GET", body, query = {} }: Options = {}): Promise<Answer> => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(query))
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));

  const toBody = () => {
    if (body === undefined) return {};
    if (!(body instanceof File)) return { body: JSON.stringify(body), headers: { "content-type": "application/json" } };
    const form = new FormData();
    form.set("image", body);
    return { body: form };
  };

  const toError = async (response: Response) => {
    const { error } = (await response.json().catch(() => ({}))) as { error?: { code?: string; message?: string } };
    return new ApiError(ERROR_CODES.find((code) => code === error?.code) ?? "failed", error?.message);
  };

  const url = `${env.apiUrl}${path}${search.size > 0 ? `?${search}` : ""}`;
  const response = await fetch(url, { method, ...toBody() }).catch(() => {
    throw new ApiError("failed", "The API cannot be reached");
  });
  if (!response.ok) throw await toError(response);
  return (response.status === 204 ? undefined : await response.json()) as Answer;
};

/** The API answers with `/api/slips/…`. This makes it work when the API is on another address too. */
export const imageUrl = (path: string) => path.replace(/^\/api(?=\/)/, env.apiUrl);
