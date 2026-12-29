import { AsyncLocalStorage } from "node:async_hooks";
import { AppError } from "@/utils/errors";

type Session = { userId?: string };

/** One session for each request, so requests at the same moment never see each other's user. */
const sessions = new AsyncLocalStorage<Session>();

/** Who is asking. Services read it here: `const { userId } = authContext`. */
export const authContext = {
  get userId() {
    const userId = sessions.getStore()?.userId;
    if (userId === undefined) throw new AppError("unauthorized", "Sign in first");
    return userId;
  },
};

/** Runs something in a new, empty session. The app does this for every request. */
export const withSession = <Result>(run: () => Result) => sessions.run({}, run);

/** Only auth calls this, after it checked who the user is. */
export const signIn = (userId: string) => {
  const session = sessions.getStore();
  if (!session) throw new Error("signIn must run inside withSession");
  session.userId = userId;
};
