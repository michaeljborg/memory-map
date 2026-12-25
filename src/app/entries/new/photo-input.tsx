"use client";

import { type ReactNode, useState } from "react";

/** An area to tap, or drop photos on, to add them. */
export function PhotoInput({
  onPick,
  disabled,
  className,
  children,
}: {
  onPick: (files: File[]) => void;
  disabled: boolean;
  className: string;
  children: ReactNode;
}) {
  const [dragging, setDragging] = useState(false);

  return (
    <label
      onDragOver={(event) => {
        event.preventDefault(); // allows dropping
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        // Some systems don't know HEIC, so photos can come without a type.
        const files = Array.from(event.dataTransfer.files);
        if (!disabled) onPick(files.filter(({ type }) => !type || type.startsWith("image/")));
      }}
      className={`empty flex cursor-pointer flex-col items-center justify-center transition-colors hover:border-coral has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-ink ${
        dragging ? "border-coral bg-coral/10" : "bg-card"
      } ${className}`}
    >
      {children}
      <input
        type="file"
        accept="image/*"
        multiple
        disabled={disabled}
        className="sr-only"
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          event.target.value = ""; // so the same photo can be picked again after removing it
          onPick(files);
        }}
      />
    </label>
  );
}
