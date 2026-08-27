import { Download } from "lucide-react";
import {
  DESKTOP_DOWNLOAD_URL_WIN,
  DESKTOP_DOWNLOAD_URL_MAC,
  DESKTOP_DOWNLOAD_URL_LINUX,
} from "@/lib/constants";

const linkClass =
  "inline-flex items-center gap-2 text-sm font-medium text-text-secondary hover:text-accent border border-border hover:border-accent/40 rounded-lg px-4 py-2 transition-colors";

export function DesktopDownloadButtons() {
  return (
    <div className="mt-6 pt-6 border-t border-border text-center">
      <p className="text-xs text-text-muted mb-2">Prefer a desktop app?</p>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <a href={DESKTOP_DOWNLOAD_URL_WIN} className={linkClass}>
          <Download size={15} />
          Windows
        </a>
        <a href={DESKTOP_DOWNLOAD_URL_MAC} className={linkClass}>
          <Download size={15} />
          macOS
        </a>
        <a href={DESKTOP_DOWNLOAD_URL_LINUX} className={linkClass}>
          <Download size={15} />
          Linux
        </a>
      </div>
    </div>
  );
}