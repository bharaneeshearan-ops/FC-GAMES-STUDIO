export function formatPlaytime(totalSeconds: number): string {
  if (totalSeconds < 60) return "Less than a minute played";
  const totalMinutes = Math.floor(totalSeconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes}m played`;
  if (minutes === 0) return `${hours}h played`;
  return `${hours}h ${minutes}m played`;
}

export function formatCountdown(releaseDate: string): string {
  const days = Math.ceil((new Date(releaseDate).getTime() - Date.now()) / 86_400_000);
  if (days < 0) return "Released";
  if (days === 0) return "Releases today";
  if (days === 1) return "Releases tomorrow";
  if (days < 30) return `Releases in ${days} days`;
  const months = Math.round(days / 30);
  return `Releases in ${months} month${months === 1 ? "" : "s"}`;
}
