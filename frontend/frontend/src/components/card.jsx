import React from "react";

export default function Card({ children, className, style }) {
  return (
    <div
      style={style}
      className={`bg-white rounded-xl shadow-md p-6 ${className}`}
    >
      {children}
    </div>
  );
}
