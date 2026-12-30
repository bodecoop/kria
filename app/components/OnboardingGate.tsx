"use client";

import { usePathname } from "next/navigation";
import { useAuth } from "./AuthContext";
import OnboardingForm from "./OnboardingForm";

// Login and signup redirect first, so the form opens over the page they lead to.
const allowedPaths = ["/login", "/signup", "/terms", "/privacy"];

export default function OnboardingGate() {
  const { profile } = useAuth();
  const pathname = usePathname();
  const needsOnboarding = profile !== null && !profile.username;

  if (!needsOnboarding || allowedPaths.includes(pathname)) return null;
  return <OnboardingForm />;
}
