import type { Thread } from "@/types/domain";

export function ThreadPulse({ thread }: { thread: Thread }) {
  return <div className="flex items-center gap-3"><div className="h-1 flex-1 bg-warm-panel"><div className="h-full bg-vermilion" style={{ width: `${thread.activityPulse}%` }} /></div><span className="font-mono text-[10px]">{thread.activityPulse}</span></div>;
}
