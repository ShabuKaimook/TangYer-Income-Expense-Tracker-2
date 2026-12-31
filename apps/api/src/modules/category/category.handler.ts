import type { WithId, WithAuth } from "@/utils/http";
import type { CategoryService, CategoryValues } from "@/modules/category/category.service";
import type { Category } from "@/repositories/table/category.repository";

const toResponse = ({ id, kind, name, icon, color, isDefault }: Category) => ({
  id,
  kind,
  name,
  icon,
  color,
  isDefault,
});

export const createCategoryHandler = (categoryService: CategoryService) => {
  const list = async ({ authContext }: WithAuth) => (await categoryService.list(authContext)).map(toResponse);

  const create = async ({ authContext, body }: WithAuth & { body: CategoryValues }) =>
    toResponse(await categoryService.create(authContext, body));

  const update = async ({ authContext, params, body }: WithId & { body: CategoryValues }) =>
    toResponse(await categoryService.update(authContext, params.id, body));

  const remove = async ({ authContext, params }: WithId) => {
    await categoryService.remove(authContext, params.id);
    return new Response(null, { status: 204 });
  };

  return { list, create, update, remove };
};

export type CategoryHandler = ReturnType<typeof createCategoryHandler>;
