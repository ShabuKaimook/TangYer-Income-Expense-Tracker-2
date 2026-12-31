import { createFileRoute, Outlet } from "@tanstack/react-router";

/** The pages for people who are not signed in. */
export const Route = createFileRoute("/_login")({ component: Outlet });
