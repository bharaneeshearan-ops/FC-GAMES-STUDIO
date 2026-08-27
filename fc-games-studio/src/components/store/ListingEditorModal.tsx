import { useCallback, useEffect, useState } from "react";
import { useDropzone } from "react-dropzone";
import * as tus from "tus-js-client";
import { Upload, X, ImageIcon, Film, FileArchive, Gift } from "lucide-react";
import { Modal } from "@/components/ui/Primitives";
import { Input, Label, Textarea } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/authStore";
import { AGE_RATING_INFO } from "@/lib/ageRating";
import { GAME_FILE_SERVER_URL } from "@/lib/gameFileServer";
import type { AgeRating, StoreListing } from "@/lib/types";

interface Props {
  open: boolean;
  onClose: () => void;
  onSave: (data: Pick<StoreListing, "title" | "price_inr"> & Partial<StoreListing>) => Promise<string | null | undefined>;
  editingListing?: StoreListing | null;
}

export function ListingEditorModal({ open, onClose, onSave, editingListing }: Props) {
  const userId = useAuthStore((s) => s.session?.user.id);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [genre, setGenre] = useState("");
  const [isFree, setIsFree] = useState(false);
  const [priceInr, setPriceInr] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [trailerUrl, setTrailerUrl] = useState("");
  const [downloadUrl, setDownloadUrl] = useState("");
  const [releaseDate, setReleaseDate] = useState("");
  const [ageRating, setAgeRating] = useState<AgeRating>("everyone");
  const [screenshots, setScreenshots] = useState<string[]>([]);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingTrailer, setUploadingTrailer] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [uploadingScreenshots, setUploadingScreenshots] = useState(false);
  const [fileUploadPercent, setFileUploadPercent] = useState(0);
  const [fileUploadLabel, setFileUploadLabel] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setTitle(editingListing?.title ?? "");
      setDescription(editingListing?.description ?? "");
      setGenre(editingListing?.genre ?? "");
      const existingPrice = editingListing?.price_inr ?? null;
      setIsFree(existingPrice === 0);
      setPriceInr(editingListing ? String(editingListing.price_inr) : "");
      setCoverUrl(editingListing?.cover_url ?? "");
      setTrailerUrl(editingListing?.trailer_url ?? "");
      setDownloadUrl(editingListing?.download_url ?? "");
      setReleaseDate(editingListing?.release_date ?? "");
      setAgeRating(editingListing?.age_rating ?? "everyone");
      setScreenshots(editingListing?.screenshots ?? []);
      setError(null);
    }
  }, [open, editingListing]);

  // ---------- generic single-file upload helper (game-media bucket) ----------
  async function uploadOne(file: File, setBusy: (b: boolean) => void, onDone: (publicUrl: string) => void) {
    if (!userId) return;
    setBusy(true);
    const path = `${userId}/${Date.now()}-${file.name}`;
    const { error: uploadError } = await supabase.storage.from("game-media").upload(path, file);
    if (!uploadError) {
      const { data } = supabase.storage.from("game-media").getPublicUrl(path);
      onDone(data.publicUrl);
    } else {
      setError(`Upload failed: ${uploadError.message}`);
    }
    setBusy(false);
  }

  // ---------- Steam-style chunked, resumable upload for the (large) game file ----------
  function formatBytes(n: number) {
    if (n >= 1024 ** 3) return `${(n / 1024 ** 3).toFixed(2)}GB`;
    if (n >= 1024 ** 2) return `${(n / 1024 ** 2).toFixed(1)}MB`;
    return `${(n / 1024).toFixed(0)}KB`;
  }

    async function uploadGameFileResumable(file: File) {
    if (!userId) return;
    setUploadingFile(true);
    setFileUploadPercent(0);
    setError(null);

    // Cloudflare quick tunnels don't send X-Forwarded-Proto, so tusd always reports its
    // upload/resume URLs as http:// even though the tunnel itself is https-only. Patch XHR
    // (tus-js-client's browser transport) to silently upgrade any request to our own file
    // server's host from http:// to https:// — this avoids the browser's mixed-content block
    // regardless of what scheme tusd's Location header claims.
    const tunnelHost = new URL(GAME_FILE_SERVER_URL).host;
    const originalXhrOpen = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function (method: string, url: string | URL, ...rest: unknown[]) {
      const fixedUrl =
        typeof url === "string" && url.startsWith(`http://${tunnelHost}`) ? url.replace("http://", "https://") : url;
      // @ts-expect-error — passing through the original variadic args untouched
      return originalXhrOpen.call(this, method, fixedUrl, ...rest);
    };
    const restoreXhr = () => {
      XMLHttpRequest.prototype.open = originalXhrOpen;
    };

    let lastLoaded = 0;
    let lastTime = Date.now();

    const upload = new tus.Upload(file, {
      endpoint: `${GAME_FILE_SERVER_URL}/files/`,
      retryDelays: [0, 3000, 5000, 10000, 20000], // auto-resumes on a dropped connection instead of restarting
      chunkSize: 6 * 1024 * 1024, // 6MB chunks, like Steam splitting a build into pieces
            metadata: {
        filename: file.name,
        filetype: file.type || "application/octet-stream",
      },
      storeFingerprintForResuming: false, // never resume an old attempt — could carry a stale http:// URL
        
            onError: (err) => {
        restoreXhr();
        setError(
          `Upload failed: ${err.message}. Make sure tusd and cloudflared are both still running on your PC.`
        );
        setUploadingFile(false);
      },
      onProgress: (bytesUploaded, bytesTotal) => {
        const percent = Math.round((bytesUploaded / bytesTotal) * 100);
        const now = Date.now();
        const elapsed = (now - lastTime) / 1000;
        const speed = elapsed > 0.4 ? (bytesUploaded - lastLoaded) / elapsed : null;
        if (speed !== null) {
          lastLoaded = bytesUploaded;
          lastTime = now;
        }
        setFileUploadPercent(percent);
        setFileUploadLabel(
          `${formatBytes(bytesUploaded)} / ${formatBytes(bytesTotal)}${speed ? ` · ${formatBytes(speed)}/s` : ""}`
        );
      },
      onSuccess: () => {
        restoreXhr();
        // tusd reports its own URL as http:// (Cloudflare quick tunnels don't forward
        // X-Forwarded-Proto) — force it to https:// since that's the only scheme the tunnel
        // actually serves on. This is the link stored as the listing's download_url.
        setDownloadUrl((upload.url ?? "").replace("http://", "https://"));
        setUploadingFile(false);
      },
    });
    // Resume a previous attempt for this exact file if the tab was closed mid-upload.
    const previousUploads = await upload.findPreviousUploads();
    if (previousUploads.length > 0) upload.resumeFromPreviousUpload(previousUploads[0]);
    upload.start();
  }

  const onDropCover = useCallback(
    (files: File[]) => files[0] && uploadOne(files[0], setUploadingCover, setCoverUrl),
    [userId]
  );
  const coverDropzone = useDropzone({ onDrop: onDropCover, accept: { "image/*": [] }, maxFiles: 1 });

  const onDropTrailer = useCallback(
    (files: File[]) => files[0] && uploadOne(files[0], setUploadingTrailer, setTrailerUrl),
    [userId]
  );
  const trailerDropzone = useDropzone({ onDrop: onDropTrailer, accept: { "video/*": [] }, maxFiles: 1 });

    const onDropGameFile = useCallback(
    (files: File[]) => files[0] && uploadGameFileResumable(files[0]),
    [userId]
  );
  const gameFileDropzone = useDropzone({ onDrop: onDropGameFile, maxFiles: 1, disabled: uploadingFile });

  const onDropScreenshots = useCallback(
    async (files: File[]) => {
      if (!userId) return;
      setUploadingScreenshots(true);
      const uploaded: string[] = [];
      for (const file of files) {
        const path = `${userId}/${Date.now()}-${file.name}`;
        const { error: uploadError } = await supabase.storage.from("game-media").upload(path, file);
        if (!uploadError) {
          const { data } = supabase.storage.from("game-media").getPublicUrl(path);
          uploaded.push(data.publicUrl);
        }
      }
      setScreenshots((prev) => [...prev, ...uploaded]);
      setUploadingScreenshots(false);
    },
    [userId]
  );
  const screenshotsDropzone = useDropzone({ onDrop: onDropScreenshots, accept: { "image/*": [] } });

  const anyUploading = uploadingCover || uploadingTrailer || uploadingFile || uploadingScreenshots;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const price = isFree ? 0 : parseFloat(priceInr);
    if (!title.trim() || isNaN(price) || price < 0) {
      setError("Enter a title and a valid price (or mark it Free).");
      return;
    }
    setSaving(true);
    const err = await onSave({
      ...(editingListing ? { id: editingListing.id } : {}),
      title: title.trim(),
      description: description.trim() || null,
      genre: genre.trim() || null,
      price_inr: price,
      cover_url: coverUrl.trim() || null,
      trailer_url: trailerUrl.trim() || null,
      download_url: downloadUrl.trim() || null,
      release_date: releaseDate || null,
      age_rating: ageRating,
      screenshots,
    });
    setSaving(false);
    if (err) setError(err);
    else onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title={editingListing ? "Edit listing" : "Publish a game"}>
      <form onSubmit={handleSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
        <div>
          <Label htmlFor="ltitle">Title</Label>
          <Input id="ltitle" value={title} onChange={(e) => setTitle(e.target.value)} required />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="lgenre">Genre</Label>
            <Input id="lgenre" value={genre} onChange={(e) => setGenre(e.target.value)} placeholder="Action" />
          </div>
          <div>
            <Label htmlFor="lprice">Price (₹ INR)</Label>
            <Input
              id="lprice"
              type="number"
              min="0"
              step="0.01"
              value={isFree ? "0" : priceInr}
              onChange={(e) => setPriceInr(e.target.value)}
              disabled={isFree}
              required={!isFree}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsFree((f) => !f)}
          className={`flex items-center gap-2 w-full rounded-lg border px-3.5 py-2.5 text-sm font-medium transition-colors ${
            isFree ? "border-accent bg-accent/10 text-accent" : "border-border text-text-secondary hover:border-[#c2c9d4]"
          }`}
        >
          <Gift size={15} />
          {isFree ? "This game is free — buyers get it instantly, no payment needed" : "Make this game free"}
        </button>

        <div>
          <Label htmlFor="lrelease">Release date</Label>
          <Input id="lrelease" type="date" value={releaseDate} onChange={(e) => setReleaseDate(e.target.value)} />
          <p className="text-xs text-text-muted mt-1">Leave blank if it's already out. A future date shows as "Coming Soon" in the Store.</p>
        </div>

        <div>
          <Label htmlFor="lage">Age rating</Label>
          <select
            id="lage"
            value={ageRating}
            onChange={(e) => setAgeRating(e.target.value as AgeRating)}
            className="w-full bg-surface border border-border rounded-lg px-3.5 py-2.5 text-sm text-text-primary focus:outline-none focus:border-accent transition-colors"
          >
            {(Object.keys(AGE_RATING_INFO) as AgeRating[]).map((r) => (
              <option key={r} value={r}>
                {AGE_RATING_INFO[r].label}
              </option>
            ))}
          </select>
          <p className="text-xs text-text-muted mt-1">
            Teen, Mature, and Adults Only listings show an age-verification gate before buyers can view the store page.
          </p>
        </div>

        <div>
          <Label htmlFor="ldesc">Description</Label>
          <Textarea id="ldesc" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
        </div>

        {/* ---------- Cover image: upload or URL ---------- */}
        <div>
          <Label>Cover image</Label>
          <div
            {...coverDropzone.getRootProps()}
            className={`border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-colors ${
              coverDropzone.isDragActive ? "border-accent bg-accent/5" : "border-border hover:border-[#c2c9d4]"
            }`}
          >
            <input {...coverDropzone.getInputProps()} />
            {coverUrl ? (
              <img src={coverUrl} alt="Cover preview" className="h-20 mx-auto rounded-md object-cover" />
            ) : (
              <>
                <ImageIcon size={18} className="mx-auto text-text-muted mb-1.5" />
                <p className="text-xs text-text-secondary">{uploadingCover ? "Uploading..." : "Drag a cover image here, or click to browse"}</p>
              </>
            )}
          </div>
          <Input
            className="mt-2"
            value={coverUrl}
            onChange={(e) => setCoverUrl(e.target.value)}
            placeholder="or paste an image URL: https://..."
          />
        </div>

        {/* ---------- Trailer: upload or URL ---------- */}
        <div>
          <Label>Trailer</Label>
          <div
            {...trailerDropzone.getRootProps()}
            className={`border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-colors ${
              trailerDropzone.isDragActive ? "border-accent bg-accent/5" : "border-border hover:border-[#c2c9d4]"
            }`}
          >
            <input {...trailerDropzone.getInputProps()} />
            <Film size={18} className="mx-auto text-text-muted mb-1.5" />
            <p className="text-xs text-text-secondary">
              {uploadingTrailer ? "Uploading..." : trailerUrl ? "Trailer set — drop a new file to replace it" : "Drag a video file here, or click to browse"}
            </p>
          </div>
          <Input
            className="mt-2"
            value={trailerUrl}
            onChange={(e) => setTrailerUrl(e.target.value)}
            placeholder="or paste a YouTube link / .mp4 URL"
          />
        </div>

        {/* ---------- Game file: upload or external link ---------- */}
        <div>
          <Label>Game file (installer / .exe / .zip)</Label>
          <div
            {...gameFileDropzone.getRootProps()}
            className={`border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-colors ${
              gameFileDropzone.isDragActive ? "border-accent bg-accent/5" : "border-border hover:border-[#c2c9d4]"
            }`}
          >
                       <input {...gameFileDropzone.getInputProps()} />
            <FileArchive size={18} className="mx-auto text-text-muted mb-1.5" />
            {uploadingFile ? (
              <div className="space-y-1.5">
                <div className="h-2 w-full rounded-full bg-surface-elevated overflow-hidden">
                  <div
                    className="h-full bg-accent transition-all duration-300"
                    style={{ width: `${fileUploadPercent}%` }}
                  />
                </div>
                <p className="text-xs text-text-secondary">
                  Uploading… {fileUploadPercent}% {fileUploadLabel && `· ${fileUploadLabel}`}
                </p>
              </div>
            ) : (
              <p className="text-xs text-text-secondary">
                {downloadUrl ? "File set — drop a new one to replace it" : "Drag your game file here, or click to browse"}
              </p>
            )}
          </div>
          <Input
            className="mt-2"
            value={downloadUrl}
            onChange={(e) => setDownloadUrl(e.target.value)}
            placeholder="or paste an external download link (Google Drive, itch.io, etc.)"
          />
          <p className="text-xs text-text-muted mt-1">
            Large files upload in chunks and resume automatically if your connection drops — no need to restart from
            0%. An external host (Google Drive, itch.io, Mega) is still fine too if you prefer that.
          </p>
        </div>

        <div>
          <Label>Screenshots</Label>
          <div
            {...screenshotsDropzone.getRootProps()}
            className={`border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-colors ${
              screenshotsDropzone.isDragActive ? "border-accent bg-accent/5" : "border-border hover:border-[#c2c9d4]"
            }`}
          >
            <input {...screenshotsDropzone.getInputProps()} />
            <Upload size={18} className="mx-auto text-text-muted mb-1.5" />
            <p className="text-xs text-text-secondary">
              {uploadingScreenshots ? "Uploading..." : "Drag images here, or click to browse"}
            </p>
          </div>

          {screenshots.length > 0 && (
            <div className="grid grid-cols-4 gap-2 mt-3">
              {screenshots.map((url, i) => (
                <div key={url} className="relative group aspect-video rounded-md overflow-hidden bg-surface-elevated">
                  <img src={url} alt={`Screenshot ${i + 1}`} className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setScreenshots((prev) => prev.filter((_, idx) => idx !== i))}
                    className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X size={11} />
                  </button>
                </div>
              ))}
            </div>
          )}
          {screenshots.length === 0 && (
            <div className="flex items-center gap-1.5 text-xs text-text-muted mt-2">
              <ImageIcon size={12} /> No screenshots yet
            </div>
          )}
        </div>

        {error && <p className="text-sm text-status-dnd">{error}</p>}

        <div className="flex justify-end gap-2 pt-2 sticky bottom-0 bg-surface">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving || anyUploading}>
            {saving ? "Saving..." : editingListing ? "Save changes" : "Create listing"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}