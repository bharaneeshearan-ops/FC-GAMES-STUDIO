import { Link } from "react-router-dom";
import { Gamepad2 } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-bg-primary text-center px-4">
      <Gamepad2 size={40} className="text-text-muted mb-4" />
      <h1 className="text-2xl font-bold mb-2">404 — Page not found</h1>
      <p className="text-text-secondary text-sm mb-6">This route doesn't exist in FC Games Studio.</p>
      <Link to="/home" className="text-accent hover:text-accent-hover text-sm font-medium">
        Back to Home
      </Link>
    </div>
  );
}
