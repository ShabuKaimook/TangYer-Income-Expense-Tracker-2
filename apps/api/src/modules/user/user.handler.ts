import type { UserService } from "@/modules/user/user.service";

export const createUserHandler = (userService: UserService) => {
  const me = () => userService.get();

  return { me };
};

export type UserHandler = ReturnType<typeof createUserHandler>;
