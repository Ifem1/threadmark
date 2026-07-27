import { studionet } from "genlayer-js/chains";

const rpcUrl = studionet.rpcUrls.default.http[0];
const explorerUrl = studionet.blockExplorers?.default.url;

if (!rpcUrl || !explorerUrl) {
  throw new Error(
    "The installed GenLayerJS StudioNet definition is incomplete.",
  );
}

export const STUDIONET_CHAIN = {
  name: studionet.name,
  rpcUrl,
  chainId: studionet.id,
  currency: studionet.nativeCurrency.symbol,
  explorerUrl,
  isDevelopmentNetwork: true,
} as const;

export type DataMode = "studionet";

export function getDataMode(): DataMode {
  return "studionet";
}

export function getContractAddress(): string | undefined {
  return process.env.NEXT_PUBLIC_CONTRACT_ADDRESS;
}

export function explorerTxUrl(hash: string): string {
  return `${STUDIONET_CHAIN.explorerUrl}/tx/${hash}`;
}

export function explorerAddressUrl(address: string): string {
  return `${STUDIONET_CHAIN.explorerUrl}/address/${address}`;
}
