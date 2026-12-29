import { authContext } from "@/utils/auth-context";
import { notFound } from "@/utils/errors";
import type { UserRepository } from "@/repositories/table/user.repository";

export const createUserService = (userRepository: UserRepository) => {
  /** For auth, before there is a session. */
  const exists = async (id: string) => (await userRepository.find(id)) !== undefined;

  const get = async () => {
    const user = await userRepository.find(authContext.userId);
    if (!user) throw notFound("User");
    return { name: user.name, email: user.email };
  };

  return { exists, get };
};

export type UserService = ReturnType<typeof createUserService>;
