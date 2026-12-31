// Based on shadcn/ui drawer (new-york-v4), bottom only. Vaul slides it up and down and lets a person drag it closed.
import { type ComponentProps, useEffect } from "react";
import { Drawer as DrawerPrimitive } from "vaul";
import { useKeyboardSpace } from "@/hooks/use-keyboard-space";
import { cn } from "@/utils/cn";

const Drawer = (props: ComponentProps<typeof DrawerPrimitive.Root>) => {
  // Vaul moves the drawer too far on iPhones, so DrawerContent makes room for the keyboard itself.
  return <DrawerPrimitive.Root data-slot="drawer" repositionInputs={false} {...props} />;
};

const DrawerContent = ({ className, style, children, ...props }: ComponentProps<typeof DrawerPrimitive.Content>) => {
  const keyboardSpace = useKeyboardSpace();
  const maxHeight = keyboardSpace?.maxHeight;

  // The drawer gets shorter when the keyboard opens, which can hide the field a person is typing in.
  useEffect(() => {
    if (maxHeight) document.activeElement?.scrollIntoView({ block: "nearest" });
  }, [maxHeight]);

  return (
    <DrawerPrimitive.Portal>
      <DrawerPrimitive.Overlay
        data-slot="drawer-overlay"
        className="fixed inset-0 z-50 bg-foreground/45 motion-reduce:animate-none!"
      />
      <DrawerPrimitive.Content
        data-slot="drawer-content"
        className={cn(
          "fixed inset-x-0 bottom-0 z-50 flex max-h-11/12 flex-col rounded-t-3xl bg-popover text-popover-foreground outline-none motion-reduce:animate-none!",
          className,
        )}
        style={{ ...style, ...keyboardSpace }}
        {...props}
      >
        <div aria-hidden className="mx-auto mt-3 h-1.5 w-12 shrink-0 rounded-full bg-input/40" />
        {children}
      </DrawerPrimitive.Content>
    </DrawerPrimitive.Portal>
  );
};

const DrawerClose = DrawerPrimitive.Close;
const DrawerTitle = DrawerPrimitive.Title;
const DrawerDescription = DrawerPrimitive.Description;

export { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerTitle };
