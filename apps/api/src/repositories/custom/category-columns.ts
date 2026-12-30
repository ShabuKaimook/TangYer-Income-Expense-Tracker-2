import type { Tables } from "@/db/database";
import type { Category } from "@/repositories/table/category.repository";

export type ShownCategory = Pick<Category, "id" | "kind" | "name" | "icon" | "color">;

/** What a list shows of a category. */
export const categoryColumns = ({ categories }: Tables) => ({
  id: categories.id,
  kind: categories.kind,
  name: categories.name,
  icon: categories.icon,
  color: categories.color,
});

/** The same columns of a whole category. */
export const toShownCategory = ({ id, kind, name, icon, color }: Category): ShownCategory => ({
  id,
  kind,
  name,
  icon,
  color,
});
