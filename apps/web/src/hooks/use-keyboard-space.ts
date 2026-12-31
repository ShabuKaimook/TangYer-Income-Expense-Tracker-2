import { useEffect, useState } from "react";

/** Smaller changes come from the browser's own bars, not from a keyboard. */
const KEYBOARD_MIN_HEIGHT = 120;

type KeyboardSpace = { bottom: number; maxHeight: number };

/**
 * Where a sheet fits while the phone's keyboard is open, or null when it is closed.
 * Safari moves the page up by itself (`offsetTop`), so only the part it did not move is left for `bottom`.
 */
export const useKeyboardSpace = () => {
  const [space, setSpace] = useState<KeyboardSpace | null>(null);

  useEffect(() => {
    const screen = window.visualViewport;
    if (!screen) return;

    const update = () => {
      const covered = window.innerHeight - screen.height;
      const zoomed = screen.scale > 1.01;
      if (zoomed || covered < KEYBOARD_MIN_HEIGHT) return setSpace(null);
      setSpace({ bottom: Math.max(covered - screen.offsetTop, 0), maxHeight: screen.height - 16 });
    };

    update();
    screen.addEventListener("resize", update);
    screen.addEventListener("scroll", update);
    return () => {
      screen.removeEventListener("resize", update);
      screen.removeEventListener("scroll", update);
    };
  }, []);

  return space;
};
