"use client";

import { useActionState } from "react";
import { signIn, signUp, type AuthFormState } from "@/lib/actions/auth";

type AuthFormProps = {
  mode: "sign-in" | "sign-up";
  /** Where to go afterwards. */
  next: string;
  initialError?: string;
};

export function AuthForm({ mode, next, initialError }: AuthFormProps) {
  const isSignUp = mode === "sign-up";
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(
    isSignUp ? signUp : signIn,
    { error: initialError },
  );

  if (state.notice) {
    return (
      <p role="status" className="mt-6 rounded-md bg-raised px-4 py-3">
        {state.notice}
      </p>
    );
  }

  return (
    <form action={formAction} className="mt-6 space-y-5">
      <input type="hidden" name="next" value={next} />
      {isSignUp && (
        <Field
          label="Channel name"
          hint="Shown next to every video you publish."
          name="channel_name"
          autoComplete="nickname"
          maxLength={50}
          defaultValue={state.channelName}
        />
      )}
      <Field
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        defaultValue={state.email}
      />
      <Field
        label="Password"
        hint={isSignUp ? "At least 8 characters." : undefined}
        name="password"
        type="password"
        autoComplete={isSignUp ? "new-password" : "current-password"}
        minLength={isSignUp ? 8 : undefined}
      />
      <p role="alert" className="text-sm font-medium text-danger empty:hidden">
        {state.error}
      </p>
      <button
        type="submit"
        disabled={pending}
        className="w-full cursor-pointer rounded-full bg-accent px-4 py-2.5 font-semibold text-on-accent hover:bg-accent-strong disabled:cursor-default disabled:opacity-60"
      >
        {isSignUp
          ? pending
            ? "Creating account…"
            : "Create account"
          : pending
            ? "Signing in…"
            : "Sign in"}
      </button>
    </form>
  );
}

function Field({
  label,
  hint,
  name,
  ...input
}: {
  label: string;
  hint?: string;
  name: string;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label htmlFor={name} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={name}
        name={name}
        required
        aria-describedby={hint ? `${name}-hint` : undefined}
        className="mt-1.5 block w-full rounded-md border border-muted/60 bg-surface px-3 py-2.5 text-ink"
        {...input}
      />
      {hint && (
        <p id={`${name}-hint`} className="mt-1.5 text-[0.8125rem] text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}
