import { Link, type LinkProps } from "@tanstack/react-router";
import { ChartColumn, ChevronRight, type LucideIcon, Store, Target } from "lucide-react";
import type { ReactNode } from "react";
import { SectionLabel } from "@/components/shared/page";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Card } from "@/components/ui/card";
import { SettingsSubPage } from "@/features/settings/sub-page";
import openAccountsImage from "@/features/tutorial/images/open-accounts.webp";
import addAccountImage from "@/features/tutorial/images/add-account.webp";
import addButtonImage from "@/features/tutorial/images/add-button.webp";
import uploadImage from "@/features/tutorial/images/upload.webp";
import reviewBadgeImage from "@/features/tutorial/images/review-badge.webp";
import pickSlipImage from "@/features/tutorial/images/pick-slip.webp";
import confirmImage from "@/features/tutorial/images/confirm.webp";
import openPayeesImage from "@/features/tutorial/images/open-payees.webp";
import openBudgetImage from "@/features/tutorial/images/open-budget.webp";
import openSummaryImage from "@/features/tutorial/images/open-summary.webp";
import { text } from "@/utils/text";

const t = text.tutorialPage;

type GuideProps = {
  /** A step number or an icon. */
  mark: ReactNode;
  title: string;
  body: string;
  /** One screenshot for each line of `where`, in the same order. */
  images: readonly string[];
  where: readonly string[];
  link?: { to: LinkProps["to"]; label: string };
};

const Guide = ({ mark, title, body, images, where, link }: GuideProps) => {
  return (
    <li className="py-4">
      <div className="flex gap-3 px-4">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary font-semibold text-primary">
          {mark}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h3 className="pt-1 font-semibold">{title}</h3>
          <p className="text-muted-foreground">{body}</p>
        </div>
      </div>
      {/* Swipe sideways on a phone. The next picture shows a little, so it is clear that there are more. */}
      <ol
        tabIndex={images.length > 1 ? 0 : undefined}
        aria-label={t.steps(title)}
        className="flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 pt-4 pb-2 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
      >
        {images.map((image, index) => (
          <li key={image} className="flex w-56 shrink-0 snap-start flex-col gap-2">
            {/* The line below says the same, so the picture needs no other words. */}
            <img
              src={image}
              alt=""
              width={780}
              height={1160}
              loading="lazy"
              className="h-auto w-full rounded-2xl border border-input"
            />
            <p className="text-sm">
              {images.length > 1 && <b className="font-semibold text-primary">{index + 1}. </b>}
              {where[index]}
            </p>
          </li>
        ))}
      </ol>
      {link && (
        <Link
          to={link.to}
          className="mx-4 -mb-2 inline-flex min-h-11 items-center gap-1 rounded-lg font-medium text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
        >
          {link.label}
          <ChevronRight aria-hidden className="size-4" />
        </Link>
      )}
    </li>
  );
};

const icon = (Icon: LucideIcon) => <Icon aria-hidden className="size-4" />;

/**
 * Only what works today. Add a step when the iPhone Shortcut and the widgets are ready.
 * The screenshots use sample data. Take them again when a page in them changes.
 */
export const TutorialPage = () => {
  return (
    <SettingsSubPage title={t.title}>
      <p className="hidden px-1 text-muted-foreground lg:block">{t.desktop}</p>
      <section>
        <SectionLabel>{t.start}</SectionLabel>
        <Card>
          <ol className="divide-y">
            <Guide
              mark={1}
              {...t.accounts}
              images={[openAccountsImage, addAccountImage]}
              link={{ to: "/settings/accounts", label: t.accounts.link }}
            />
            <Guide mark={2} {...t.upload} images={[addButtonImage, uploadImage]} />
            <Guide
              mark={3}
              {...t.review}
              images={[reviewBadgeImage, pickSlipImage, confirmImage]}
              link={{ to: "/review", label: t.review.link }}
            />
          </ol>
        </Card>
      </section>

      <section>
        <SectionLabel>{t.more}</SectionLabel>
        <Card>
          <ul className="divide-y">
            <Guide
              mark={icon(Store)}
              {...t.payees}
              images={[openPayeesImage]}
              link={{ to: "/settings/payees", label: t.payees.link }}
            />
            <Guide
              mark={icon(Target)}
              {...t.budget}
              images={[openBudgetImage]}
              link={{ to: "/categories/budget", label: t.budget.link }}
            />
            <Guide
              mark={icon(ChartColumn)}
              {...t.summary}
              images={[openSummaryImage]}
              link={{ to: "/summary", label: t.summary.link }}
            />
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
