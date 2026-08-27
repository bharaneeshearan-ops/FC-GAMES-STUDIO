import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Primitives";
import { Input, Label, Textarea } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import type { Game } from "@/lib/types";
import { fetchRawgMetadata } from "@/lib/rawg";

interface Props {
  open: boolean;
  onClose: () => void;
  onSave: (data: Pick<Game, "name" | "exe_path"> & Partial<Game>) => Promise<unknown>;
  editingGame?: Game | null;
}

export function AddGameModal({ open, onClose, onSave, editingGame }: Props) {
  const [name, setName] = useState("");
  const [exePath, setExePath] = useState("");
  const [genre, setGenre] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [releaseDate, setReleaseDate] = useState("");
  const [fetchingMeta, setFetchingMeta] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setName(editingGame?.name ?? "");
      setExePath(editingGame?.exe_path ?? "");
      setGenre(editingGame?.genre ?? "");
      setCoverUrl(editingGame?.cover_url ?? "");
      setNotes(editingGame?.notes ?? "");
      setReleaseDate(editingGame?.release_date ?? "");
    }
  }, [open, editingGame]);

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
    if (!name.trim() || !exePath.trim()) return;
    setSaving(true);
    await onSave({
      ...(editingGame ? { id: editingGame.id } : {}),
      name: name.trim(),
      exe_path: exePath.trim(),
      genre: genre.trim() || null,
      cover_url: coverUrl.trim() || null,
      notes: notes.trim() || null,
      release_date: releaseDate || null,
    });
    setSaving(false);
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title={editingGame ? "Edit game" : "Add a game"}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label htmlFor="name">Game name</Label>
          <div className="flex gap-2">
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Elden Ring" required />
            <Button type="button" variant="secondary" onClick={handleAutoFetch} disabled={fetchingMeta || !name.trim()}>
              {fetchingMeta ? "..." : "Auto-fill"}
            </Button>
          </div>
        </div>

        <div>
          <Label htmlFor="exePath">Local .exe path</Label>
          <Input
            id="exePath"
            value={exePath}
            onChange={(e) => setExePath(e.target.value)}
            placeholder="C:\Games\EldenRing\eldenring.exe"
            className="font-mono text-xs"
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="genre">Genre</Label>
            <Input id="genre" value={genre} onChange={(e) => setGenre(e.target.value)} placeholder="RPG" />
          </div>
          <div>
            <Label htmlFor="releaseDate">Release date</Label>
            <Input id="releaseDate" type="date" value={releaseDate} onChange={(e) => setReleaseDate(e.target.value)} />
          </div>
        </div>

        <div>
          <Label htmlFor="cover">Cover art URL</Label>
          <Input id="cover" value={coverUrl} onChange={(e) => setCoverUrl(e.target.value)} placeholder="https://..." />
        </div>

        <div>
          <Label htmlFor="notes">Notes</Label>
          <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} placeholder="Optional notes" />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : editingGame ? "Save changes" : "Add game"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
