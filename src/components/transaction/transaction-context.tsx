"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { TransactionState } from "@/types/domain";
import { knowledgeAdapter } from "@/lib/adapters";
import { isTerminalStage } from "@/lib/genlayer/transaction-status";
import { TransactionDrawer } from "./transaction-drawer";

interface TransactionContextValue {
  transaction: TransactionState | null;
  track: (transaction: TransactionState) => void;
  close: () => void;
}

const TransactionContext = createContext<TransactionContextValue | null>(null);

export function TransactionProvider({ children }: { children: React.ReactNode }) {
  const [transaction, setTransaction] = useState<TransactionState | null>(null);
  const queryClient = useQueryClient();
  const track = useCallback((next: TransactionState) => setTransaction(next), []);
  const close = useCallback(() => setTransaction(null), []);
  const transactionHash = transaction?.transactionHash;
  const transactionStage = transaction?.stage;

  useEffect(() => {
    if (!transactionHash || !transactionStage || isTerminalStage(transactionStage)) return;
    let active = true;
    const poll = async () => {
      try {
        const next = await knowledgeAdapter.getTransactionState(transactionHash);
        if (!active || !next) return;
        setTransaction(next);
        if (next.stage === "FINALIZED") await queryClient.invalidateQueries();
      } catch (error) {
        if (!active) return;
        setTransaction((current) => current ? {
          ...current,
          updatedAt: new Date().toISOString(),
          error: error instanceof Error ? error.message : "Transaction status could not be read.",
        } : null);
      }
    };
    void poll();
    const timer = window.setInterval(poll, 4_000);
    return () => { active = false; window.clearInterval(timer); };
  }, [transactionHash, transactionStage, queryClient]);

  const value = useMemo(() => ({ transaction, track, close }), [transaction, track, close]);
  return <TransactionContext.Provider value={value}>{children}<TransactionDrawer transaction={transaction} onClose={close} /></TransactionContext.Provider>;
}

export function useTrackedTransaction() {
  const value = useContext(TransactionContext);
  if (!value) throw new Error("useTrackedTransaction must be used inside TransactionProvider");
  return value;
}
