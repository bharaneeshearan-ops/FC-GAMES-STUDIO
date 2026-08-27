import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Primitives";
import { Input, Label, Textarea } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import type { WishlistItem } from "@/lib/types";
import { fetchRawgMetadata } from "@/lib/rawg";

interface Props {
  open: boolean;
  onClose: () => void;
  onSave: (data: Pick<WishlistItem, "name"> & Partial<WishlistItem>) => Promise<unknown>;
  editingItem?: WishlistItem | null;
}

export function AddWishlistModal({ open, onClose, onSave, editingItem }: Props) {
  const [name, setName] = useState("");
  const [releaseDate, setReleaseDate] = useState("");
  const [genre, setGenre] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [notify, setNotify] = useState(true);
  const [fetchingMeta, setFetchingMeta] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setName(editingItem?.name ?? "");
      setReleaseDate(editingItem?.release_date ?? "");
      setGenre(editingItem?.genre ?? "");
      setCoverUrl(editingItem?.cover_url ?? "");
      setNotes(editingItem?.notes ?? "");
      setNotify(editingItem?.notify_on_release ?? true);
    }
  }, [open, editingItem]);

  async function handleAutoFetch() {
    if (!name.trim()) return;
    setFetchingMeta(true);
    const meta = await fetchRawgMetadata(name);
    if (meta) {
      if (meta.cover_url) setCoverUrl(meta.cover_url);
      if (meta.genre) setGenre(meta.genre);
    }
    setFetchingMeta(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    await onSave({
      ...(editingItem ? { id: editingItem.id } : {}),
      name: name.trim(),
      release_date: releaseDate || null,
      genre: genre.trim() || null,
      cover_url: coverUrl.trim() || null,
      notes: notes.trim() || null,
      notify_on_release: notify,
    });
    setSaving(false);
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title={editingItem ? "Edit wishlist item" : "Add to wishlist"}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label htmlFor="wname">Game name</Label>
          <div className="flex gap-2">
            <Input id="wname" value={name} onChange={(e) => setName(e.target.value)} placeholder="Hollow Knight: Silksong" required />
            <Button type="button" variant="secondary" onClick={handleAutoFetch} disabled={fetchingMeta || !name.trim()}>
              {fetchingMeta ? "..." : "Auto-fill"}
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="wgenre">Genre</Label>
            <Input id="wgenre" value={genre} onChange={(e) => setGenre(e.target.value)} placeholder="Metroidvania" />
          </div>
          <div>
            <Label htmlFor="wrelease">Release date</Label>
            <Input id="wrelease" type="date" value={releaseDate} onChange={(e) => setReleaseDate(e.target.value)} />
          </div>
        </div>

        <div>
          <Label htmlFor="wcover">Cover art URL</Label>
          <Input id="wcover" value={coverUrl} onChange={(e) => setCoverUrl(e.target.value)} placeholder="https://..." />
        </div>

        <div>
          <Label htmlFor="wnotes">Notes</Label>
          <Textarea id="wnotes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} placeholder="Optional notes" />
        </div>

        <label className="flex items-center gap-2 text-sm text-text-secondary cursor-pointer">
          <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} className="accent-accent" />
          Notify me when this releases
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : editingItem ? "Save changes" : "Add to wishlist"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
