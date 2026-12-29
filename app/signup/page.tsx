import type { Metadata } from "next";
import Image from "next/image";
import lake from "@/public/images/signup-penguins.jpg";
import SignUpForm from "../components/SignUpForm";

export const metadata: Metadata = {
  title: "Sign Up | Kría",
};

export default function SignUpPage() {
  return (
    <main className="relative flex flex-1 items-center justify-center px-4 py-12">
      <Image
        src={lake}
        alt=""
        fill
        sizes="100vw"
        placeholder="blur"
        preload
        className="-z-10 object-cover object-[50%_72%]"
      />
      <SignUpForm />
    </main>
  );
}
