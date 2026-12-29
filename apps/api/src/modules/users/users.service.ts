import { notFound } from "@/utils/errors";
import type { UserRepository } from "@/repositories/table/user.repository";

export const createUsersService = (userRepository: UserRepository) => {
  const exists = async (id: string) => (await userRepository.find(id)) !== undefined;

  const get = async (id: string) => {
    const user = await userRepository.find(id);
    if (!user) throw notFound("User");
    return { name: user.name, email: user.email };
  };

  return { exists, get };
};

export type UsersService = ReturnType<typeof createUsersService>;
