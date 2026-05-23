'use client';

import { useState, useEffect } from 'react';
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function RangeSliderFilter({ title, min, max, step, initialMin, initialMax, onApply, prefix = '' }) {
  const [values, setValues] = useState([
    initialMin !== null && initialMin !== undefined ? Number(initialMin) : min,
    initialMax !== null && initialMax !== undefined ? Number(initialMax) : max,
  ]);

  useEffect(() => {
    setValues([
      initialMin !== null && initialMin !== undefined ? Number(initialMin) : min,
      initialMax !== null && initialMax !== undefined ? Number(initialMax) : max,
    ]);
  }, [initialMin, initialMax, min, max]);

  const handleSliderChange = (newValues) => {
    setValues(newValues);
  };

  const handleInputChange = (index, rawValue) => {
    const newValues = [...values];
    const numeric = rawValue === '' ? (index === 0 ? min : max) : Number(rawValue);
    newValues[index] = numeric;
    setValues(newValues);
  };

  const handleApply = () => {
    if (values[0] !== min || values[1] !== max) {
      onApply(values[0], values[1]);
    }
  };

  const fmt = (v) => `${prefix}${v.toLocaleString()}`;

  const isFullRange = values[0] === min && values[1] === max;

  return (
    <div className="space-y-4 p-1">
      {title && <p className="font-semibold text-sm">{title}</p>}

      {/* Live range display */}
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground">Selected range</span>
        <span className="text-sm font-semibold tabular-nums">
          {isFullRange ? 'Any' : `${fmt(values[0])} — ${fmt(values[1])}`}
        </span>
      </div>

      {/* Slider — two thumbs because value is a 2-element array */}
      <div className="px-1">
        <Slider
          min={min}
          max={max}
          step={step}
          value={values}
          onValueChange={handleSliderChange}
          className="mt-2"
        />
        {/* Min / Max labels beneath the track */}
        <div className="flex justify-between mt-1">
          <span className="text-xs text-muted-foreground">{fmt(min)}</span>
          <span className="text-xs text-muted-foreground">{fmt(max)}</span>
        </div>
      </div>

      {/* Manual number inputs */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          {prefix && (
            <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">{prefix}</span>
          )}
          <Input
            type="number"
            placeholder="Min"
            value={values[0]}
            onChange={(e) => handleInputChange(0, e.target.value)}
            className={`h-8 ${prefix ? 'pl-5' : ''}`}
          />
        </div>
        <span className="text-muted-foreground text-sm">—</span>
        <div className="relative flex-1">
          {prefix && (
            <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">{prefix}</span>
          )}
          <Input
            type="number"
            placeholder="Max"
            value={values[1]}
            onChange={(e) => handleInputChange(1, e.target.value)}
            className={`h-8 ${prefix ? 'pl-5' : ''}`}
          />
        </div>
      </div>

      <Button onClick={handleApply} size="sm" className="w-full">Apply</Button>
    </div>
  );
}
