import Logo from "./Logo";
import { Container } from "./ui";
import { GitHubIcon } from "./icons";
import { GITHUB_URL, DOWNLOAD_URL } from "@/lib/content";

export default function Footer() {
  return (
    <footer className="relative border-t border-ink-950/[0.06] bg-[#f6f4f0] pb-10 pt-16">
      <Container>
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <a href="#top" aria-label="SnapNotes home" className="inline-block rounded-md">
              <Logo />
            </a>
            <p className="mt-4 max-w-xs text-[14px] leading-relaxed text-ink-800/60">
              Browser-native note-taking for people who learn, build and explore.
            </p>
            <a
              href={GITHUB_URL}
              className="mt-5 inline-flex items-center gap-2 rounded-full border border-ink-950/10 bg-white px-4 py-2 text-[13px] font-medium text-ink-800 transition-colors hover:border-ink-950/25"
            >
              <GitHubIcon className="h-4 w-4" /> View the source on GitHub
            </a>
          </div>

          <nav aria-label="Footer">
            <p className="mb-3 text-[12px] font-semibold uppercase tracking-wide text-ink-800/40">
              Product
            </p>
            <ul className="space-y-2.5 text-[14px]">
              {[
                { label: "Features", href: "#features" },
                { label: "How it works", href: "#how-it-works" },
                { label: "Use cases", href: "#use-cases" },
                { label: "Get SnapNotes", href: DOWNLOAD_URL },
              ].map((l) => (
                <li key={l.label}>
                  <a href={l.href} className="text-ink-800/65 transition-colors hover:text-ink-950">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Developer">
            <p className="mb-3 text-[12px] font-semibold uppercase tracking-wide text-ink-800/40">
              Developers
            </p>
            <ul className="space-y-2.5 text-[14px]">
              {[
                { label: "GitHub", href: GITHUB_URL },
                { label: "Documentation", href: "#how-it-works" },
                { label: "Privacy", href: "#privacy" },
                { label: "Contact", href: GITHUB_URL },
              ].map((l) => (
                <li key={l.label}>
                  <a href={l.href} className="text-ink-800/65 transition-colors hover:text-ink-950">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-ink-950/[0.06] pt-6 sm:flex-row sm:items-center">
          <p className="text-[13px] text-ink-800/45">© 2026 SnapNotes</p>
          <p className="text-[13px] text-ink-800/40">
            Built for Chromium-based browsers · designed to stay out of your flow
          </p>
        </div>
      </Container>
    </footer>
  );
}
