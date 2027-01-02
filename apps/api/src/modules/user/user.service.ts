import type { CategoryColor } from "@/constants/category";
import type { UserRepository } from "@/repositories/table/user.repository";
import type { AuthContext } from "@/utils/auth-context";
import { notFound } from "@/utils/errors";

export const createUserService = (userRepository: UserRepository) => {
  /** The color behind both Home Screen widgets. */
  const widgetColor = async ({ userId }: AuthContext) => {
    const user = await userRepository.find(userId);
    if (!user) throw notFound("User");
    return user.widgetColor;
  };

  const setWidgetColor = ({ userId }: AuthContext, color: CategoryColor) =>
    userRepository.setWidgetColor(userId, color);

  return { widgetColor, setWidgetColor };
};

export type UserService = ReturnType<typeof createUserService>;
