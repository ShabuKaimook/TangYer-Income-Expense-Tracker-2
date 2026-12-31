import type { Option } from "@/components/shared/option-select";
import type { Bank } from "@/features/accounts/types";

const labelOf = ({ code, name }: Bank) => `${code} ${name}`;

/** An account may already use a bank that is not in the list. Editing it must not lose that. */
export const bankOptions = (banks: Bank[], current: string): Option[] => {
  const options = banks.map((bank) => ({ value: bank.code, label: labelOf(bank) }));
  const listed = !current || banks.some(({ code }) => code === current);
  return listed ? options : [...options, { value: current, label: current }];
};

export const bankLabel = (banks: Bank[], current: string) => {
  const bank = banks.find(({ code }) => code === current);
  return bank ? labelOf(bank) : current;
};
