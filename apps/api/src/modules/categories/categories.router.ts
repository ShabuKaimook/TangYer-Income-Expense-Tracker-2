import { Elysia, t } from "elysia";
import { CATEGORY_COLORS, CATEGORY_ICONS, CATEGORY_KINDS } from "@/constants/category";
import type { Auth } from "@/utils/fake-auth";
import type { CategoriesHandler } from "@/modules/categories/categories.handler";

const body = t.Object({
  kind: t.UnionEnum(CATEGORY_KINDS),
  name: t.String({ minLength: 1, maxLength: 200 }),
  icon: t.UnionEnum(CATEGORY_ICONS),
  color: t.UnionEnum(CATEGORY_COLORS),
});

export const createCategoriesRouter = (auth: Auth, handler: CategoriesHandler) =>
  new Elysia({ prefix: "/categories" })
    .use(auth)
    .get("/", handler.list)
    .post("/", handler.create, { body })
    .patch("/:id", handler.update, { body });
