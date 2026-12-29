import type { UserRepository } from "@/repositories/table/user.repository";

export const createUserService = (userRepository: UserRepository) => {
  /** For auth, before there is an `authContext`. */
  const find = userRepository.find;

  return { find };
};

export type UserService = ReturnType<typeof createUserService>;
