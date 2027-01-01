import { Link } from "@tanstack/react-router";
import { CircleCheck, FileQuestion, ImageUp, PencilLine } from "lucide-react";
import { StateMessage } from "@/components/shared/states";
import { TransactionAmount } from "@/components/shared/transaction-list";
import { Button } from "@/components/ui/button";
import type { UploadedSlip } from "@/features/slips/types";
import { text } from "@/utils/text";

const page = text.transactionsPage;

type UploadResultProps = {
  result: UploadedSlip;
  /** Tries the same image again. */
  onRetry: () => void;
  onAnother: () => void;
  onClose: () => void;
};

/** What happened to the slip that was just uploaded, and what the person can do next. */
export const UploadResult = ({ result, onRetry, onAnother, onClose }: UploadResultProps) => {
  if (result.status === "unreadable") {
    return (
      <>
        <StateMessage icon={FileQuestion} tone="error" title={page.unreadable} description={page.unreadableHint} />
        <div className="flex flex-col gap-3">
          <Button size="lg" block onClick={onRetry}>
            {page.readAgain}
          </Button>
          <Button size="lg" block variant="outline" onClick={onAnother}>
            <ImageUp />
            {page.otherImage}
          </Button>
          <Button asChild size="lg" block variant="outline">
            <Link to="/transactions/new" onClick={onClose}>
              <PencilLine />
              {page.addManually}
            </Link>
          </Button>
        </div>
      </>
    );
  }

  // Only when this server has no AI: the person types what the slip says.
  if (result.status === "needs_review") {
    return (
      <div role="status">
        <StateMessage
          icon={CircleCheck}
          title={page.uploaded}
          description={page.uploadedHint}
          action={
            <Button asChild>
              <Link to="/review/$slipId" params={{ slipId: result.slipId }} onClick={onClose}>
                {page.goToReview}
              </Link>
            </Button>
          }
        />
      </div>
    );
  }

  const { transaction, guessed } = result;
  const details = [text[transaction.type], transaction.category?.name, transaction.bank ?? text.cash];
  return (
    <div role="status" className="flex flex-col gap-4">
      <p className="flex items-center gap-2 font-medium text-primary">
        <CircleCheck aria-hidden className="size-5" />
        {page.saved}
      </p>
      <div className="flex items-start gap-3 rounded-xl bg-secondary px-4 py-3">
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{transaction.name}</p>
          <p className="text-sm text-muted-foreground">{details.filter(Boolean).join(" · ")}</p>
        </div>
        <TransactionAmount transaction={transaction} />
      </div>
      {guessed.length > 0 && (
        <p className="text-sm font-medium text-warning">
          {page.guessed(guessed.map((part) => page.guessedParts[part]).join(", "))}
        </p>
      )}
      <div className="flex flex-col gap-3">
        <Button size="lg" block onClick={onAnother}>
          <ImageUp />
          {page.uploadAnother}
        </Button>
        <Button asChild size="lg" block variant="outline">
          <Link to="/transactions/$id" params={{ id: transaction.id }} onClick={onClose}>
            <PencilLine />
            {page.fix}
          </Link>
        </Button>
      </div>
    </div>
  );
};
