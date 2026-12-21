import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar as CalendarIcon } from "lucide-react";
import { useState, type ReactNode } from "react";

export type DatePickerFormProps = {
  name?: string;
  placeholder?: string;
};

type DatePickerPopoverProps = {
  children: ReactNode;
  formFields: ReactNode;
  hasSelection: boolean;
  label: string;
  placeholder: string;
};

const DatePickerPopover = ({
  children,
  formFields,
  hasSelection,
  label,
  placeholder,
}: DatePickerPopoverProps) => {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="secondary"
            data-empty={!hasSelection}
            className="justify-between"
          >
            {label || placeholder}
            <CalendarIcon data-icon="inline-end" />
          </Button>
        }
      />
      {formFields}
      <PopoverContent className="w-auto p-0" align="start">
        {children}
      </PopoverContent>
    </Popover>
  );
};

export default DatePickerPopover;
