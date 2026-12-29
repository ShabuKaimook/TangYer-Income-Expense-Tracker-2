import { CATEGORY_NAME_MAX, type CategoryKind } from "@/constants/category";
import { isUniqueError } from "@/db/errors";
import type { AuthContext } from "@/utils/auth-context";
import { AppError, notFound } from "@/utils/errors";
import type { MoveCategoryRepository } from "@/repositories/custom/move-category.repository";
import type { CategoryRepository, CategoryUpdate } from "@/repositories/table/category.repository";

export type CategoryValues = CategoryUpdate & { kind: CategoryKind };

const clean = (values: CategoryValues): CategoryValues => {
  const name = values.name.trim().replace(/\s+/g, " ");
  if (!name || [...name].length > CATEGORY_NAME_MAX)
    throw new AppError("invalid", `The name needs 1 to ${CATEGORY_NAME_MAX} characters`);
  return { ...values, name };
};

const nameTaken = (error: unknown): never => {
  if (isUniqueError(error)) throw new AppError("conflict", "A category of this type already has this name");
  throw error;
};

type Needs = { categoryRepository: CategoryRepository; moveCategoryRepository: MoveCategoryRepository };

export const createCategoryService = ({ categoryRepository, moveCategoryRepository }: Needs) => {
  /**
   * A remove only marks the category. The first request that shows its data moves everything
   * to the first default category of the same type, so totals and filters are always right.
   */
  const moveRemoved = async (authContext: AuthContext) => {
    const { userId } = authContext;
    for (const { id, kind } of await categoryRepository.listRemoved(userId)) {
      const target = await categoryRepository.findFirstDefault(userId, kind);
      if (target) await moveCategoryRepository.move(userId, id, target.id);
    }
  };

  const get = async (authContext: AuthContext, id: string) => {
    const { userId } = authContext;
    const category = await categoryRepository.find(userId, id);
    if (!category) throw notFound("Category");
    return category;
  };

  const list = ({ userId }: AuthContext) => categoryRepository.list(userId);

  /** For a category named inside another request. */
  const requireOwn = async (authContext: AuthContext, id: string, kind: CategoryKind) => {
    const { userId } = authContext;
    if ((await categoryRepository.find(userId, id))?.kind !== kind)
      throw new AppError("invalid", `Unknown ${kind} category`);
  };

  const create = async (authContext: AuthContext, values: CategoryValues) => {
    const { userId } = authContext;
    const cleaned = clean(values);
    // A removed category still holds its name until it is moved.
    await moveRemoved(authContext);
    return categoryRepository.create({ ...cleaned, userId }).catch(nameTaken);
  };

  const update = async (authContext: AuthContext, id: string, values: CategoryValues) => {
    const { userId } = authContext;
    const { kind, ...rest } = clean(values);
    const current = await get(authContext, id);
    if (current.isDefault) throw new AppError("conflict", "A default category cannot be edited");
    // Its old transactions would move between income and expense.
    if (current.kind !== kind) throw new AppError("invalid", "The type of a category cannot change");
    await moveRemoved(authContext);
    return (await categoryRepository.update(userId, id, rest).catch(nameTaken)) ?? current;
  };

  const remove = async (authContext: AuthContext, id: string) => {
    const { userId } = authContext;
    const { isDefault, kind } = await get(authContext, id);
    if (isDefault) throw new AppError("conflict", "A default category cannot be removed");
    if (!(await categoryRepository.findFirstDefault(userId, kind)))
      throw new AppError("conflict", "There is no default category to move its transactions to");
    await categoryRepository.remove(userId, id);
  };

  return { list, get, requireOwn, moveRemoved, create, update, remove };
};

export type CategoryService = ReturnType<typeof createCategoryService>;
