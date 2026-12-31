import { type QueryClient, useMutation, useQuery } from "@tanstack/react-query";
import { login as api } from "@/api";

const METHOD_KEY = "loginMethod";

/** Removes all data of the person who was signed in. The login page keeps what it needs to show its form. */
export const clearUserData = (client: QueryClient) => {
  client.removeQueries({ predicate: ({ queryKey }) => queryKey[0] !== METHOD_KEY });
  client.getMutationCache().clear();
};

/** It only changes when the API restarts with other settings. */
export const useLoginMethod = () => useQuery({ queryKey: [METHOD_KEY], queryFn: api.method, staleTime: Infinity });

export const useSignIn = () =>
  useMutation({ mutationFn: ({ email, password }: { email: string; password: string }) => api.signIn(email, password) });

export const useSignInWithGoogle = () => useMutation({ mutationFn: api.googleUrl });

export const useRequestLink = () =>
  useMutation({ mutationFn: ({ email, name }: { email: string; name?: string }) => api.requestLink(email, name) });

export const useSetPassword = () =>
  useMutation({ mutationFn: ({ token, next }: { token: string; next: string }) => api.setPassword(token, next) });

export const useSignOut = () => useMutation({ mutationFn: api.signOut });
