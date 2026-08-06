import * as React from "react";
import { cn } from "~/lib/utils";

interface SliderProps {
  value: number[];
  onValueChange: (value: number[]) => void;
  max?: number;
  min?: number;
  step?: number;
  className?: string;
  disabled?: boolean;
}

export function Slider({
  value,
  onValueChange,
  max = 100,
  min = 0,
  step = 1,
  className,
  disabled = false
}: SliderProps) {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = parseFloat(e.target.value);
    onValueChange([newValue]);
  };

  return (
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value[0] || 0}
      onChange={handleChange}
      disabled={disabled}
      className={cn(
        "h-2 w-full rounded-lg appearance-none cursor-pointer",
        "bg-gray-700 slider-thumb:appearance-none slider-thumb:h-4 slider-thumb:w-4",
        "slider-thumb:rounded-full slider-thumb:bg-blue-500 slider-thumb:cursor-pointer",
        "focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50",
        "disabled:opacity-50 disabled:cursor-not-allowed",
        className
      )}
      style={{
        background: `linear-gradient(to right, #3b82f6 0%, #3b82f6 ${((value[0] || 0) - min) / (max - min) * 100}%, #374151 ${((value[0] || 0) - min) / (max - min) * 100}%, #374151 100%)`
      }}
    />
  );
}