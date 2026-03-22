import React from "react";

export default function Textarea({ value, onChange, placeholder, className, style }) {
  return (
    <textarea
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      style={style}
      className={`w-full p-3 rounded-lg border border-gray-300 bg-white 
        focus:ring-2 focus:ring-indigo-500 focus:outline-none resize-none text-gray-900 ${className}`}
    />
  );
}
