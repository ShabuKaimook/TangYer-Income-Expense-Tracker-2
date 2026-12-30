import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { text } from "@/utils/text";

type LoginLayoutProps = {
  title: string;
  description?: string;
  children: ReactNode;
  /** Links to the other login pages. */
  footer?: ReactNode;
};

/** Every page someone sees before they are signed in. */
export const LoginLayout = ({ title, description, children, footer }: LoginLayoutProps) => {
  return (
    <main className="relative isolate min-h-dvh">
      <div className="absolute inset-x-0 top-0 -z-10 h-72 bg-header" />
      <div className="pt-safe">
        <div className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 pt-12 pb-10 lg:pt-24">
          <p className="px-1 text-3xl font-semibold text-primary">{text.appName}</p>
          <Card className="flex flex-col gap-5 p-5">
            <div className="flex flex-col gap-1">
              <h1 className="text-2xl font-semibold text-balance">{title}</h1>
              {description && <p className="text-muted-foreground">{description}</p>}
            </div>
            {children}
          </Card>
          {footer && <div className="flex flex-wrap items-center justify-center gap-x-1 text-muted-foreground">{footer}</div>}
        </div>
      </div>
    </main>
  );
};

/** Tall enough to tap, also between words. */
export const loginLinkClass =
  "inline-flex min-h-11 items-center rounded-lg px-1 font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring";
