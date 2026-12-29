import logo from "@/public/icons/kria.png"
import Image from "next/image"
import Link from "next/link"

const links = [
    { href: "/about", label: "About" },
    { href: "/contact", label: "Contact" },
    { href: "/terms", label: "Terms of Service" },
    { href: "/privacy", label: "Privacy Policy" },
];

export default function Footer() {
    return (
        <footer className="mt-auto flex shrink-0 flex-col items-center justify-between gap-4 border-t border-neutral-light px-4 py-6 font-sans text-body text-neutral-text md:flex-row">
            <Link href="/" className="flex items-center gap-2 font-display text-title font-black text-primary">
                <Image src={logo} alt="" width={24} height={24} className="size-6" />
                Kría
            </Link>
            <nav aria-label="Footer" className="flex flex-wrap justify-center gap-x-8 gap-y-2">
                {links.map(({ href, label }) => (
                    <Link key={href} href={href} className="hover:text-black hover:underline">
                        {label}
                    </Link>
                ))}
            </nav>
            <p className="text-small">© 2026 Kría</p>
        </footer>
    )
}