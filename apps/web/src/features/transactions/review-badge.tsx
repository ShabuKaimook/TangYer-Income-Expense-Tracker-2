import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { useSlipsToReview } from "@/features/slips/queries";
import { cn } from "@/utils/cn";
import { text } from "@/utils/text";

/** The tutorial shows a picture of the badge, so both use the same look. */
export const reviewBadgeLook =
  "inline-flex h-11 shrink-0 items-center gap-1 rounded-full border border-warning/40 bg-warning-soft pr-2.5 pl-4 text-sm font-medium whitespace-nowrap text-warning shadow-sm";

/** Opens the list of waiting slips. Hidden when nothing waits. The border and arrow show that it is a link, not a label. */
export const ReviewBadge = () => {
  const { data } = useSlipsToReview();
  if (!data?.length) return null;
  return (
    <Link
      to="/review"
      className={cn(
        reviewBadgeLook,
        "transition outline-none hover:border-warning focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:scale-97 motion-reduce:active:scale-100",
      )}
    >
      {text.transactionsPage.toReview(data.length)}
      <ChevronRight aria-hidden className="size-4" />
    </Link>
  );
};
