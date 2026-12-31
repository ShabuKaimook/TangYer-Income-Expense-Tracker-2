import { createFileRoute } from "@tanstack/react-router";
import { RequestLinkPage } from "@/features/login/request-link-page";

const ForgotPassword = () => <RequestLinkPage purpose="forgot" />;

export const Route = createFileRoute("/_login/forgot-password")({ component: ForgotPassword });
