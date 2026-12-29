import { CATEGORY_NAME_MAX, type CategoryKind } from "@/constants/category";
import { isUniqueError } from "@/db/errors";
import { AppError, notFound } from "@/utils/errors";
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

export const createCategoriesService = (categoryRepository: CategoryRepository) => {
  const get = async (userId: string, id: string) => {
    const category = await categoryRepository.find(userId, id);
    if (!category) throw notFound("Category");
    return category;
  };

  const list = categoryRepository.list;

  /** For a category named inside another request. */
  const requireOwn = async (userId: string, id: string, kind: CategoryKind) => {
    if ((await categoryRepository.find(userId, id))?.kind !== kind)
      throw new AppError("invalid", `Unknown ${kind} category`);
  };

  const create = (userId: string, values: CategoryValues) =>
    categoryRepository.create({ ...clean(values), userId }).catch(nameTaken);

  const update = async (userId: string, id: string, values: CategoryValues) => {
    const { kind, ...rest } = clean(values);
    const current = await get(userId, id);
    // Its old transactions would move between income and expense.
    if (current.kind !== kind) throw new AppError("invalid", "The type of a category cannot change");
    return (await categoryRepository.update(userId, id, rest).catch(nameTaken)) ?? current;
  };

  return { list, get, requireOwn, create, update };
};

export type CategoriesService = ReturnType<typeof createCategoriesService>;
