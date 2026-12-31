import { Plus, Tag } from "lucide-react";
import { useRef, useState } from "react";
import { CategorySheet, type CategoryValues } from "@/components/shared/category-form";
import { CategoryIcon } from "@/components/shared/category-icon";
import { SectionLabel } from "@/components/shared/page";
import { RowMenu } from "@/components/shared/row-menu";
import { ListSkeleton, StateMessage } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { CategoryKind } from "@/constants/category";
import { useCategories, useDeleteCategory, useSaveCategory } from "@/features/categories/queries";
import { ConfirmSheet } from "@/features/settings/confirm-sheet";
import { LoadError } from "@/features/settings/messages";
import { SettingsSubPage } from "@/features/settings/sub-page";
import type { ListedCategory } from "@/utils/categories";
import { text } from "@/utils/text";

const t = text.settingsPage.categories;

type CategoryListProps = {
  items: ListedCategory[];
  onEdit: (category: ListedCategory) => void;
  onDelete: (category: ListedCategory) => void;
};

/** The user's own categories come first. Default ones have no menu, because they cannot change. */
const CategoryList = ({ items, onEdit, onDelete }: CategoryListProps) => {
  if (items.length === 0) {
    return (
      <Card>
        <StateMessage icon={Tag} title={t.empty} description={t.emptyDescription} />
      </Card>
    );
  }

  const row = (category: ListedCategory) => (
    <li key={category.id} className="flex min-h-16 items-center gap-3 py-2 pr-2 pl-3">
      <CategoryIcon look={category} />
      <span className="min-w-0 flex-1 truncate">{category.name}</span>
      {!category.isDefault && (
        <RowMenu name={category.name} onEdit={() => onEdit(category)} onDelete={() => onDelete(category)} />
      )}
    </li>
  );
  const own = items.filter(({ isDefault }) => !isDefault);
  const defaults = items.filter(({ isDefault }) => isDefault);

  return (
    <div className="flex flex-col gap-6">
      {own.length > 0 && (
        <section>
          <SectionLabel>{t.own}</SectionLabel>
          <Card>
            <ul className="divide-y">{own.map(row)}</ul>
          </Card>
        </section>
      )}
      {defaults.length > 0 && (
        <section>
          <SectionLabel end={<span className="font-normal">{t.defaultsHint}</span>}>{t.defaults}</SectionLabel>
          <Card>
            <ul className="divide-y">{defaults.map(row)}</ul>
          </Card>
        </section>
      )}
    </div>
  );
};

export const ManageCategories = () => {
  const categories = useCategories();
  const save = useSaveCategory();
  const remove = useDeleteCategory();
  const addButton = useRef<HTMLButtonElement>(null);
  const [kind, setKind] = useState<CategoryKind>("expense");
  const [sheet, setSheet] = useState<"form" | "delete" | null>(null);
  // Stays set while a sheet slides away, so its text does not change on the way out.
  const [target, setTarget] = useState<ListedCategory>();

  const showForm = (category?: ListedCategory) => {
    save.reset();
    setTarget(category);
    setSheet("form");
  };
  const askDelete = (category: ListedCategory) => {
    remove.reset();
    setTarget(category);
    setSheet("delete");
  };
  const close = () => setSheet(null);

  const submit = (values: CategoryValues) => {
    save.mutate(
      { id: target?.id, values },
      {
        onSuccess: () => {
          close();
          setKind(values.kind);
        },
      },
    );
  };

  const items = categories.data;
  /** Where the transactions of a removed category go. The API picks the same one. */
  const firstDefault = items?.find((item) => item.isDefault && item.kind === target?.kind);
  const list = (value: CategoryKind) => (
    <TabsContent value={value}>
      {items ? (
        <CategoryList items={items.filter((item) => item.kind === value)} onEdit={showForm} onDelete={askDelete} />
      ) : categories.isError ? (
        <LoadError onRetry={() => void categories.refetch()} retrying={categories.isFetching} />
      ) : (
        <ListSkeleton rows={value === "expense" ? 6 : 2} />
      )}
    </TabsContent>
  );

  return (
    <SettingsSubPage
      title={t.title}
      action={
        <Button ref={addButton} size="sm" onClick={() => showForm()} disabled={!items}>
          <Plus />
          {text.categoryForm.open}
        </Button>
      }
    >
      <Tabs value={kind} onValueChange={(next) => setKind(next as CategoryKind)}>
        <TabsList aria-label={text.categoryForm.kind}>
          <TabsTrigger value="expense">{text.expense}</TabsTrigger>
          <TabsTrigger value="income">{text.income}</TabsTrigger>
        </TabsList>
        {list("expense")}
        {list("income")}
      </Tabs>

      <CategorySheet
        open={sheet === "form"}
        onOpenChange={close}
        kind={kind}
        category={target}
        existing={items ?? []}
        saving={save.isPending}
        error={save.isError ? t.saveFailed : undefined}
        onSave={submit}
      />
      <ConfirmSheet
        open={sheet === "delete"}
        onOpenChange={close}
        title={t.deleteTitle}
        description={t.deleteDescription[target?.kind ?? "expense"](target?.name ?? "", firstDefault?.name ?? "")}
        action={t.deleteAction}
        pending={remove.isPending}
        error={remove.isError ? t.deleteFailed : undefined}
        focusAfter={addButton}
        onConfirm={() => target && remove.mutate(target.id, { onSuccess: close })}
      />
    </SettingsSubPage>
  );
};
