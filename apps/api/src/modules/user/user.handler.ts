import type { WithAuth } from "@/utils/http";

export const createUserHandler = () => {
  const me = ({ authContext }: WithAuth) => ({ name: authContext.name, email: authContext.email });

  return { me };
};

export type UserHandler = ReturnType<typeof createUserHandler>;
