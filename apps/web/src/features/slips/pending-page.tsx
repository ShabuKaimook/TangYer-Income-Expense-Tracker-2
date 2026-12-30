import { Link } from "@tanstack/react-router";
import { ChevronRight, CircleCheck } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { StateMessage } from "@/components/shared/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useSlipsToReview } from "@/features/slips/queries";
import type { Slip } from "@/features/slips/types";
import { FormPage, LoadFailed } from "@/features/transaction-form/form-page";
import { formatDateTime } from "@/utils/date";
import { formatBaht } from "@/utils/money";
import { useCollapse } from "@/utils/motion";
import { text } from "@/utils/text";

const t = text.pendingPage;

/** The whole row opens the slip. */
const PendingRow = ({ slip: { id, imageUrl, createdAt, missing, draft } }: { slip: Slip }) => {
  return (
    <Link
      to="/review/$slipId"
      params={{ slipId: id }}
      className="flex min-h-20 items-center gap-3 py-3 pr-3 pl-4 transition-colors outline-none hover:bg-secondary focus-visible:bg-secondary active:bg-secondary"
    >
      <img
        src={imageUrl}
        alt=""
        loading="lazy"
        className="h-14 w-11 shrink-0 rounded-lg border border-input bg-card object-cover object-top"
      />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex items-baseline gap-3">
          <span className="min-w-0 flex-1 truncate">{draft.name || t.noName}</span>
          {draft.amountSatang !== null && <b className="shrink-0 font-semibold">{formatBaht(draft.amountSatang)}</b>}
        </span>
        <span className="truncate text-sm text-muted-foreground">
          {draft.slipDate ? formatDateTime(draft.slipDate) : t.uploadedOn(formatDateTime(createdAt))}
        </span>
        {missing.length > 0 && (
          <span className="text-sm font-medium text-warning">
            {t.unread(missing.map((part) => t.parts[part]).join(", "))}
          </span>
        )}
      </span>
      <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
    </Link>
  );
};

const PendingSkeleton = () => (
  <Card role="status" aria-label={text.loading} className="divide-y">
    {[0, 1, 2].map((row) => (
      <div key={row} className="flex min-h-20 items-center gap-3 px-4 py-3">
        <Skeleton className="h-14 w-11 shrink-0" />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="h-4 w-1/3" />
        </div>
      </div>
    ))}
  </Card>
);

/** Every slip that waits for the user, newest first like the transactions. */
export const PendingPage = () => {
  const slips = useSlipsToReview();
  const collapse = useCollapse();

  const body = () => {
    if (slips.data?.length) {
      return (
        <Card className="overflow-hidden">
          <ul className="divide-y">
            <AnimatePresence initial={false}>
              {slips.data.toReversed().map((slip) => (
                <motion.li key={slip.id} {...collapse}>
                  <PendingRow slip={slip} />
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </Card>
      );
    }
    if (slips.data) {
      return (
        <Card>
          <StateMessage
            icon={CircleCheck}
            title={t.empty}
            description={t.emptyHelp}
            action={
              <Button asChild>
                <Link to="/">{t.toTransactions}</Link>
              </Button>
            }
          />
        </Card>
      );
    }
    if (slips.isError) return <LoadFailed onRetry={() => slips.refetch()} retrying={slips.isFetching} />;
    return <PendingSkeleton />;
  };

  const count = slips.data?.length;
  return (
    <FormPage title={t.title} action={!!count && <Badge variant="warning">{t.count(count)}</Badge>}>
      {body()}
    </FormPage>
  );
};
