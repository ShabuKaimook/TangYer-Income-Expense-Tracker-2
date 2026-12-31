import type { ReactNode } from "react";
import { Page, PageHeader } from "@/components/shared/page";
import { useGoBack } from "@/features/transaction-form/form-page";

/** Every page under Settings: one readable column and a way back. */
export const SettingsSubPage = ({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) => {
  // Back to the tutorial when it was opened from there.
  const goBack = useGoBack("/settings");
  return (
    <Page band="md">
      <div className="flex w-full max-w-2xl flex-col gap-4">
        <PageHeader title={title} onBack={goBack} action={action} />
        {children}
      </div>
    </Page>
  );
};
