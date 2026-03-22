import React, { useState } from "react";

export function Select({ value, onValueChange, children }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative w-full">
      {children({ value, onValueChange, open, setOpen })}
    </div>
  );
}

export function SelectTrigger({ value, placeholder, className, style, onClick }) {
  return (
    <button
      onClick={onClick}
      style={style}
      className={`w-full border border-gray-300 rounded-lg p-3 text-left 
        flex justify-between items-center hover:border-indigo-500 ${className}`}
    >
      <span>{value || placeholder}</span>
      <span className="text-gray-500">▼</span>
    </button>
  );
}

export function SelectContent({ open, children }) {
  if (!open) return null;

  return (
    <div className="absolute w-full bg-white border border-gray-200 rounded-lg shadow-lg mt-1 z-50 max-h-60 overflow-y-auto">
      {children}
    </div>
  );
}

export function SelectItem({ value, children, onSelect }) {
  return (
    <div
      onClick={() => onSelect(value)}
      className="p-3 hover:bg-indigo-100 cursor-pointer text-gray-800"
    >
      {children || value}
    </div>
  );
}

export function SelectValue({ value }) {
  return <span>{value}</span>;
}
