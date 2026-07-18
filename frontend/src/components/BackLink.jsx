import { Link } from "react-router-dom";
import { IconChevronLeft } from "./icons.jsx";

// Consistent "back to X" nav treatment - a chevron + hover chip instead of a
// bare colored text link, used at the top of every non-dashboard page.
export default function BackLink({ to = "/", children, className = "" }) {
  return (
    <Link
      to={to}
      className={`-ml-2 inline-flex items-center gap-1 rounded-md px-2 py-1 text-sm text-ink-secondary transition-colors hover:bg-white/6 hover:text-accent ${className}`}
    >
      <IconChevronLeft className="h-4 w-4" />
      {children}
    </Link>
  );
}
