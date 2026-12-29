import type { WithId, WithAuth } from "@/utils/http";
import type { CategoryService, CategoryValues } from "@/modules/category/category.service";
import type { Category } from "@/repositories/table/category.repository";

const toResponse = ({ id, kind, name, icon, color }: Category) => ({ id, kind, name, icon, color });

export const createCategoryHandler = (categoryService: CategoryService) => {
  const list = async ({ authContext }: WithAuth) => (await categoryService.list(authContext)).map(toResponse);

  const create = async ({ authContext, body }: WithAuth & { body: CategoryValues }) =>
    toResponse(await categoryService.create(authContext, body));

  const update = async ({ authContext, params, body }: WithId & { body: CategoryValues }) =>
    toResponse(await categoryService.update(authContext, params.id, body));

  return { list, create, update };
};

export type CategoryHandler = ReturnType<typeof createCategoryHandler>;
