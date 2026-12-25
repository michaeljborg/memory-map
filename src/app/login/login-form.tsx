"use client";

import { useActionState } from "react";
import { login } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);

  return (
    <form action={action} className="card flex flex-col gap-4 p-4">
      <div>
        <label htmlFor="password" className="label">
          Password
        </label>
      <input
        id="password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        autoFocus
        className="input"
      />
      </div>
      {state?.error && <p className="text-sm text-coral-dark">{state.error}</p>}
      <button type="submit" disabled={pending} aria-busy={pending} className="btn-primary">
        {pending ? "Checking…" : "Sign in"}
      </button>
    </form>
  );
}
