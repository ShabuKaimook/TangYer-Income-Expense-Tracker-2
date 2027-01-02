import type { CategoryColor } from "@/constants/category";
import type { UserService } from "@/modules/user/user.service";
import type { WithAuth } from "@/utils/http";

export const createUserHandler = (userService: UserService) => {
  const me = ({ authContext }: WithAuth) => ({ name: authContext.name, email: authContext.email });

  const widgetColor = async ({ authContext }: WithAuth) => ({ color: await userService.widgetColor(authContext) });

  const setWidgetColor = async ({ authContext, body }: WithAuth & { body: { color: CategoryColor } }) => {
    await userService.setWidgetColor(authContext, body.color);
    return body;
  };

  return { me, widgetColor, setWidgetColor };
};

export type UserHandler = ReturnType<typeof createUserHandler>;
