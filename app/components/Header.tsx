"use client"
import logo from "@/public/images/kria.png"
import angleRight from "@/public/images/angle-right.svg"
import { useAuth } from "@/app/components/AuthContext";
import Image from "next/image"
import Link from "next/link"

export default function Header() {
    const { user, loading, signOut } = useAuth();

    return (
        <header className="flex h-15 shrink-0 items-center justify-between border-b border-neutral-light px-4 font-sans text-base leading-5">
            <div className="flex items-center gap-16">
                <Link href="/" className="flex items-center gap-2 font-display text-2xl font-black text-primary">
                    <Image src={logo} alt="" width={32} height={32} className="size-8 drop-shadow-[0_2px_2px_#00000040]" preload />
                    Kría
                </Link>
                <nav className="flex items-center gap-8 text-neutral-text">
                    <Link href="/discover" className="flex items-center gap-2">
                        Discover
                        <Image src={angleRight} alt="" className="rotate-90" />
                    </Link>
                    <Link href="/discover" className="flex items-center gap-2">
                        Record
                        <Image src={angleRight} alt="" className="rotate-90" />
                    </Link>
                    <Link href="/discover">Social</Link>
                    <Link href="/discover">Saved</Link>
                </nav>
            </div>

            {/* Profile / Auth: stays empty until we know who is logged in */}
            {!loading && (
                user ? (
                    <Link href={`/profile/${user.id}`} className="text-neutral-text">
                        {user.user_metadata?.display_name ?? user.email}
                    </Link>
                ) : (
                    <Link href="/signup" className="rounded-sm bg-primary px-4 py-2 font-bold text-white">
                        Sign Up
                    </Link>
                )
            )}
        </header>
    )
}
