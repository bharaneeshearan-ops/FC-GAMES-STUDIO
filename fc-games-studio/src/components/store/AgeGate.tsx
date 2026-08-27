import { useState } from "react";
import { ShieldAlert } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { AGE_RATING_INFO, isOldEnough } from "@/lib/ageRating";
import type { AgeRating } from "@/lib/types";

const days = Array.from({ length: 31 }, (_, i) => i + 1);
const months = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const currentYear = new Date().getFullYear();
const years = Array.from({ length: 100 }, (_, i) => currentYear - i);

interface Props {
  title: string;
  coverUrl?: string | null;
  ageRating: AgeRating;
  onVerified: (birthDateIso: string) => void;
}

export function AgeGate({ title, coverUrl, ageRating, onVerified }: Props) {
  const [day, setDay] = useState("");
  const [month, setMonth] = useState("");
  const [year, setYear] = useState("");
  const [blocked, setBlocked] = useState(false);

  const info = AGE_RATING_INFO[ageRating];

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!day || !month || !year) return;
    const iso = `${year}-${String(Number(month) + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    if (isOldEnough(ageRating, iso)) {
      onVerified(iso);
    } else {
      setBlocked(true);
    }
  }

  return (
    <div className="relative min-h-[70vh] rounded-card overflow-hidden">
      {coverUrl && (
        <div
          className="absolute inset-0 bg-cover bg-center blur-2xl scale-110 opacity-30"
          style={{ backgroundImage: `url(${coverUrl})` }}
        />
      )}
      <div className="absolute inset-0 bg-bg-primary/85" />

      <div className="relative flex flex-col items-center justify-center min-h-[70vh] px-6 py-16 text-center">
        <div className="w-14 h-14 rounded-full bg-status-dnd/15 text-status-dnd flex items-center justify-center mb-4">
          <ShieldAlert size={26} />
        </div>

        <h1 className="text-xl font-bold tracking-tight mb-1">Age verification required</h1>
        <p className="text-sm text-text-secondary max-w-sm mb-1">
          <span className="font-medium text-text-primary">{title}</span> is rated{" "}
          <span className="font-medium text-text-primary">{info.label}</span>. Please confirm your date of birth to
          view this page.
        </p>

        {blocked ? (
          <div className="mt-6 max-w-sm">
            <p className="text-sm text-status-dnd font-medium mb-3">
              Sorry, this content isn't available for your age group.
            </p>
            <Link to="/store">
              <Button variant="secondary">Back to Store</Button>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 w-full max-w-sm">
            <div className="grid grid-cols-3 gap-2 text-left">
              <select
                value={day}
                onChange={(e) => setDay(e.target.value)}
                required
                aria-label="Day"
                className="bg-surface border border-border rounded-lg px-2.5 py-2.5 text-sm focus:outline-none focus:border-accent"
              >
                <option value="">Day</option>
                {days.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <select
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                required
                aria-label="Month"
                className="bg-surface border border-border rounded-lg px-2.5 py-2.5 text-sm focus:outline-none focus:border-accent"
              >
                <option value="">Month</option>
                {months.map((m, i) => (
                  <option key={m} value={i}>
                    {m}
                  </option>
                ))}
              </select>
              <select
                value={year}
                onChange={(e) => setYear(e.target.value)}
                required
                aria-label="Year"
                className="bg-surface border border-border rounded-lg px-2.5 py-2.5 text-sm focus:outline-none focus:border-accent"
              >
                <option value="">Year</option>
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
            <Button type="submit" className="w-full mt-3">
              Enter
            </Button>
            <p className="text-[11px] text-text-muted mt-3">
              Your date of birth is only used to verify your age for this store and isn't shown to other users.
            </p>
          </form>
        )}
      </div>
    </div>
  );
}