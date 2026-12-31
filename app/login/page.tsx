import type { Metadata } from "next";
import Image from "next/image";
import LoginForm from "@/app/components/LoginForm";
import lake from "@/public/images/login-lake.jpg";

export const metadata: Metadata = {
  title: "Log In | Kría",
};

export default function LoginPage() {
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
      <LoginForm />
      
    </main>
  );
}
