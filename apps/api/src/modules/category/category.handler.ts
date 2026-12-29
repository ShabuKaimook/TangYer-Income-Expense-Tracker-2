import type { WithId, WithUser } from "@/utils/http";
import type { CategoryService, CategoryValues } from "@/modules/category/category.service";
import type { Category } from "@/repositories/table/category.repository";

const toResponse = ({ id, kind, name, icon, color }: Category) => ({ id, kind, name, icon, color });

export const createCategoryHandler = (categoryService: CategoryService) => {
  const list = async ({ userId }: WithUser) => (await categoryService.list(userId)).map(toResponse);

  const create = async ({ userId, body }: WithUser & { body: CategoryValues }) =>
    toResponse(await categoryService.create(userId, body));

  const update = async ({ userId, params, body }: WithId & { body: CategoryValues }) =>
    toResponse(await categoryService.update(userId, params.id, body));

  return { list, create, update };
};

export type CategoryHandler = ReturnType<typeof createCategoryHandler>;
