import React from "react";

export default function Button({ children, onClick, className, disabled, style }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={style}
      className={`px-4 py-2 rounded-lg font-semibold text-white transition disabled:opacity-50 ${className}`}
    >
      {children}
    </button>
  );
}
