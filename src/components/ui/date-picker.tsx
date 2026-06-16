
import * as React from "react"
import { format, parse, isValid } from "date-fns"
import { CalendarIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Input } from "@/components/ui/input"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"

interface DatePickerProps {
  date?: Date | null
  onSelect?: (date: Date | undefined) => void
  placeholder?: string
  className?: string
  disabled?: boolean
}

export function DatePicker({
  date,
  onSelect,
  placeholder = "DD/MM/AAAA",
  className,
  disabled
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false)
  const [inputValue, setInputValue] = React.useState(date ? format(date, "dd/MM/yyyy") : "")

  // Sync input value with date prop
  React.useEffect(() => {
    setInputValue(date ? format(date, "dd/MM/yyyy") : "")
  }, [date])

  const handleSelect = (selectedDate: Date | undefined) => {
    onSelect?.(selectedDate)
    setOpen(false) // Close the popover after selecting a date
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value.replace(/\D/g, "") // Remove non-digits
    
    // Auto-format as user types
    if (value.length >= 2) {
      value = value.slice(0, 2) + "/" + value.slice(2)
    }
    if (value.length >= 5) {
      value = value.slice(0, 5) + "/" + value.slice(5, 9)
    }
    
    setInputValue(value)
    
    // Try to parse complete date
    if (value.length === 10) {
      const parsed = parse(value, "dd/MM/yyyy", new Date())
      if (isValid(parsed)) {
        onSelect?.(parsed)
      }
    }
  }

  const handleInputBlur = () => {
    // Validate and parse on blur
    if (inputValue.length === 10) {
      const parsed = parse(inputValue, "dd/MM/yyyy", new Date())
      if (isValid(parsed)) {
        onSelect?.(parsed)
      } else {
        setInputValue(date ? format(date, "dd/MM/yyyy") : "")
      }
    } else if (inputValue.length === 0) {
      onSelect?.(undefined)
    } else {
      setInputValue(date ? format(date, "dd/MM/yyyy") : "")
    }
  }

  return (
    <div className={cn("flex gap-2", className)}>
      <Input
        value={inputValue}
        onChange={handleInputChange}
        onBlur={handleInputBlur}
        placeholder={placeholder}
        disabled={disabled}
        className="flex-1"
        maxLength={10}
      />
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            disabled={disabled}
            size="icon"
            className="shrink-0"
          >
            <CalendarIcon className="h-4 w-4" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={date || undefined}
            onSelect={handleSelect}
            initialFocus
            className="pointer-events-auto"
          />
        </PopoverContent>
      </Popover>
    </div>
  )
}
