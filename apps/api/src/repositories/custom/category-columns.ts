import type { Tables } from "@/db/database";

/** What a list shows of a category. */
export const categoryColumns = ({ categories }: Tables) => ({
  id: categories.id,
  kind: categories.kind,
  name: categories.name,
  icon: categories.icon,
  color: categories.color,
});
