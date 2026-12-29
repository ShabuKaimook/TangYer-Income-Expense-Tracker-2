import type { UserService } from "@/modules/user/user.service";

export const createUserHandler = (userService: UserService) => {
  const me = ({ userId }: { userId: string }) => userService.get(userId);

  return { me };
};

export type UserHandler = ReturnType<typeof createUserHandler>;
