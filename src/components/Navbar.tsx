import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Menu, X, ArrowUpRight, UserRound, Shield } from "lucide-react";
import Logo from "./Logo";
import { GitHubIcon } from "./icons";
import { GITHUB_URL, DOWNLOAD_URL, navLinks } from "@/lib/content";
import { Container } from "./ui";
import { cn } from "@/utils/cn";
import { useAuth } from "@/context/AuthContext";

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { user, isAdmin } = useAuth();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-300",
        scrolled || open
          ? "border-b border-ink-950/[0.06] bg-[#fbfaf8]/80 backdrop-blur-xl"
          : "border-b border-transparent bg-transparent"
      )}
    >
      {/* top accent hairline */}
      <div className="h-px w-full bg-gradient-to-r from-transparent via-snap-500/50 to-transparent opacity-60" />
      <Container>
        <div className="flex h-16 items-center justify-between">
          <a
            href="#top"
            className="rounded-md"
            aria-label="SnapNotes home"
            onClick={() => setOpen(false)}
          >
            <Logo />
          </a>

          <nav
            aria-label="Primary"
            className="hidden items-center gap-7 lg:flex"
          >
            {navLinks.map((l) => (
              <a
                key={l.href}
                href={l.href}
                className="text-[14.5px] font-medium text-ink-800/80 transition-colors hover:text-ink-950"
              >
                {l.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-2 lg:flex">
            <a
              href={GITHUB_URL}
              className="inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[14px] font-medium text-ink-800/80 transition-colors hover:bg-ink-950/[0.05] hover:text-ink-950"
            >
              <GitHubIcon className="h-4 w-4" />
              <span className="hidden xl:inline">View on GitHub</span>
              <span className="xl:hidden">GitHub</span>
            </a>
            {user ? (
              <>
                {isAdmin && (
                  <Link
                    to="/admin"
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-snap-50 px-3.5 text-[13.5px] font-semibold text-snap-700 ring-1 ring-snap-200/80 transition-colors hover:bg-snap-100"
                  >
                    <Shield className="h-3.5 w-3.5" />
                    Admin
                  </Link>
                )}
                <Link
                  to="/account"
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-ink-950/12 bg-white/80 px-3.5 text-[14px] font-medium text-ink-900 transition-colors hover:border-ink-950/25 hover:bg-white"
                >
                  <UserRound className="h-4 w-4 text-snap-600" />
                  Account
                </Link>
              </>
            ) : (
              <Link
                to="/login"
                className="inline-flex h-9 items-center rounded-full border border-ink-950/12 bg-white/80 px-3.5 text-[14px] font-medium text-ink-900 transition-colors hover:border-ink-950/25 hover:bg-white"
              >
                Sign in
              </Link>
            )}
            <a
              href={DOWNLOAD_URL}
              className="inline-flex h-9 items-center gap-1 rounded-full bg-ink-950 px-4 text-[14px] font-medium text-white transition-all hover:bg-ink-800"
            >
              Get SnapNotes
            </a>
          </div>

          {/* Mobile toggle */}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-ink-900 lg:hidden"
            aria-expanded={open}
            aria-label={open ? "Close menu" : "Open menu"}
          >
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </Container>

      {/* Mobile menu */}
      <div
        aria-hidden={!open}
        className={cn(
          "lg:hidden",
          open
            ? "pointer-events-auto visible"
            : "invisible pointer-events-none"
        )}
      >
        <div
          className={cn(
            "absolute inset-x-0 top-16 overflow-hidden border-b border-ink-950/[0.06] bg-[#fbfaf8]/95 backdrop-blur-xl transition-all duration-200",
            open ? "translate-y-0 opacity-100" : "-translate-y-2 opacity-0"
          )}
        >
          <Container className="py-4">
            <nav aria-label="Mobile" className="flex flex-col">
              {navLinks.map((l) => (
                <a
                  key={l.href}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className="rounded-lg px-2 py-3 text-[17px] font-medium text-ink-900 hover:bg-ink-950/[0.04]"
                >
                  {l.label}
                </a>
              ))}
            </nav>
            <div className="mt-2 flex flex-col gap-2 border-t border-ink-950/[0.06] pt-4">
              {user ? (
                <>
                  <Link
                    to="/account"
                    onClick={() => setOpen(false)}
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white text-[15px] font-medium text-ink-900 ring-1 ring-inset ring-ink-900/12"
                  >
                    <UserRound className="h-4 w-4 text-snap-600" /> Account
                  </Link>
                  {isAdmin && (
                    <Link
                      to="/admin"
                      onClick={() => setOpen(false)}
                      className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-snap-50 text-[15px] font-semibold text-snap-700 ring-1 ring-inset ring-snap-200/80"
                    >
                      <Shield className="h-4 w-4" /> Admin Dashboard
                    </Link>
                  )}
                </>
              ) : (
                <Link
                  to="/login"
                  onClick={() => setOpen(false)}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white text-[15px] font-medium text-ink-900 ring-1 ring-inset ring-ink-900/12"
                >
                  Sign in
                </Link>
              )}
              <a
                href={GITHUB_URL}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white text-[15px] font-medium text-ink-900 ring-1 ring-inset ring-ink-900/12"
              >
                <GitHubIcon className="h-4 w-4" /> View on GitHub
              </a>
              <a
                href={DOWNLOAD_URL}
                onClick={() => setOpen(false)}
                className="inline-flex h-12 items-center justify-center gap-1 rounded-full bg-ink-950 text-[15px] font-medium text-white"
              >
                Get SnapNotes <ArrowUpRight className="h-4 w-4" />
              </a>
            </div>
          </Container>
        </div>
      </div>
    </header>
  );
}
