import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar as CalendarIcon, X } from "lucide-react";
import { useState, type ReactNode } from "react";

export type DatePickerFormProps = {
  clearable?: boolean;
  name?: string;
  onClear?: () => void;
  placeholder?: string;
};

type DatePickerPopoverProps = {
  children: ReactNode;
  clearable?: boolean;
  clearLabel: string;
  formFields: ReactNode;
  hasSelection: boolean;
  label: string;
  onClear: () => void;
  placeholder: string;
  openCalendarLabel: string;
};

const DatePickerPopover = ({
  children,
  clearable = true,
  clearLabel,
  formFields,
  hasSelection,
  label,
  onClear,
  placeholder,
  openCalendarLabel,
}: DatePickerPopoverProps) => {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <InputGroup>
        <InputGroupInput
          aria-label={placeholder}
          placeholder={placeholder}
          readOnly
          value={label}
        />
        <InputGroupAddon className="gap-0" align="inline-end">
          {clearable && hasSelection && (
            <InputGroupButton
              aria-label={clearLabel}
              onClick={onClear}
              size="icon-xs"
            >
              <X />
            </InputGroupButton>
          )}
          <PopoverTrigger
            render={
              <InputGroupButton
                aria-label={openCalendarLabel}
                data-empty={!hasSelection}
                size="icon-xs"
              >
                <CalendarIcon />
              </InputGroupButton>
            }
          />
        </InputGroupAddon>
      </InputGroup>
      {formFields}
      <PopoverContent className="w-auto p-0" align="start">
        {children}
      </PopoverContent>
    </Popover>
  );
};

export default DatePickerPopover;
