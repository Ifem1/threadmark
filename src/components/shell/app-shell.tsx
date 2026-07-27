"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Menu, Moon, Search, Sun, WalletCards, X } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { EnvironmentBadge } from "@/components/signature/environment-badge";
import { useInjectedWallet } from "@/lib/hooks/use-injected-wallet";
import { useTheme } from "@/lib/hooks/use-theme";
import { knowledgeAdapter } from "@/lib/adapters";
import { formatCredits, shortenAddress } from "@/lib/formatting";
import { getContractAddress } from "@/lib/genlayer/chain";

const nav = [
  ["Explore", "/"],
  ["Threads", "/threads"],
  ["Submit finding", "/submit"],
  ["Activity", "/activity"],
  ["Leaderboard", "/leaderboard"],
  ["About", "/about"],
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState("");
  const wallet = useInjectedWallet();
  const { theme, toggle: toggleTheme, ready: themeReady } = useTheme();
  const contributor = useQuery({
    queryKey: ["contributor", wallet.address],
    queryFn: () => knowledgeAdapter.getContributor(wallet.address!),
    enabled: Boolean(wallet.address && getContractAddress()),
    retry: false,
  });

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    if (search.trim())
      router.push(`/threads?search=${encodeURIComponent(search.trim())}`);
  };

  const ThemeToggleButton = ({ className = "" }: { className?: string }) => (
    <button
      type="button"
      className={`icon-button ${className}`}
      onClick={toggleTheme}
      aria-label={
        theme === "dark" ? "Switch to light theme" : "Switch to dark theme"
      }
      title={
        theme === "dark" ? "Switch to light theme" : "Switch to dark theme"
      }
      disabled={!themeReady}
    >
      {theme === "dark" ? (
        <Sun className="size-3.5" />
      ) : (
        <Moon className="size-3.5" />
      )}
    </button>
  );

  const WalletControl = ({ compact = false }: { compact?: boolean }) => {
    if (!wallet.address) {
      return (
        <button
          className="button-secondary"
          onClick={wallet.connect}
          disabled={wallet.isConnecting || wallet.isRestoring}
        >
          <WalletCards className="size-3.5" />
          {wallet.isRestoring
            ? "Checking wallet"
            : wallet.isConnecting
              ? "Connecting"
              : "Connect wallet"}
        </button>
      );
    }
    return (
      <div
        className={`flex items-center gap-3 ${compact ? "" : "border-l pl-3"}`}
      >
        <div className="flex flex-col leading-tight">
          <span className="font-mono text-[11px]">
            {shortenAddress(wallet.address)}
          </span>
          {wallet.isWrongNetwork ? (
            <button
              className="text-left font-mono text-[10px] text-rejected underline"
              onClick={wallet.connect}
            >
              Wrong network, switch to StudioNet
            </button>
          ) : contributor.data ? (
            <span className="font-mono text-[10px] text-verified">
              {formatCredits(contributor.data.credits)}
            </span>
          ) : null}
        </div>
        <button
          className="icon-button"
          onClick={wallet.disconnect}
          aria-label="Disconnect wallet"
          title="Disconnect wallet"
        >
          <LogOut className="size-3.5" />
        </button>
      </div>
    );
  };

  return (
    <div className="min-h-screen">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <header className="sticky top-0 z-40 border-b bg-archive-paper/95 backdrop-blur-sm">
        <div className="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-10">
          <div className="flex min-h-16 items-center justify-between gap-4">
            <Link href="/" className="shrink-0" aria-label="Threadmark home">
              <span className="font-serif text-2xl leading-none tracking-[-0.04em]">
                Threadmark
              </span>
              <span className="hidden border-l pl-3 text-[10px] uppercase tracking-[0.16em] text-muted-carbon sm:ml-3 sm:inline">
                the living index
                <br />
                of what changed
              </span>
            </Link>
            <nav
              className="hidden items-center gap-5 lg:flex"
              aria-label="Primary navigation"
            >
              {nav.map(([label, href]) => (
                <Link
                  key={href}
                  href={href}
                  className={`nav-link ${pathname === href || (href !== "/" && pathname.startsWith(href)) ? "text-vermilion" : ""}`}
                >
                  {label}
                </Link>
              ))}
            </nav>
            <div className="flex items-center gap-2">
              <form
                className="hidden border xl:flex"
                onSubmit={submitSearch}
                role="search"
              >
                <label className="sr-only" htmlFor="global-search">
                  Search threads
                </label>
                <input
                  id="global-search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search the index"
                  className="w-36 bg-transparent px-3 py-2 text-xs outline-none placeholder:text-muted-carbon"
                />
                <button className="px-2" aria-label="Search">
                  <Search className="size-3.5" />
                </button>
              </form>
              <EnvironmentBadge className="hidden md:flex" />
              <ThemeToggleButton className="hidden sm:inline-flex" />
              <div className="hidden sm:flex">
                <WalletControl />
              </div>
              <button
                className="icon-button lg:hidden"
                onClick={() => setMobileOpen((open) => !open)}
                aria-expanded={mobileOpen}
                aria-label="Toggle navigation"
              >
                {mobileOpen ? (
                  <X className="size-4" />
                ) : (
                  <Menu className="size-4" />
                )}
              </button>
            </div>
          </div>
          {wallet.error ? (
            <p className="border-t py-2 text-xs text-rejected">
              {wallet.error}
            </p>
          ) : null}
          {mobileOpen ? (
            <div className="border-t py-4 lg:hidden">
              <div className="mb-4 flex items-center gap-3">
                <EnvironmentBadge className="w-fit" />
                <ThemeToggleButton />
              </div>
              <nav className="grid" aria-label="Mobile navigation">
                {nav.map(([label, href]) => (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setMobileOpen(false)}
                    className="border-b py-3 text-sm uppercase tracking-wide"
                  >
                    {label}
                  </Link>
                ))}
              </nav>
              <div className="mt-4">
                <WalletControl compact />
              </div>
            </div>
          ) : null}
        </div>
      </header>
      <main
        id="main-content"
        className="mx-auto min-h-[70vh] max-w-[1600px] px-4 sm:px-6 lg:px-10"
      >
        {children}
      </main>
      <footer className="mt-20 border-t">
        <div className="mx-auto grid max-w-[1600px] gap-8 px-4 py-10 sm:px-6 md:grid-cols-3 lg:px-10">
          <div>
            <p className="font-serif text-2xl">Threadmark</p>
            <p className="mt-2 text-sm text-muted-carbon">
              Provenance-backed knowledge, adjudicated through GenLayer.
            </p>
          </div>
          <p className="text-xs leading-5 text-muted-carbon">
            StudioNet is a development environment. Knowledge credits are not
            money. Accepted marks record validator-adjudicated judgments, not
            absolute truth.
          </p>
          <div className="md:text-right">
            <EnvironmentBadge className="inline-flex" />
            <p className="mt-3 font-mono text-[10px] text-muted-carbon">
              No conventional backend, finalized reads only
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
