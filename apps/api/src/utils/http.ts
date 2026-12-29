import type { AuthContext } from "@/utils/auth-context";

/** What a handler gets from the router. */
export type WithAuth = { authContext: AuthContext };
export type WithId = WithAuth & { params: { id: string } };
export type WithImage = { body: { image: File } };
