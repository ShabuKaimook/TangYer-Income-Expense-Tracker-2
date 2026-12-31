import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useLoginMethod } from "@/features/login/queries";
import { LoadError } from "@/features/settings/messages";
import { SettingsSubPage } from "@/features/settings/sub-page";
import { PasswordForm } from "@/features/user/password-form";
import { useUser } from "@/features/user/queries";
import { text } from "@/utils/text";

const t = text.settingsPage.user;

const FormSkeleton = ({ fields }: { fields: number }) => {
  return (
    <Card className="flex flex-col gap-4 p-4">
      <Skeleton className="h-7 w-32" />
      {Array.from({ length: fields }, (_, index) => (
        <div key={index} className="flex flex-col gap-1.5">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-12" />
        </div>
      ))}
      <Skeleton className="h-12" />
    </Card>
  );
};

export const UserPage = () => {
  const user = useUser();
  const method = useLoginMethod();
  const queries = [user, method];
  return (
    <SettingsSubPage title={t.title}>
      {user.data && method.data ? (
        <>
          <Card className="flex flex-col gap-1 p-4">
            <p className="font-semibold break-words">{user.data.name}</p>
            <p className="break-words text-muted-foreground">{user.data.email}</p>
            {method.data === "google" && <p className="pt-2 text-sm text-muted-foreground">{t.google}</p>}
          </Card>
          {method.data === "password" && <PasswordForm email={user.data.email} />}
        </>
      ) : queries.some(({ isError }) => isError) ? (
        <LoadError
          onRetry={() => queries.forEach(({ refetch }) => void refetch())}
          retrying={queries.some(({ isFetching }) => isFetching)}
        />
      ) : (
        <div role="status" aria-label={text.loading} className="flex flex-col gap-4">
          <FormSkeleton fields={0} />
          <FormSkeleton fields={3} />
        </div>
      )}
    </SettingsSubPage>
  );
};
