import { Link } from "@tanstack/react-router";
import { SearchX } from "lucide-react";
import { useState } from "react";
import { StateMessage } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useConfirmSlip, useSlipsToReview } from "@/features/slips/queries";
import type { Slip } from "@/features/slips/types";
import { draftFromSlip } from "@/features/transaction-form/draft";
import { FormPage, FormSkeleton, LoadFailed, useGoBack } from "@/features/transaction-form/form-page";
import { TransactionForm } from "@/features/transaction-form/transaction-form";
import { useFormOptions } from "@/features/transaction-form/use-form-options";
import { text } from "@/utils/text";

const t = text.transactionForm;

/** One slip from the list of waiting slips. Give it `key={slipId}`, so another slip starts over. */
export const ReviewPage = ({ slipId }: { slipId: string }) => {
  const slips = useSlipsToReview();
  const options = useFormOptions();
  const confirm = useConfirmSlip();
  const goBack = useGoBack("/review");

  // The form keeps its own copy, because a confirmed slip leaves the list before this page closes.
  const [slip, setSlip] = useState<Slip | null>(null);
  const found = slips.data?.find(({ id }) => id === slipId);
  if (!slip && found) setSlip(found);

  const body = () => {
    if (slip && options.data) {
      const initial = draftFromSlip(slip, options.data.accounts, options.data.categories);
      return (
        <TransactionForm
          {...options.data}
          initial={initial}
          slipImageUrl={slip.imageUrl}
          unread={slip.missing}
          guessed={{ name: slip.nameGuessed, category: initial.categoryId !== null }}
          saveLabel={t.saveSlip}
          saving={confirm.isPending}
          failed={confirm.isError}
          onSave={(input) => confirm.mutate({ id: slip.id, input }, { onSuccess: goBack })}
        />
      );
    }
    // The list on this device can be older than a slip that was just uploaded.
    if (!slip && slips.isSuccess && !slips.isFetching) {
      return (
        <Card>
          <StateMessage
            icon={SearchX}
            title={t.slipNotFound}
            description={t.slipNotFoundHelp}
            action={
              <Button asChild>
                <Link to="/review" replace>
                  {t.toReviewList}
                </Link>
              </Button>
            }
          />
        </Card>
      );
    }
    if ((!slip && slips.isError) || (!options.data && options.isError)) {
      const retry = () => Promise.all([slips.isError && slips.refetch(), options.refetch()]);
      return <LoadFailed onRetry={retry} retrying={slips.isFetching || options.isFetching} />;
    }
    return <FormSkeleton slip />;
  };

  return (
    <FormPage title={t.reviewSlipTitle} backTo="/review">
      {body()}
    </FormPage>
  );
};
