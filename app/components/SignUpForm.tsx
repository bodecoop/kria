"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type SubmitEvent } from "react";
import { useAuth } from "@/app/components/AuthContext";
import { getRedirectUrl, inputStyles } from "../components/LoginForm";

export default function SignUpForm() {
  const { user, signUp } = useAuth();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [checkEmail, setCheckEmail] = useState(false);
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
    const { error: authError, needsConfirmation } = await signUp(
        String(formData.get("email")),
        String(formData.get("password"))
    );
    setSubmitting(false);
    if (authError) setError(authError.message);
    setCheckEmail(needsConfirmation);
  }

  return (
    <form
      method="post"
      onSubmit={handleSubmit}
      className="group flex w-full max-w-100 flex-col gap-4 rounded-default bg-white/70 px-4 py-8 font-sans text-body leading-5 text-black"
    >
      <h1 className="text-center text-title font-bold leading-6">Sign Up</h1>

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
          autoComplete="new-password"
          minLength={6}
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

      {checkEmail && (
        <p role="status" className="rounded-default bg-white px-4 py-2">
            Check your email for a link to finish signing up.
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="cursor-pointer rounded-default text-white bg-primary py-2 font-bold group-invalid:cursor-not-allowed group-invalid:opacity-50 disabled:cursor-default disabled:opacity-70"
      >
        {submitting ? "Signing up…" : "Sign Up"}
      </button>

      <p className="text-center text-small">
        By continuing, you are agreeing to our{" "}
        <Link href="/terms" className="hover:underline text-blue-600">Terms of Service</Link> and{" "}
        <Link href="/privacy" className="hover:underline text-blue-600">Privacy Policy</Link>.
      </p>

      <p className="text-center">
        Already a user? <Link href="/login" className="text-body hover:underline">Log In</Link>
      </p>
    </form>
  );
}
