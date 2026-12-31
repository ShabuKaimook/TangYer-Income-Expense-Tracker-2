import { createFileRoute } from "@tanstack/react-router";
import { TutorialPage } from "@/features/tutorial/tutorial-page";

export const Route = createFileRoute("/_app/settings/tutorial")({ component: TutorialPage });
