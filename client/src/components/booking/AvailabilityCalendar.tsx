"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { format, isBefore, startOfDay } from "date-fns";

interface AvailabilityCalendarProps {
  selectedDate: string;
  onSelectDate: (dateStr: string) => void;
  minDate?: Date;
  maxDate?: Date | null;
  isDateDisabled: (date: Date) => boolean;
  onClose?: () => void;
  initialMonth?: Date;
}

export default function AvailabilityCalendar({
  selectedDate,
  onSelectDate,
  isDateDisabled,
  onClose,
  initialMonth,
}: AvailabilityCalendarProps) {
  const [currentMonth, setCurrentMonth] = useState(initialMonth || new Date());

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDay = new Date(year, month, 1).getDay();

  const days = [];
  for (let i = 0; i < firstDay; i++) {
    days.push(<div key={`empty-${i}`} className="h-8" />);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const date = startOfDay(new Date(year, month, day));
    const dateStr = format(date, "yyyy-MM-dd");
    const disabled = isDateDisabled(date);
    const isSelected = selectedDate === dateStr;

    days.push(
      <button
        key={day}
        type="button"
        disabled={disabled}
        onClick={() => {
          onSelectDate(dateStr);
          onClose?.();
        }}
        className={`h-8 w-8 rounded-full flex items-center justify-center text-sm ${
          disabled
            ? "bg-red-100 text-red-500 cursor-not-allowed line-through"
            : isSelected
              ? "bg-blue-600 text-white"
              : "hover:bg-blue-100 text-gray-800"
        }`}
      >
        {day}
      </button>
    );
  }

  return (
    <div className="p-4 bg-white border rounded-lg shadow-lg z-50 w-72">
      <div className="flex justify-between items-center mb-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setCurrentMonth(new Date(year, month - 1, 1))}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="font-semibold text-sm">
          {currentMonth.toLocaleString("fr-FR", { month: "long", year: "numeric" })}
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setCurrentMonth(new Date(year, month + 1, 1))}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-gray-500 mb-2">
        {["Di", "Lu", "Ma", "Me", "Je", "Ve", "Sa"].map((d) => (
          <div key={d}>{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">{days}</div>
    </div>
  );
}
