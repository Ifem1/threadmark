import Link from "next/link";
import { shortenAddress } from "@/lib/formatting";

export function ContributorSeal({ address, linked = true }: { address: string; linked?: boolean }) {
  const monogram = `${address.slice(2, 4)}${address.slice(-2)}`.toUpperCase();
  const content = <><span className="grid size-8 place-items-center border font-mono text-[10px]" aria-hidden="true">{monogram}</span><span className="font-mono text-xs">{shortenAddress(address, 5)}</span></>;
  return linked ? <Link href={`/contributors/${address}`} className="inline-flex items-center gap-2 hover:text-vermilion">{content}</Link> : <span className="inline-flex items-center gap-2">{content}</span>;
}
