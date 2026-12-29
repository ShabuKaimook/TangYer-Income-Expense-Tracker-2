import type { WithId } from "@/utils/http";
import type { CategoryService, CategoryValues } from "@/modules/category/category.service";
import type { Category } from "@/repositories/table/category.repository";

const toResponse = ({ id, kind, name, icon, color }: Category) => ({ id, kind, name, icon, color });

export const createCategoryHandler = (categoryService: CategoryService) => {
  const list = async () => (await categoryService.list()).map(toResponse);

  const create = async ({ body }: { body: CategoryValues }) => toResponse(await categoryService.create(body));

  const update = async ({ params, body }: WithId & { body: CategoryValues }) =>
    toResponse(await categoryService.update(params.id, body));

  return { list, create, update };
};

export type CategoryHandler = ReturnType<typeof createCategoryHandler>;
