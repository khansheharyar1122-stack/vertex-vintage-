"use client";

import { InputHTMLAttributes, useId, useState } from "react";
import { Icon } from "./Icon";

export function PasswordField({ hint, ...props }: InputHTMLAttributes<HTMLInputElement> & { hint?: string }) {
  const id = useId();
  const [show, setShow] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        Password
      </label>
      <div className="relative">
        <input id={id} type={show ? "text" : "password"} className="field pr-14" aria-describedby={hint ? `${id}-note` : undefined} {...props} />
        <button
          type="button"
          aria-pressed={show}
          aria-label="Show characters"
          onClick={() => setShow((v) => !v)}
          className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-on-surface-variant hover:text-on-surface"
        >
          <Icon name={show ? "visibility_off" : "visibility"} size={22} />
        </button>
      </div>
      {hint && (
        <p id={`${id}-note`} className="mt-1.5 text-sm text-on-surface-variant">
          {hint}
        </p>
      )}
    </div>
  );
}
