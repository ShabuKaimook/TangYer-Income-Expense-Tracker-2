import { isUniqueError } from "@/db/errors";
import { AppError, notFound } from "@/utils/errors";
import { cleanMaskedNumber } from "@/utils/masked-number";
import type { CategoryService } from "@/modules/category/category.service";
import type { PayeeWithCategoryRepository } from "@/repositories/custom/payee-with-category.repository";
import type { Category } from "@/repositories/table/category.repository";
import type { Payee, PayeeRepository } from "@/repositories/table/payee.repository";

export type PayeeValues = { name: string; accountMasked: string | null; categoryId: string };

type Needs = {
  payeeRepository: PayeeRepository;
  payeeWithCategoryRepository: PayeeWithCategoryRepository;
  categoryService: Pick<CategoryService, "list">;
};

/** The same shape as one row of the list. */
const withCategory = (
  { id, name, accountMasked }: Payee,
  { id: categoryId, kind, name: categoryName, icon, color }: Category,
) => ({
  id,
  name,
  accountMasked,
  category: { id: categoryId, kind, name: categoryName, icon, color },
});

export const createPayeeService = ({ payeeRepository, payeeWithCategoryRepository, categoryService }: Needs) => {
  const list = payeeWithCategoryRepository.list;

  /** The category decides if it is income or expense. */
  const check = async (userId: string, values: PayeeValues) => {
    const name = values.name.trim().replace(/\s+/g, " ");
    if (!name) throw new AppError("invalid", "The name is required");
    const category = (await categoryService.list(userId)).find(({ id }) => id === values.categoryId);
    if (!category) throw new AppError("invalid", "Unknown category");
    const accountMasked = values.accountMasked?.trim() ? cleanMaskedNumber(values.accountMasked) : null;
    return { category, row: { name, accountMasked, categoryId: category.id, kind: category.kind } };
  };

  const nameTaken = (error: unknown): never => {
    if (isUniqueError(error)) throw new AppError("conflict", "This name is already saved for this type");
    throw error;
  };

  const create = async (userId: string, values: PayeeValues) => {
    const { category, row } = await check(userId, values);
    return withCategory(await payeeRepository.create({ ...row, userId }).catch(nameTaken), category);
  };

  const update = async (userId: string, id: string, values: PayeeValues) => {
    if (!(await payeeRepository.find(userId, id))) throw notFound("Payee");
    const { category, row } = await check(userId, values);
    const payee = await payeeRepository.update(userId, id, row).catch(nameTaken);
    if (!payee) throw notFound("Payee");
    return withCategory(payee, category);
  };

  /** Transactions keep their category. */
  const remove = async (userId: string, id: string) => {
    if (!(await payeeRepository.remove(userId, id))) throw notFound("Payee");
  };

  return { list, create, update, remove };
};

export type PayeeService = ReturnType<typeof createPayeeService>;
