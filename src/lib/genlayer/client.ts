import { createClient } from "genlayer-js";
import { studionet } from "genlayer-js/chains";
import { TransactionHashVariant } from "genlayer-js/types";
import type { Address } from "@/types/domain";

export interface Eip1193Provider {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  on?: (event: string, handler: (...args: unknown[]) => void) => void;
  removeListener?: (event: string, handler: (...args: unknown[]) => void) => void;
}

declare global {
  interface Window {
    ethereum?: Eip1193Provider;
  }
}

export const finalizedReadClient = createClient({ chain: studionet });
export const FINALIZED_STATE = TransactionHashVariant.LATEST_FINAL;

export async function createInjectedWriteClient() {
  if (typeof window === "undefined" || !window.ethereum) {
    throw new Error("No injected EIP-1193 wallet was detected in this browser.");
  }
  const accounts = (await window.ethereum.request({ method: "eth_requestAccounts" })) as string[];
  const account = accounts[0];
  if (!account || !/^0x[0-9a-fA-F]{40}$/.test(account)) {
    throw new Error("Connect a valid wallet account before submitting a transaction.");
  }
  return createClient({
    chain: studionet,
    account: account as Address,
    provider: window.ethereum,
  });
}
