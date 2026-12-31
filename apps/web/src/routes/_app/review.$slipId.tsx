import { createFileRoute } from "@tanstack/react-router";
import { ReviewPage } from "@/features/transaction-form/review-page";

const Review = () => {
  const { slipId } = Route.useParams();
  return <ReviewPage key={slipId} slipId={slipId} />;
};

export const Route = createFileRoute("/_app/review/$slipId")({ component: Review });
