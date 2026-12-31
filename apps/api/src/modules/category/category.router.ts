import { Elysia, t } from "elysia";
import { CATEGORY_COLORS, CATEGORY_ICONS, CATEGORY_KINDS } from "@/constants/category";
import type { Auth } from "@/utils/auth-middleware";
import type { CategoryHandler } from "@/modules/category/category.handler";

const body = t.Object({
  kind: t.UnionEnum(CATEGORY_KINDS),
  name: t.String({ minLength: 1, maxLength: 200 }),
  icon: t.UnionEnum(CATEGORY_ICONS),
  color: t.UnionEnum(CATEGORY_COLORS),
});

export const createCategoryRouter = (auth: Auth, categoryHandler: CategoryHandler) =>
  new Elysia({ prefix: "/categories" })
    .use(auth)
    .get("/", categoryHandler.list)
    .post("/", categoryHandler.create, { body })
    .patch("/:id", categoryHandler.update, { body })
    .delete("/:id", categoryHandler.remove);
