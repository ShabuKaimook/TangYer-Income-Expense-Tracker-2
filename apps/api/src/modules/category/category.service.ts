import { CATEGORY_NAME_MAX, type CategoryKind } from "@/constants/category";
import { isUniqueError } from "@/db/errors";
import type { AuthContext } from "@/utils/auth-context";
import { AppError, notFound } from "@/utils/errors";
import type { MoveCategoryRepository } from "@/repositories/custom/move-category.repository";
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

type Needs = {
  categoryRepository: CategoryRepository;
  removeCategoryRepository: RemoveCategoryRepository;
  moveCategoryRepository: MoveCategoryRepository;
};

export const createCategoryService = ({
  categoryRepository,
  removeCategoryRepository,
  moveCategoryRepository,
}: Needs) => {
  /** Moves everything of the removed categories to the first default category of the same type. */
  const moveRemoved = async (authContext: AuthContext) => {
    const { userId } = authContext;
    for (const { id, kind } of await categoryRepository.listRemoved(userId)) {
      const target = await categoryRepository.findFirstDefault(userId, kind);
      if (target) await moveCategoryRepository.move(userId, id, target.id);
    }
  };

  /**
   * For rows that show a category. A remove changes no transaction, so only when a row still has
   * a removed category does everything move, and the rows are loaded again.
   */
  const loadAndMoveRemoved = async <Row extends { categoryDeletedAt: Date | null }>(
    authContext: AuthContext,
    load: () => PromiseLike<Row[]>,
  ) => {
    let rows = await load();
    if (rows.some(({ categoryDeletedAt }) => categoryDeletedAt !== null)) {
      await moveRemoved(authContext);
      rows = await load();
    }
    return rows.map(({ categoryDeletedAt, ...row }) => row);
  };

  /** A removed category holds its name until it is moved, so a taken name gets a second try. */
  const saveName = async <Saved>(authContext: AuthContext, save: () => Promise<Saved>) => {
    try {
      return await save();
    } catch (error) {
      if (!isUniqueError(error)) throw error;
      await moveRemoved(authContext);
      return save().catch(nameTaken);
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
    return saveName(authContext, () => categoryRepository.create({ ...cleaned, userId }));
  };

  const update = async (authContext: AuthContext, id: string, values: CategoryValues) => {
    const { userId } = authContext;
    const { kind, ...rest } = clean(values);
    const current = await get(authContext, id);
    if (current.isDefault) throw new AppError("conflict", "A default category cannot be edited");
    // Its old transactions would move between income and expense.
    if (current.kind !== kind) throw new AppError("invalid", "The type of a category cannot change");
    return (await saveName(authContext, () => categoryRepository.update(userId, id, rest))) ?? current;
  };

  const remove = async (authContext: AuthContext, id: string) => {
    const { userId } = authContext;
    const { isDefault, kind } = await get(authContext, id);
    if (isDefault) throw new AppError("conflict", "A default category cannot be removed");
    if (!(await categoryRepository.findFirstDefault(userId, kind)))
      throw new AppError("conflict", "There is no default category to move its transactions to");
    await removeCategoryRepository.remove(userId, id);
  };

  return { list, get, requireOwn, moveRemoved, loadAndMoveRemoved, create, update, remove };
};

export type CategoryService = ReturnType<typeof createCategoryService>;
