"use client"
import logo from "@/public/icons/kria.png"
import { useAuth } from "@/app/components/AuthContext";
import Image from "next/image"
import Link from "next/link"
import { ChevronDown } from "lucide-react";
import { usePathname } from "next/navigation";

function LoginLink() {
    const pathname = usePathname();
    const href = pathname === "/login" ? "/login" : `/login?next=${encodeURIComponent(pathname)}`;

    return (
        <Link href={href} className="rounded-default outline-1 outline-neutral px-6 py-2 text-body text-black hover:bg-neutral-light">
            Log In
        </Link>
    )
}

export default function Header() {
    const { user, loading, signOut } = useAuth();

    return (
        <header className="flex h-15 shrink-0 items-center justify-between border-b border-neutral-light px-4 font-sans text-button leading-5">
            <div className="flex items-center gap-16">
                <Link href="/" className="flex items-center gap-2 font-display text-2xl font-black text-primary">
                    <Image src={logo} alt="" width={32} height={32} className="size-8 drop-shadow-[0_2px_2px_#00000040]" preload />
                    Kría
                </Link>
                <nav className="flex items-center gap-8 text-black">
                    <Link href="/discover" className="flex items-center gap-2">
                        Discover
                        <ChevronDown className="h-5 w-5"/>
                    </Link>
                    <Link href="/discover" className="flex items-center gap-2">
                        Record
                        <ChevronDown className="h-5 w-5"/>
                    </Link>
                    <Link href="/social">Social</Link>
                    <Link href="/saved">Saved</Link>
                </nav>
            </div>

            {/* Profile Auth: stays empty until we know who is logged in */}
            {!loading && (
                user ? (
                    <Link href={`/profile/${user.id}`} className="text-neutral-text">
                        {user.user_metadata?.display_name ?? user.email}
                    </Link>
                ) : (
                    <LoginLink/>
                )
            )}
        </header>
    )
}
