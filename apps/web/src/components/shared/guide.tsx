import { Link, type LinkProps } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { text } from "@/utils/text";

type GuideProps = {
  /** A step number or an icon. */
  mark: ReactNode;
  title: string;
  body: string;
  /** One screenshot for each line of `where`, in the same order. Without them, the lines are a plain list. */
  images?: readonly string[];
  where: readonly string[];
  link?: { to: LinkProps["to"]; label: string };
};

/** One step with its screenshots. */
export const Guide = ({ mark, title, body, images, where, link }: GuideProps) => {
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
      {images ? (
        <ol
          tabIndex={images.length > 1 ? 0 : undefined}
          aria-label={text.guideImages(title)}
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
      ) : (
        <ol className="flex list-decimal flex-col gap-2 pt-3 pr-4 pl-20 marker:font-semibold marker:text-primary">
          {where.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ol>
      )}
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
