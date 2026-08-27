import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { format } from "date-fns";
import { Camera } from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { useGames } from "@/hooks/useGames";
import { supabase } from "@/lib/supabase";
import { Card, Avatar } from "@/components/ui/Primitives";
import { Input, Label } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

export default function Profile() {
  const { profile, refreshProfile } = useAuthStore();
  const { games } = useGames();
  const [statusMessage, setStatusMessage] = useState(profile?.status_message ?? "");
  const [uploading, setUploading] = useState(false);

  const onDrop = useCallback(
    async (files: File[]) => {
      const file = files[0];
      if (!file || !profile) return;
      setUploading(true);
      const path = `${profile.id}/${Date.now()}-${file.name}`;
      const { error } = await supabase.storage.from("avatars").upload(path, file, { upsert: true });
      if (!error) {
        const { data } = supabase.storage.from("avatars").getPublicUrl(path);
        await supabase.from("profiles").update({ avatar_url: data.publicUrl }).eq("id", profile.id);
        await refreshProfile();
      }
      setUploading(false);
    },
    [profile, refreshProfile]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "image/*": [] },
    maxFiles: 1,
  });

  async function saveStatusMessage() {
    if (!profile) return;
    await supabase.from("profiles").update({ status_message: statusMessage }).eq("id", profile.id);
    await refreshProfile();
  }

  if (!profile) return null;

  return (
    <div className="max-w-3xl mx-auto px-8 py-8">
      <h1 className="text-2xl font-bold tracking-tight mb-6">My Profile</h1>

      <Card className="p-6 mb-6">
        <div className="flex items-start gap-6">
          <div {...getRootProps()} className="relative group cursor-pointer">
            <input {...getInputProps()} />
            <Avatar url={profile.avatar_url} name={profile.username} size={88} />
            <div
              className={`absolute inset-0 rounded-full bg-black/50 flex items-center justify-center transition-opacity ${
                isDragActive ? "opacity-100" : "opacity-0 group-hover:opacity-100"
              }`}
            >
              <Camera size={20} className="text-white" />
            </div>
          </div>

          <div className="flex-1">
            <h2 className="text-lg font-bold">{profile.username}</h2>
            <p className="text-xs text-text-muted mb-3">
              Joined {format(new Date(profile.created_at), "MMMM yyyy")}
            </p>

            <Label htmlFor="statusMessage">Status message</Label>
            <div className="flex gap-2">
              <Input
                id="statusMessage"
                value={statusMessage}
                onChange={(e) => setStatusMessage(e.target.value)}
                placeholder="What's on your mind?"
                maxLength={80}
              />
              <Button size="sm" variant="secondary" onClick={saveStatusMessage}>
                Save
              </Button>
            </div>
            {uploading && <p className="text-xs text-text-muted mt-2">Uploading avatar...</p>}
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-3 gap-4">
        <Card className="p-5 text-center">
          <div className="text-2xl font-bold">{games.length}</div>
          <div className="text-xs text-text-secondary mt-1">Games in library</div>
        </Card>
        <Card className="p-5 text-center">
          <div className="text-2xl font-bold capitalize">{profile.status.replace("_", " ")}</div>
          <div className="text-xs text-text-secondary mt-1">Current status</div>
        </Card>
        <Card className="p-5 text-center">
          <div className="text-2xl font-bold">{format(new Date(profile.created_at), "MMM yyyy")}</div>
          <div className="text-xs text-text-secondary mt-1">Member since</div>
        </Card>
      </div>
    </div>
  );
}
