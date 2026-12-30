import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRouter, RouterProvider } from "@tanstack/react-router";
import { MotionConfig } from "motion/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ApiError } from "@/api/errors";
import { routeTree } from "@/routeTree.gen";
import "@/styles.css";

const isSignedOut = (error: Error) => error instanceof ApiError && error.code === "unauthorized";

let leaving = false;
/** The login ended while someone was using the app. Asking who they are again opens the login page. */
const onError = async (error: Error) => {
  // Asking again fails with the same error, and must not start all over.
  if (leaving || !isSignedOut(error)) return;
  if (!router.state.matches.some(({ routeId }) => routeId === "/_app")) return;
  leaving = true;
  queryClient.removeQueries({ queryKey: ["user"] });
  await router.invalidate().finally(() => {
    leaving = false;
  });
};
const onAnyError = (error: Error) => void onError(error);

const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: onAnyError }),
  mutationCache: new MutationCache({ onError: onAnyError }),
  defaultOptions: { queries: { retry: (failures, error) => failures < 1 && !isSignedOut(error) } },
});
// Each page is its own file (`autoCodeSplitting`). It starts loading when a link is touched or hovered.
const router = createRouter({ routeTree, context: { queryClient }, scrollRestoration: true, defaultPreload: "intent" });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element");

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion="user">
        <RouterProvider router={router} />
      </MotionConfig>
    </QueryClientProvider>
  </StrictMode>,
);
