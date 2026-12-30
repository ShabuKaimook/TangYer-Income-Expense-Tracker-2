import { createFileRoute } from "@tanstack/react-router";
import { RequestLinkPage } from "@/features/login/request-link-page";

const CreateAccount = () => <RequestLinkPage purpose="create" />;

export const Route = createFileRoute("/_login/create-account")({ component: CreateAccount });
