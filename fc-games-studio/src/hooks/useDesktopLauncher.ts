import { useEffect, useRef, useState } from "react";

export interface DownloadProgress {
  phase: "downloading" | "extracting" | "done" | "error";
  percent: number | null;
  downloadedBytes?: number;
  totalBytes?: number;
  exePath?: string;
  error?: string;
}

type DownloadResult = { success: true; exePath: string } | { success: false; error: string };

declare global {
  interface Window {
    launcherAPI?: {
      isDesktop: true;
      downloadGame: (opts: { gameId: string; title: string; url: string; coverUrl?: string | null }) => Promise<DownloadResult>;
      onDownloadProgress: (cb: (payload: DownloadProgress & { gameId: string }) => void) => () => void;
      uninstallGame: (title: string) => Promise<{ success: boolean; error?: string }>;
    };
  }
}

export const isDesktopApp = typeof window !== "undefined" && !!window.launcherAPI?.isDesktop;

export function useGameInstall(gameId: string) {
  const [progress, setProgress] = useState<DownloadProgress | null>(null);
  const unsubscribeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!isDesktopApp) return;
    unsubscribeRef.current = window.launcherAPI!.onDownloadProgress((payload) => {
      if (payload.gameId !== gameId) return;
      setProgress(payload);
    });
    return () => unsubscribeRef.current?.();
  }, [gameId]);

    async function install(title: string, url: string, coverUrl?: string | null) {
    if (!isDesktopApp) return { success: false as const, error: "Not running in the desktop app" };
    setProgress({ phase: "downloading", percent: 0 });
    const result = await window.launcherAPI!.downloadGame({ gameId, title, url, coverUrl });
    if (!result.success) setProgress({ phase: "error", percent: null, error: result.error });
    return result;
  }
  
  return { progress, install, isDesktopApp };
}