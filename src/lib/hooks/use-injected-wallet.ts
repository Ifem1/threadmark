"use client";

import { useCallback, useEffect, useState } from "react";
import { STUDIONET_CHAIN } from "@/lib/genlayer/chain";
import { WALLET_MODE_KEY } from "@/lib/genlayer/client";

interface InjectedWalletState {
  address: string | null;
  chainId: string | null;
  isConnecting: boolean;
  isRestoring: boolean;
  isAvailable: boolean;
  error: string | null;
}

const STUDIONET_CHAIN_ID_HEX = `0x${STUDIONET_CHAIN.chainId.toString(16)}`;
const WALLET_CONNECTION_KEY = "threadmark.wallet.connected";

async function ensureStudioNetChain(provider: NonNullable<Window["ethereum"]>) {
  try {
    await provider.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: STUDIONET_CHAIN_ID_HEX }],
    });
  } catch (switchError) {
    const code = (switchError as { code?: number })?.code;
    if (code === 4902) {
      await provider.request({
        method: "wallet_addEthereumChain",
        params: [
          {
            chainId: STUDIONET_CHAIN_ID_HEX,
            chainName: STUDIONET_CHAIN.name,
            rpcUrls: [STUDIONET_CHAIN.rpcUrl],
            nativeCurrency: {
              name: STUDIONET_CHAIN.currency,
              symbol: STUDIONET_CHAIN.currency,
              decimals: 18,
            },
            blockExplorerUrls: [STUDIONET_CHAIN.explorerUrl],
          },
        ],
      });
    } else {
      throw switchError;
    }
  }
}

/**
 * Thin wrapper around any EIP-1193 injected wallet (Rabby, and similar).
 * Not tied to a specific wallet vendor and not required for core reading
 * flows. It is used only to identify a scout/curator for write actions.
 * On connect it also adds/switches the wallet to GenLayer StudioNet
 * (chain 61999) so writes never silently target the wrong network.
 */
export function useInjectedWallet() {
  const [state, setState] = useState<InjectedWalletState>({
    address: null,
    chainId: null,
    isConnecting: false,
    isRestoring: true,
    isAvailable: false,
    error: null,
  });

  useEffect(() => {
    const provider =
      typeof window !== "undefined" ? window.ethereum : undefined;
    if (!provider) {
      setState((s) => ({ ...s, isAvailable: false, isRestoring: false }));
      return;
    }

    let active = true;
    const restore = async () => {
      try {
        const chainId = (await provider.request({
          method: "eth_chainId",
        })) as string;
        const shouldRestore =
          window.localStorage.getItem(WALLET_CONNECTION_KEY) !== "0";
        const accounts = shouldRestore
          ? ((await provider.request({ method: "eth_accounts" })) as string[])
          : [];
        if (!active) return;
        const address = accounts[0] ?? null;
        if (address) window.localStorage.setItem(WALLET_CONNECTION_KEY, "1");
        setState({
          address,
          chainId,
          isConnecting: false,
          isRestoring: false,
          isAvailable: true,
          error: null,
        });
      } catch {
        if (!active) return;
        setState((s) => ({
          ...s,
          isAvailable: true,
          isRestoring: false,
          error: "The wallet connection state could not be restored.",
        }));
      }
    };
    void restore();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const provider =
      typeof window !== "undefined" ? window.ethereum : undefined;
    if (!provider?.on) return;
    const handleAccountsChanged = (...args: unknown[]) => {
      const accounts = args[0] as string[];
      const address = accounts?.[0] ?? null;
      window.localStorage.setItem(WALLET_CONNECTION_KEY, address ? "1" : "0");
      setState((s) => ({ ...s, address, isRestoring: false }));
    };
    const handleChainChanged = (...args: unknown[]) => {
      const chainId = args[0] as string;
      setState((s) => ({ ...s, chainId }));
    };
    provider.on("accountsChanged", handleAccountsChanged);
    provider.on("chainChanged", handleChainChanged);
    return () => {
      provider.removeListener?.("accountsChanged", handleAccountsChanged);
      provider.removeListener?.("chainChanged", handleChainChanged);
    };
  }, []);

  const connect = useCallback(async () => {
    const provider =
      typeof window !== "undefined" ? window.ethereum : undefined;
    if (!provider) {
      setState((s) => ({
        ...s,
        error: "No injected wallet detected in this browser.",
      }));
      return;
    }
    setState((s) => ({ ...s, isConnecting: true, error: null }));
    try {
      const accounts = (await provider.request({
        method: "eth_requestAccounts",
      })) as string[];
      await ensureStudioNetChain(provider);
      const chainId = (await provider.request({
        method: "eth_chainId",
      })) as string;
      const address = accounts?.[0] ?? null;
      if (address) window.localStorage.setItem(WALLET_CONNECTION_KEY, "1");
      if (address) window.localStorage.setItem(WALLET_MODE_KEY, "injected");
      setState((s) => ({
        ...s,
        address,
        chainId,
        isConnecting: false,
        isRestoring: false,
      }));
    } catch {
      setState((s) => ({
        ...s,
        isConnecting: false,
        error: "Wallet connection or network switch was declined.",
      }));
    }
  }, []);

  const disconnect = useCallback(() => {
    window.localStorage.setItem(WALLET_CONNECTION_KEY, "0");
    if (window.localStorage.getItem(WALLET_MODE_KEY) === "injected") {
      window.localStorage.removeItem(WALLET_MODE_KEY);
    }
    setState((s) => ({ ...s, address: null, error: null }));
  }, []);

  const isWrongNetwork = Boolean(
    state.address &&
      state.chainId &&
      state.chainId.toLowerCase() !== STUDIONET_CHAIN_ID_HEX.toLowerCase(),
  );

  return { ...state, isWrongNetwork, connect, disconnect };
}
