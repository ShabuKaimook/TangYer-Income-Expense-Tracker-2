import { createFileRoute, useLocation } from "@tanstack/react-router";
import { SetPasswordPage } from "@/features/login/set-password-page";

const SetPassword = () => {
  // After the #, so the browser never sends it to a server or to another website.
  const hash = useLocation({ select: (location) => location.hash });
  return <SetPasswordPage token={new URLSearchParams(hash).get("token")} />;
};

export const Route = createFileRoute("/_login/set-password")({ component: SetPassword });
