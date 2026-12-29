"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type SubmitEvent } from "react";
import { useAuth } from "@/app/components/AuthContext";

export const inputStyles =
  "w-full rounded-default border border-neutral bg-white px-4 py-2 text-black text-button placeholder:text-neutral-text focus-visible:outline-2 focus-visible:outline-primary";

export function getRedirectUrl() {
  const { origin, search } = window.location;
  const next = new URLSearchParams(search).get("next");
  if (!next || !URL.canParse(next, origin)) return "/";

  const url = new URL(next, origin);
  const isSafe = url.origin === origin && !url.pathname.startsWith("//")
  return isSafe && url.pathname !== "/login" ? url.href : "/";
}

export default function LoginForm() {
  const { user, login } = useAuth();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Runs after a successful login, and for visitors who are already logged in.
  useEffect(() => {
    if (user) router.replace(getRedirectUrl());
  }, [user, router]);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    setError(null);
    setSubmitting(true);
    const authError = await login(
      String(formData.get("email")),
      String(formData.get("password"))
    );
    setSubmitting(false);
    if (authError) setError(authError.message);
  }

  return (
    <form
      method="post"
      onSubmit={handleSubmit}
      className="group flex w-full max-w-100 flex-col gap-4 rounded-default bg-white/70 px-4 py-8 font-sans text-body leading-5 text-black"
    >
      <h1 className="text-center text-title font-bold leading-6">Log In</h1>

      <label className="flex flex-col gap-1">
        Email
        <input
          name="email"
          type="email"
          autoComplete="email"
          placeholder="Your Email"
          required
          className={inputStyles}
        />
      </label>

      <label className="flex flex-col gap-1">
        Password
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="Password"
          required
          className={inputStyles}
        />
      </label>

      {error && (
        <p role="alert" className="rounded-default bg-white px-4 py-2 text-sm text-primary">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="cursor-pointer rounded-default text-white bg-primary py-2 font-bold group-invalid:cursor-not-allowed group-invalid:opacity-50 disabled:cursor-default disabled:opacity-70"
      >
        {submitting ? "Logging in…" : "Log In"}
      </button>

      <p className="text-center text-small">
        By continuing, you are agreeing to our{" "}
        <Link href="/terms" className="hover:underline text-blue-600">Terms of Service</Link> and{" "}
        <Link href="/privacy" className="hover:underline text-blue-600">Privacy Policy</Link>.
      </p>

      <p className="text-center">
        <Link href="/signup" className="text-body hover:underline">Create New Account</Link>
      </p>
    </form>
  );
}
