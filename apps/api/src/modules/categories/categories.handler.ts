import type { WithId, WithUser } from "@/utils/http";
import type { CategoriesService, CategoryValues } from "@/modules/categories/categories.service";
import type { Category } from "@/repositories/table/category.repository";

const toResponse = ({ id, kind, name, icon, color }: Category) => ({ id, kind, name, icon, color });

export const createCategoriesHandler = (categories: CategoriesService) => {
  const list = async ({ userId }: WithUser) => (await categories.list(userId)).map(toResponse);

  const create = async ({ userId, body }: WithUser & { body: CategoryValues }) =>
    toResponse(await categories.create(userId, body));

  const update = async ({ userId, params, body }: WithId & { body: CategoryValues }) =>
    toResponse(await categories.update(userId, params.id, body));

  return { list, create, update };
};

export type CategoriesHandler = ReturnType<typeof createCategoriesHandler>;
