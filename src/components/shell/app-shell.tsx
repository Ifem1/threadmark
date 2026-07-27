"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Copy,
  Download,
  KeyRound,
  LogOut,
  Menu,
  Moon,
  Search,
  Sun,
  WalletCards,
  X,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { EnvironmentBadge } from "@/components/signature/environment-badge";
import { useInjectedWallet } from "@/lib/hooks/use-injected-wallet";
import { useGeneratedWallet } from "@/lib/hooks/use-generated-wallet";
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
  const [walletPanelOpen, setWalletPanelOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [privateKeyInput, setPrivateKeyInput] = useState("");
  const injectedWallet = useInjectedWallet();
  const generatedWallet = useGeneratedWallet();
  const selectedAddress =
    generatedWallet.isSelected && generatedWallet.address
      ? generatedWallet.address
      : injectedWallet.address;
  const walletError = injectedWallet.error ?? generatedWallet.error;
  const { theme, toggle: toggleTheme, ready: themeReady } = useTheme();
  const contributor = useQuery({
    queryKey: ["contributor", selectedAddress],
    queryFn: () => knowledgeAdapter.getContributor(selectedAddress!),
    enabled: Boolean(selectedAddress && getContractAddress()),
    retry: false,
  });

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    if (search.trim())
      router.push(`/threads?search=${encodeURIComponent(search.trim())}`);
  };

  const importGenerated = () => {
    const overwrite = Boolean(generatedWallet.privateKey);
    if (
      overwrite &&
      !window.confirm("Replace the generated wallet saved in this browser?")
    ) {
      return;
    }
    if (generatedWallet.importPrivateKey(privateKeyInput, overwrite)) {
      setPrivateKeyInput("");
      setImportOpen(false);
    }
  };

  const connectWallet = async () => {
    setImportOpen(false);
    if (injectedWallet.isAvailable) {
      await injectedWallet.connect();
      return;
    }
    if (injectedWallet.isRestoring) return;
    setWalletPanelOpen(true);
    generatedWallet.create();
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
    if (!selectedAddress) {
      return (
        <button
          className="button-secondary whitespace-nowrap"
          onClick={connectWallet}
          disabled={injectedWallet.isConnecting || injectedWallet.isRestoring}
        >
          <WalletCards className="size-3.5" />
          {injectedWallet.isRestoring
            ? "Checking wallet"
            : injectedWallet.isConnecting
              ? "Connecting"
              : "Connect wallet"}
        </button>
      );
    }
    const usingGenerated = generatedWallet.isSelected && generatedWallet.address;
    return (
      <div className={`flex items-center gap-2 ${compact ? "" : "border-l pl-3"}`}>
        <div className="flex flex-col leading-tight">
          <span className="font-mono text-[11px]">
            {shortenAddress(selectedAddress)}
          </span>
          {injectedWallet.isWrongNetwork && !usingGenerated ? (
            <button
              className="text-left font-mono text-[10px] text-rejected underline"
              onClick={injectedWallet.connect}
            >
              Wrong network, switch to StudioNet
            </button>
          ) : contributor.data ? (
            <span className="font-mono text-[10px] text-verified">
              {formatCredits(contributor.data.credits)}
            </span>
          ) : usingGenerated ? (
            <span className="font-mono text-[10px] text-muted-carbon">
              Balance {generatedWallet.balance ?? "checking"}
            </span>
          ) : null}
        </div>
        {usingGenerated ? (
          <>
            {injectedWallet.isAvailable ? (
              <button
                className="icon-button"
                onClick={injectedWallet.connect}
                aria-label="Use injected wallet"
                title="Use injected wallet"
              >
                <WalletCards className="size-3.5" />
              </button>
            ) : null}
            <button
              className="icon-button"
              onClick={() => void generatedWallet.copyPrivateKey()}
              aria-label="Copy generated wallet private key"
              title="Copy generated wallet private key"
            >
              <Copy className="size-3.5" />
            </button>
            <button
              className="icon-button"
              onClick={generatedWallet.downloadPrivateKey}
              aria-label="Download generated wallet private key"
              title="Download generated wallet private key"
            >
              <Download className="size-3.5" />
            </button>
          </>
        ) : generatedWallet.address ? (
          <button
            className="icon-button"
            onClick={generatedWallet.select}
            aria-label="Use generated wallet"
            title="Use generated wallet"
          >
            <KeyRound className="size-3.5" />
          </button>
        ) : null}
        {usingGenerated ? (
          <button
            className="icon-button"
            onClick={() => setWalletPanelOpen((open) => !open)}
            aria-label="Generated wallet options"
            title="Generated wallet options"
          >
            <KeyRound className="size-3.5" />
          </button>
        ) : null}
        <button
          className="icon-button"
          onClick={usingGenerated ? generatedWallet.disconnect : injectedWallet.disconnect}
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
            </Link>
            <nav
              className="hidden items-center gap-6 lg:flex xl:gap-7"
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
            <div className="flex min-w-0 items-center gap-2.5">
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
          {walletPanelOpen ? (
            <div className="border-t py-3 text-xs leading-5">
              {walletError ? <p className="text-rejected">{walletError}</p> : null}
              {!injectedWallet.isAvailable &&
              generatedWallet.needsWarning &&
              !generatedWallet.privateKey ? (
                <div>
                  <p>
                    No injected wallet was detected. Threadmark can create a browser wallet, but its key lives only in this browser.
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button className="button-primary" onClick={generatedWallet.confirmCreate}>
                      Continue with browser wallet
                    </button>
                    <button
                      className="button-secondary"
                      onClick={() => setImportOpen((open) => !open)}
                    >
                      Import key
                    </button>
                  </div>
                </div>
              ) : generatedWallet.isSelected && generatedWallet.address ? (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    className="button-secondary"
                    onClick={() => void generatedWallet.copyPrivateKey()}
                  >
                    <Copy className="size-3.5" />
                    Copy key
                  </button>
                  <button
                    className="button-secondary"
                    onClick={generatedWallet.downloadPrivateKey}
                  >
                    <Download className="size-3.5" />
                    Download key
                  </button>
                  {injectedWallet.isAvailable ? (
                    <button className="button-secondary" onClick={injectedWallet.connect}>
                      <WalletCards className="size-3.5" />
                      Use injected wallet
                    </button>
                  ) : null}
                </div>
              ) : null}
              {importOpen ? (
                <div className="mt-3 flex gap-2">
                  <input
                    className="field"
                    value={privateKeyInput}
                    onChange={(event) => setPrivateKeyInput(event.target.value)}
                    placeholder="0x private key"
                  />
                  <button className="button-secondary" onClick={importGenerated}>
                    Import
                  </button>
                </div>
              ) : null}
            </div>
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
