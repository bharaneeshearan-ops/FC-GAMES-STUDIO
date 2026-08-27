import { useEffect, useState } from "react";
import { Play, Square, Pencil, Trash2, Gamepad, Clock, Rocket } from "lucide-react";
import type { Game } from "@/lib/types";
import type { PlaytimeInfo } from "@/hooks/useGames";
import { Modal } from "@/components/ui/Primitives";
import { Button } from "@/components/ui/Button";
import { formatPlaytime, formatCountdown } from "@/lib/format";
import { cn } from "@/lib/cn";
import { isDesktopApp } from "@/hooks/useDesktopLauncher";

interface Props {
  game: Game;
  view: "grid" | "list";
  playtime?: PlaytimeInfo;
  isActive?: boolean;
  isUpcoming?: boolean;
  onLaunch: (g: Game) => void;
  onStop: (g: Game) => void;
  onEdit: (g: Game) => void;
  onRemove: (id: string) => void;
  onUninstall?: (g: Game) => void;
  onRelease?: (g: Game) => void;
}

function useLiveElapsed(startedAt: string | null | undefined) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!startedAt) return;
    const tick = () => setElapsed(Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [startedAt]);
  return elapsed;
}

export function GameCard({ game, view, playtime, isActive, isUpcoming, onLaunch, onStop, onEdit, onRemove, onUninstall, onRelease }: Props) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const isStoreInstall = isDesktopApp && game.notes === "Purchased from the Store" && !!onUninstall;
  const handleConfirm = () => (isStoreInstall ? onUninstall!(game) : onRemove(game.id));
  const liveElapsed = useLiveElapsed(isActive ? playtime?.activeSessionStartedAt : null);
  const totalSeconds = (playtime?.totalSeconds ?? 0) + (isActive ? liveElapsed : 0);

  const playtimeLabel = totalSeconds > 0 ? formatPlaytime(totalSeconds) : "Not played yet";
  const countdownLabel = isUpcoming && game.release_date ? formatCountdown(game.release_date) : null;

  const LaunchButton = () =>
    isUpcoming ? (
      <>
        <Button size="sm" disabled className="flex-1">
          {countdownLabel}
        </Button>
        {onRelease && (
          <Button size="sm" variant="secondary" onClick={() => onRelease(game)} title="Release this game now">
            <Rocket size={13} />
          </Button>
        )}
      </>
    ) : isActive ? (
      <Button size="sm" variant="danger" onClick={() => onStop(game)} className="flex-1">
        <Square size={12} /> Stop
      </Button>
    ) : (
      <Button size="sm" onClick={() => onLaunch(game)} className="flex-1">
        <Play size={13} /> Launch
      </Button>
    );

  if (view === "list") {
    return (
      <div className="flex items-center gap-4 p-3 rounded-lg bg-surface border border-border hover:border-[#3a3a3a] transition-colors group">
        <div className="w-12 h-16 rounded-md bg-surface-elevated overflow-hidden shrink-0 flex items-center justify-center text-text-muted">
          {game.cover_url ? (
            <img src={game.cover_url} alt={game.name} className="w-full h-full object-cover" />
          ) : (
            <Gamepad size={18} />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <div className="font-semibold text-sm truncate">{game.name}</div>
            {isActive && (
              <span className="text-[10px] font-bold text-status-online bg-status-online/10 px-1.5 py-0.5 rounded-full shrink-0">
                PLAYING
              </span>
            )}
          </div>
          <div className="text-xs text-text-muted truncate font-mono">{game.exe_path}</div>
          <div className="flex items-center gap-1 text-xs text-text-secondary mt-0.5">
            <Clock size={11} />
            {isUpcoming ? countdownLabel : playtimeLabel}
          </div>
        </div>
        {game.genre && (
          <span className="text-xs text-text-secondary bg-surface-elevated px-2 py-1 rounded-full shrink-0">
            {game.genre}
          </span>
        )}
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <LaunchButton />
          <button onClick={() => onEdit(game)} className="p-2 text-text-secondary hover:text-text-primary">
            <Pencil size={14} />
          </button>
          <button onClick={() => setConfirmOpen(true)} className="p-2 text-text-secondary hover:text-status-dnd">
            <Trash2 size={14} />
          </button>
        </div>
        <ConfirmRemove open={confirmOpen} onClose={() => setConfirmOpen(false)} onConfirm={handleConfirm} name={game.name} isUninstall={isStoreInstall} />
      </div>
    );
  }

  return (
    <div className={cn("group relative rounded-card overflow-hidden bg-surface border transition-colors", isActive ? "border-status-online/60" : "border-border hover:border-[#3a3a3a]")}>
      <div className="aspect-[3/4] w-full bg-surface-elevated relative overflow-hidden">
        {game.cover_url ? (
          <img
            src={game.cover_url}
            alt={game.name}
            className={cn(
              "w-full h-full object-cover group-hover:scale-105 group-hover:brightness-110 transition-transform duration-300",
              isUpcoming && "opacity-60 saturate-50"
            )}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-text-muted">
            <Gamepad size={32} />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-transparent" />

        {isActive && (
          <span className="absolute top-2 left-2 text-[10px] font-bold text-white bg-status-online px-2 py-0.5 rounded-full">
            PLAYING · {formatPlaytime(liveElapsed).replace(" played", "")}
          </span>
        )}
        {isUpcoming && (
          <span className="absolute top-2 left-2 text-[10px] font-bold text-white bg-accent-gold px-2 py-0.5 rounded-full">
            COMING SOON
          </span>
        )}

        <div className="absolute inset-x-0 bottom-0 p-3">
          <div className="font-bold text-sm truncate mb-0.5">{game.name}</div>
          <div className="text-[11px] text-text-secondary mb-2 truncate">
            {isUpcoming ? countdownLabel : playtimeLabel}
          </div>
          <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
            <LaunchButton />
            <button
              onClick={() => onEdit(game)}
              className="p-2 rounded-md bg-black/40 hover:bg-black/60 text-white"
              aria-label="Edit"
            >
              <Pencil size={13} />
            </button>
            <button
              onClick={() => setConfirmOpen(true)}
              className="p-2 rounded-md bg-black/40 hover:bg-status-dnd/60 text-white"
              aria-label="Remove"
            >
              <Trash2 size={13} />
            </button>
          </div>
        </div>
      </div>
      <ConfirmRemove open={confirmOpen} onClose={() => setConfirmOpen(false)} onConfirm={handleConfirm} name={game.name} isUninstall={isStoreInstall} />
    </div>
  );
}

function ConfirmRemove({
  open,
  onClose,
  onConfirm,
  name,
  isUninstall,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  name: string;
  isUninstall?: boolean;
}) {
  return (
    <Modal open={open} onClose={onClose} title={isUninstall ? "Uninstall game" : "Remove game"}>
      <p className="text-sm text-text-secondary mb-5">
        {isUninstall ? (
          <>
            Uninstall <span className="text-text-primary font-medium">{name}</span>? This deletes the downloaded
            files from your computer. You can reinstall it any time from the Store.
          </>
        ) : (
          <>
            Remove <span className="text-text-primary font-medium">{name}</span> from your library? This won't
            delete the game from your computer.
          </>
        )}
      </p>
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant="danger"
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          {isUninstall ? "Uninstall" : "Remove"}
        </Button>
      </div>
    </Modal>
  );
}