import { createFileRoute } from "@tanstack/react-router";
import { PendingPage } from "@/features/slips/pending-page";

export const Route = createFileRoute("/_app/review/")({ component: PendingPage });
