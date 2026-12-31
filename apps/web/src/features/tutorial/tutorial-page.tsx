import { Link, type LinkProps } from "@tanstack/react-router";
import { ChartColumn, ChevronRight, type LucideIcon, Plus, Store, Target } from "lucide-react";
import type { ReactNode } from "react";
import { SectionLabel } from "@/components/shared/page";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Card } from "@/components/ui/card";
import { SettingsSubPage } from "@/features/settings/sub-page";
import { reviewBadgeLook } from "@/features/transactions/review-badge";
import { text } from "@/utils/text";

const t = text.tutorialPage;

type GuideProps = {
  /** A step number or an icon. */
  mark: ReactNode;
  title: string;
  body: string;
  /** What to look for in the app. Only a picture: it cannot be tapped. */
  picture?: ReactNode;
  link?: { to: LinkProps["to"]; label: string };
};

const Guide = ({ mark, title, body, picture, link }: GuideProps) => {
  return (
    <li className="flex gap-3 p-4">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary font-semibold text-primary">
        {mark}
      </span>
      <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
        <h3 className="pt-1 font-semibold">{title}</h3>
        <p className="text-muted-foreground">{body}</p>
        {picture && (
          <div aria-hidden className="py-2">
            {picture}
          </div>
        )}
        {link && (
          <Link
            to={link.to}
            className="-mb-2 inline-flex min-h-11 items-center gap-1 rounded-lg font-medium text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
          >
            {link.label}
            <ChevronRight aria-hidden className="size-4" />
          </Link>
        )}
      </div>
    </li>
  );
};

const icon = (Icon: LucideIcon) => <Icon aria-hidden className="size-4" />;

const accountPicture = (
  <span className="inline-block rounded-lg bg-secondary px-3 py-2 text-foreground">xxx-x-x1234-x</span>
);

const addPicture = (
  <span className="flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-float">
    <Plus className="size-6" />
  </span>
);

const badgePicture = (
  <span className={reviewBadgeLook}>
    {text.transactionsPage.toReview(2)}
    <ChevronRight className="size-4" />
  </span>
);

/** Only what works today. Add a step when the iPhone Shortcut and the widgets are ready. */
export const TutorialPage = () => {
  return (
    <SettingsSubPage title={t.title}>
      <section>
        <SectionLabel>{t.start}</SectionLabel>
        <Card>
          <ol className="divide-y">
            <Guide
              mark={1}
              {...t.accounts}
              picture={accountPicture}
              link={{ to: "/settings/accounts", label: t.accounts.link }}
            />
            <Guide mark={2} {...t.upload} picture={addPicture} />
            <Guide mark={3} {...t.review} picture={badgePicture} link={{ to: "/review", label: t.review.link }} />
          </ol>
        </Card>
      </section>

      <section>
        <SectionLabel>{t.more}</SectionLabel>
        <Card>
          <ul className="divide-y">
            <Guide mark={icon(Store)} {...t.payees} link={{ to: "/settings/payees", label: t.payees.link }} />
            <Guide mark={icon(Target)} {...t.budget} link={{ to: "/categories/budget", label: t.budget.link }} />
            <Guide mark={icon(ChartColumn)} {...t.summary} link={{ to: "/summary", label: t.summary.link }} />
          </ul>
        </Card>
      </section>

      <section>
        <SectionLabel>{t.questionsTitle}</SectionLabel>
        <Card>
          <Accordion className="divide-y">
            {t.questions.map(({ question, answer }) => (
              <AccordionItem key={question} value={question}>
                <AccordionTrigger className="min-h-14 px-4 py-2">
                  <span className="min-w-0 flex-1">{question}</span>
                </AccordionTrigger>
                <AccordionContent className="px-4 pb-4 text-muted-foreground">{answer}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Card>
      </section>
    </SettingsSubPage>
  );
};
