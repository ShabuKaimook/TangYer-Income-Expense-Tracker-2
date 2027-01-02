import { ToggleGroup } from "radix-ui";
import { cn } from "@/utils/cn";

type ColorPickerProps<Key extends string> = {
  colors: readonly Key[];
  looks: Record<Key, { tile: string; label: string }>;
  value: Key;
  onChange: (color: Key) => void;
  /** The id of the text that names this choice. */
  labelledBy: string;
  /** Shows the color of the icon on its background, like a category. */
  dot?: boolean;
  disabled?: boolean;
};

export const ColorPicker = <Key extends string>(props: ColorPickerProps<Key>) => {
  const { colors, looks, value, onChange, labelledBy, dot, disabled } = props;
  return (
    <ToggleGroup.Root
      type="single"
      aria-labelledby={labelledBy}
      value={value}
      disabled={disabled}
      onValueChange={(color) => color && onChange(color as Key)}
      className="grid grid-cols-8 gap-1"
    >
      {colors.map((key) => (
        <ToggleGroup.Item
          key={key}
          value={key}
          aria-label={looks[key].label}
          className="group flex h-11 items-center justify-center rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <span
            className={cn(
              "flex size-9 items-center justify-center rounded-full ring-current ring-offset-2 ring-offset-popover group-data-[state=on]:ring-2",
              looks[key].tile,
            )}
          >
            {dot && <span className="size-4 rounded-full bg-current" />}
          </span>
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
};
