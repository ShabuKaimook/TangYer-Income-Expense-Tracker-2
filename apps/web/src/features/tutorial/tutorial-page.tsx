import { ChartColumn, type LucideIcon, Store, Target } from "lucide-react";
import { Guide } from "@/components/shared/guide";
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

const icon = (Icon: LucideIcon) => <Icon aria-hidden className="size-4" />;

/**
 * Only what works today. Add a step when the iPhone Shortcut is ready.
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
