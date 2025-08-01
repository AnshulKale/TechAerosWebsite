'use client';

import { useState, useEffect } from 'react';
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function RangeSliderFilter({ title, min, max, step, initialMin, initialMax, onApply }) {
  const [values, setValues] = useState([initialMin || min, initialMax || max]);

  useEffect(() => {
    setValues([initialMin || min, initialMax || max]);
  }, [initialMin, initialMax, min, max]);

  const handleSliderChange = (newValues) => {
    setValues(newValues);
  };

  const handleInputChange = (index, value) => {
    const newValues = [...values];
    const numericValue = value === '' ? (index === 0 ? min : max) : Number(value);
    newValues[index] = numericValue;
    setValues(newValues);
  };

  const handleApply = () => {
    if (values[0] !== min || values[1] !== max) {
      onApply(values[0], values[1]);
    }
  };

  return (
    <div className="space-y-4 p-1">
      <p className="font-semibold text-sm">{title}</p>
      <Slider
        min={min}
        max={max}
        step={step}
        value={values}
        onValueChange={handleSliderChange}
      />
      <div className="flex items-center gap-2">
        <Input
          type="number"
          placeholder="Min"
          value={values[0]}
          onChange={(e) => handleInputChange(0, e.target.value)}
          className="w-full h-8"
        />
        <span className="text-muted-foreground">-</span>
        <Input
          type="number"
          placeholder="Max"
          value={values[1]}
          onChange={(e) => handleInputChange(1, e.target.value)}
          className="w-full h-8"
        />
      </div>
      <Button onClick={handleApply} size="sm" className="w-full">Apply</Button>
    </div>
  );
}
