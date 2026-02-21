"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Authenticated, Unauthenticated } from "convex/react";
import { SignInButton, UserButton } from "@clerk/nextjs";

const navItems = [
  { href: "/", label: "Home" },
  { href: "/generate", label: "Generate Recipe" },
  { href: "/paints", label: "My Paints" },
  { href: "/recipes", label: "Recipes" },
  { href: "/projects", label: "Projects" },
  { href: "/match", label: "Paint Matcher" },
];

export default function Navigation() {
  const pathname = usePathname();

  return (
    <nav className="bg-surface border-b border-border sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-8">
            <Link href="/" className="flex items-center gap-2">
              <span className="font-display text-xl font-semibold text-accent">
                thincoats
              </span>
            </Link>

            <Authenticated>
              <div className="hidden md:flex items-center gap-1">
                {navItems.slice(1).map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      pathname === item.href
                        ? "bg-surface-light text-accent"
                        : "text-foreground-muted hover:text-foreground hover:bg-surface-light"
                    }`}
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </Authenticated>
          </div>

          <div className="flex items-center gap-4">
            <Unauthenticated>
              <SignInButton mode="modal">
                <button className="px-4 py-2 bg-accent text-background rounded-lg text-sm font-medium hover:bg-accent-hover transition-colors">
                  Sign In
                </button>
              </SignInButton>
            </Unauthenticated>
            <Authenticated>
              <UserButton
                afterSignOutUrl="/"
                appearance={{
                  elements: {
                    avatarBox: "w-8 h-8",
                  },
                }}
              />
            </Authenticated>
          </div>
        </div>

        {/* Mobile nav */}
        <Authenticated>
          <div className="md:hidden flex items-center gap-1 pb-3 overflow-x-auto">
            {navItems.slice(1).map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  pathname === item.href
                    ? "bg-surface-light text-accent"
                    : "text-foreground-muted hover:text-foreground"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </Authenticated>
      </div>
    </nav>
  );
}
