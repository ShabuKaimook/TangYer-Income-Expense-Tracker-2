import axios, { type AxiosError } from "axios";
import { ApiError, toErrorCode } from "@/api/errors";
import { env } from "@/env";

/** The only axios instance. Login can add its token or its redirect here later. */
export const api = axios.create({ baseURL: env.apiUrl, timeout: 60_000 });

type ErrorBody = { error?: { code?: string; message?: string } };

// Every problem becomes an `ApiError`, so pages do not have to know about axios.
api.interceptors.response.use(undefined, (error: AxiosError<ErrorBody>) => {
  const body = error.response?.data?.error;
  throw new ApiError(toErrorCode(body?.code), body?.message ?? error.message);
});
