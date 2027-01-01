import { env } from "@/env";

/** The full address of the API, for an iPhone that is not on this page. */
export const apiAddress = () => new URL(env.apiUrl, window.location.origin).href;
