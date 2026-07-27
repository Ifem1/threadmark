"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createAccount, generatePrivateKey } from "genlayer-js";
import {
  finalizedReadClient,
  GENERATED_WALLET_KEY,
  WALLET_MODE_KEY,
} from "@/lib/genlayer/client";
import type { Address } from "@/types/domain";

const WARNING_ACK_KEY = "threadmark.wallet.generated.warningAck";

interface GeneratedWalletState {
  address: Address | null;
  privateKey: string | null;
  balance: string | null;
  isAvailable: boolean;
  isSelected: boolean;
  needsWarning: boolean;
  error: string | null;
}

function privateKeyAddress(privateKey: string): Address | null {
  if (!/^0x[0-9a-fA-F]{64}$/.test(privateKey)) return null;
  return createAccount(privateKey as `0x${string}`).address as Address;
}

function readState(): GeneratedWalletState {
  if (typeof window === "undefined") {
    return {
      address: null,
      privateKey: null,
      balance: null,
      isAvailable: false,
      isSelected: false,
      needsWarning: false,
      error: null,
    };
  }
  const privateKey = window.localStorage.getItem(GENERATED_WALLET_KEY);
  const address = privateKey ? privateKeyAddress(privateKey) : null;
  return {
    address,
    privateKey,
    balance: null,
    isAvailable: Boolean(address),
    isSelected: window.localStorage.getItem(WALLET_MODE_KEY) === "generated",
    needsWarning: window.localStorage.getItem(WARNING_ACK_KEY) !== "1",
    error: address || !privateKey ? null : "The saved generated wallet key is invalid.",
  };
}

export function useGeneratedWallet() {
  const [state, setState] = useState<GeneratedWalletState>(() => ({
    address: null,
    privateKey: null,
    balance: null,
    isAvailable: false,
    isSelected: false,
    needsWarning: false,
    error: null,
  }));

  const refresh = useCallback(() => setState(readState()), []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    let active = true;
    const loadBalance = async () => {
      if (!state.address) return;
      try {
        const balance = await finalizedReadClient.getBalance({
          address: state.address,
        });
        if (active) setState((current) => ({ ...current, balance: String(balance) }));
      } catch {
        if (active) setState((current) => ({ ...current, balance: "Unavailable" }));
      }
    };
    void loadBalance();
    return () => {
      active = false;
    };
  }, [state.address]);

  const acknowledgeWarning = useCallback(() => {
    window.localStorage.setItem(WARNING_ACK_KEY, "1");
    refresh();
  }, [refresh]);

  const create = useCallback(() => {
    if (window.localStorage.getItem(WARNING_ACK_KEY) !== "1") {
      setState((current) => ({ ...current, needsWarning: true }));
      return;
    }
    if (window.localStorage.getItem(GENERATED_WALLET_KEY)) {
      window.localStorage.setItem(WALLET_MODE_KEY, "generated");
      refresh();
      return;
    }
    window.localStorage.setItem(GENERATED_WALLET_KEY, generatePrivateKey());
    window.localStorage.setItem(WALLET_MODE_KEY, "generated");
    refresh();
  }, [refresh]);

  const confirmCreate = useCallback(() => {
    acknowledgeWarning();
    if (!window.localStorage.getItem(GENERATED_WALLET_KEY)) {
      window.localStorage.setItem(GENERATED_WALLET_KEY, generatePrivateKey());
    }
    window.localStorage.setItem(WALLET_MODE_KEY, "generated");
    refresh();
  }, [acknowledgeWarning, refresh]);

  const importPrivateKey = useCallback(
    (privateKey: string, overwrite = false) => {
      const trimmed = privateKey.trim();
      if (!privateKeyAddress(trimmed)) {
        setState((current) => ({ ...current, error: "Paste a valid 0x-prefixed private key." }));
        return false;
      }
      if (window.localStorage.getItem(GENERATED_WALLET_KEY) && !overwrite) {
        setState((current) => ({
          ...current,
          error: "A generated wallet already exists. Confirm overwrite before importing.",
        }));
        return false;
      }
      window.localStorage.setItem(WARNING_ACK_KEY, "1");
      window.localStorage.setItem(GENERATED_WALLET_KEY, trimmed);
      window.localStorage.setItem(WALLET_MODE_KEY, "generated");
      refresh();
      return true;
    },
    [refresh],
  );

  const select = useCallback(() => {
    if (window.localStorage.getItem(GENERATED_WALLET_KEY)) {
      window.localStorage.setItem(WALLET_MODE_KEY, "generated");
      refresh();
    }
  }, [refresh]);

  const disconnect = useCallback(() => {
    if (window.localStorage.getItem(WALLET_MODE_KEY) === "generated") {
      window.localStorage.removeItem(WALLET_MODE_KEY);
    }
    refresh();
  }, [refresh]);

  const clear = useCallback(() => {
    window.localStorage.removeItem(GENERATED_WALLET_KEY);
    if (window.localStorage.getItem(WALLET_MODE_KEY) === "generated") {
      window.localStorage.removeItem(WALLET_MODE_KEY);
    }
    refresh();
  }, [refresh]);

  const copyPrivateKey = useCallback(async () => {
    if (!state.privateKey) return false;
    await navigator.clipboard.writeText(state.privateKey);
    return true;
  }, [state.privateKey]);

  const downloadPrivateKey = useCallback(() => {
    if (!state.privateKey || !state.address) return;
    const blob = new Blob([`${state.privateKey}\n`], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `threadmark-generated-wallet-${state.address}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  }, [state.address, state.privateKey]);

  return useMemo(
    () => ({
      ...state,
      create,
      confirmCreate,
      importPrivateKey,
      select,
      disconnect,
      clear,
      copyPrivateKey,
      downloadPrivateKey,
    }),
    [
      clear,
      copyPrivateKey,
      create,
      confirmCreate,
      disconnect,
      downloadPrivateKey,
      importPrivateKey,
      select,
      state,
    ],
  );
}
