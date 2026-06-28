import Link from "next/link";
import { Hexagon } from "lucide-react";

export function TopNav() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-bg/70 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-5">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-primary/15 text-primary">
            <Hexagon className="h-4 w-4" strokeWidth={2.5} />
          </span>
          <span className="font-display text-[15px] font-semibold tracking-tight">Crucible</span>
          <span className="pill border-border/70 text-muted">beta</span>
        </Link>
        <nav className="flex items-center gap-1 text-sm text-muted">
          <Link href="/" className="rounded-lg px-3 py-1.5 hover:text-text">
            Problems
          </Link>
          <Link href="/#how" className="rounded-lg px-3 py-1.5 hover:text-text">
            How it works
          </Link>
        </nav>
      </div>
    </header>
  );
}
