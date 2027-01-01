import type { ReactNode } from "react";
import { SectionLabel } from "@/components/shared/page";
import { Card } from "@/components/ui/card";
import { text } from "@/utils/text";

type SetupStepsProps = {
  steps: readonly string[];
  /** A longer explanation, below the short steps. */
  children?: ReactNode;
};

export const SetupSteps = ({ steps, children }: SetupStepsProps) => {
  return (
    <section>
      <SectionLabel>{text.settingsPage.tokens.steps}</SectionLabel>
      <Card className="flex flex-col gap-4 p-4">
        <ol className="flex flex-col gap-3">
          {steps.map((step, index) => (
            <li key={step} className="flex gap-3">
              <span
                aria-hidden
                className="flex size-6 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-medium"
              >
                {index + 1}
              </span>
              <span className="min-w-0 flex-1">{step}</span>
            </li>
          ))}
        </ol>
        {children}
      </Card>
    </section>
  );
};
