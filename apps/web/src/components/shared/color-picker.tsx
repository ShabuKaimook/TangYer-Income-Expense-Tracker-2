import { ToggleGroup } from "radix-ui";
import { type CategoryColorKey, categoryColors, pickableColors } from "@/utils/categories";
import { cn } from "@/utils/cn";

type ColorPickerProps = {
  value: CategoryColorKey;
  onChange: (color: CategoryColorKey) => void;
  /** The id of the text that names this choice. */
  labelledBy: string;
  disabled?: boolean;
};

export const ColorPicker = ({ value, onChange, labelledBy, disabled }: ColorPickerProps) => (
  <ToggleGroup.Root
    type="single"
    aria-labelledby={labelledBy}
    value={value}
    disabled={disabled}
    onValueChange={(color) => color && onChange(color as CategoryColorKey)}
    className="grid grid-cols-8 gap-1"
  >
    {pickableColors.map((key) => (
      <ToggleGroup.Item
        key={key}
        value={key}
        aria-label={categoryColors[key].label}
        className="group flex h-11 items-center justify-center rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        <span
          className={cn(
            "flex size-9 items-center justify-center rounded-full ring-current ring-offset-2 ring-offset-popover group-data-[state=on]:ring-2",
            categoryColors[key].tile,
          )}
        >
          <span className="size-4 rounded-full bg-current" />
        </span>
      </ToggleGroup.Item>
    ))}
  </ToggleGroup.Root>
);
