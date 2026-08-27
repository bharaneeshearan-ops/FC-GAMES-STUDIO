import { ReactNode, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";
import type { PresenceStatus } from "@/lib/types";

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("bg-surface border border-border rounded-card", className)}>{children}</div>;
}

const statusColor: Record<PresenceStatus, string> = {
  online: "bg-status-online",
  in_game: "bg-status-ingame",
  away: "bg-status-away",
  dnd: "bg-status-dnd",
  offline: "bg-status-offline",
  invisible: "bg-status-offline",
};

export function StatusDot({ status, className }: { status: PresenceStatus; className?: string }) {
  return (
    <span
      className={cn("block w-2 h-2 rounded-full ring-2 ring-bg-primary", statusColor[status], className)}
      aria-label={status}
    />
  );
}

export function Avatar({
  url,
  name,
  size = 40,
  status,
}: {
  url?: string | null;
  name: string;
  size?: number;
  status?: PresenceStatus;
}) {
  return (
    <div className="relative inline-block shrink-0" style={{ width: size, height: size }}>
      {url ? (
        <img src={url} alt={name} className="rounded-full object-cover w-full h-full" />
      ) : (
        <div
          className="rounded-full bg-surface-elevated border border-border flex items-center justify-center text-text-secondary font-semibold w-full h-full"
          style={{ fontSize: size * 0.4 }}
        >
          {name.slice(0, 1).toUpperCase()}
        </div>
      )}
      {status && (
        <StatusDot status={status} className="absolute bottom-0 right-0" />
      )}
    </div>
  );
}

export function Badge({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center text-[11px] font-semibold px-1.5 py-0.5 rounded-full bg-accent text-white min-w-[18px]",
        className
      )}
    >
      {children}
    </span>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    if (open) window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
        >
          <motion.div
            className="glass-panel rounded-card w-full max-w-md p-6"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.25 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">{title}</h2>
              <button
                onClick={onClose}
                className="text-text-secondary hover:text-text-primary transition-colors"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-16 px-6">
      <div className="w-14 h-14 rounded-full bg-surface flex items-center justify-center text-text-muted mb-4">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-text-primary mb-1">{title}</h3>
      <p className="text-sm text-text-secondary max-w-xs mb-5">{description}</p>
      {action}
    </div>
  );
}
