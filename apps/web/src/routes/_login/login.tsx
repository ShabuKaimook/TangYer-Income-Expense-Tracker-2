import { createFileRoute } from "@tanstack/react-router";
import { LoginPage } from "@/features/login/login-page";
import { safePath } from "@/features/login/return-to";

type Search = { from?: string; error?: string };

const Login = () => {
  const { from = "/", error } = Route.useSearch();
  return <LoginPage from={from} error={error} />;
};

export const Route = createFileRoute("/_login/login")({
  validateSearch: ({ from, error }: Record<string, unknown>): Search => ({
    from: safePath(from),
    error: typeof error === "string" ? error : undefined,
  }),
  component: Login,
});
