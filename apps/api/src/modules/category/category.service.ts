import { CATEGORY_KINDS, CATEGORY_NAME_MAX, type CategoryKind } from "@/constants/category";
import { isUniqueError } from "@/db/errors";
import type { AuthContext } from "@/utils/auth-context";
import { AppError, notFound } from "@/utils/errors";
import { type ShownCategory, toShownCategory } from "@/repositories/custom/category-columns";
import type { RemoveCategoryRepository } from "@/repositories/custom/remove-category.repository";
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

type Needs = { categoryRepository: CategoryRepository; removeCategoryRepository: RemoveCategoryRepository };

/** A row that shows its category. */
type WithCategory = { category: ShownCategory | null; categoryDeletedAt: Date | null };
type SaveCategory<Row> = (rows: Row[], removedCategoryIds: string[], categoryId: string) => Promise<unknown>;

export const createCategoryService = ({ categoryRepository, removeCategoryRepository }: Needs) => {
  /**
   * A remove changes no transaction. Rows that are loaded later and still have a removed category
   * get the first default one of the same type, and `save` updates only those rows.
   */
  const replaceRemoved = async <Row extends WithCategory>(
    { userId }: AuthContext,
    rows: Row[],
    save?: SaveCategory<Row>,
  ) => {
    const replaced = new Map<Row, ShownCategory>();
    if (rows.some(({ categoryDeletedAt }) => categoryDeletedAt !== null)) {
      for (const kind of CATEGORY_KINDS) {
        const removed = rows.filter((row) => row.categoryDeletedAt !== null && row.category?.kind === kind);
        const target = removed.length > 0 && (await categoryRepository.findFirstDefault(userId, kind));
        if (!target) continue;
        const removedIds = new Set(removed.flatMap(({ category }) => category?.id ?? []));
        await save?.(removed, [...removedIds], target.id);
        for (const row of removed) replaced.set(row, toShownCategory(target));
      }
    }
    return rows.map((row) => {
      const { categoryDeletedAt, ...rest } = row;
      return { ...rest, category: replaced.get(row) ?? row.category };
    });
  };

  /** A filter on a default category also finds transactions that still have to get it. */
  const withRemoved = async ({ userId }: AuthContext, ids: string[]) => {
    const removed = await categoryRepository.listRemoved(userId);
    if (removed.length === 0) return ids;
    const kinds = new Set<CategoryKind>();
    for (const kind of CATEGORY_KINDS) {
      const target = await categoryRepository.findFirstDefault(userId, kind);
      if (target && ids.includes(target.id)) kinds.add(kind);
    }
    return [...ids, ...removed.filter(({ kind }) => kinds.has(kind)).map(({ id }) => id)];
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

  const create = async ({ userId }: AuthContext, values: CategoryValues) =>
    categoryRepository.create({ ...clean(values), userId }).catch(nameTaken);

  const update = async (authContext: AuthContext, id: string, values: CategoryValues) => {
    const { userId } = authContext;
    const { kind, ...rest } = clean(values);
    const current = await get(authContext, id);
    if (current.isDefault) throw new AppError("conflict", "A default category cannot be edited");
    // Its old transactions would move between income and expense.
    if (current.kind !== kind) throw new AppError("invalid", "The type of a category cannot change");
    return (await categoryRepository.update(userId, id, rest).catch(nameTaken)) ?? current;
  };

  const remove = async (authContext: AuthContext, id: string) => {
    const { userId } = authContext;
    const { isDefault, kind } = await get(authContext, id);
    if (isDefault) throw new AppError("conflict", "A default category cannot be removed");
    if (!(await categoryRepository.findFirstDefault(userId, kind)))
      throw new AppError("conflict", "There is no default category for its transactions");
    await removeCategoryRepository.remove(userId, id);
  };

  return { list, get, requireOwn, replaceRemoved, withRemoved, create, update, remove };
};

export type CategoryService = ReturnType<typeof createCategoryService>;
