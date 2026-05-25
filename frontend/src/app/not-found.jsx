import Link from 'next/link';
import { Button } from '@/components/ui/button';

export const metadata = {
  title: '404 — Page Not Found | TechAeros',
};

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] text-center px-4 py-16">
      <div className="max-w-md w-full space-y-6">

        {/* Layered 404 — ghost text behind gradient text */}
        <div className="relative select-none leading-none">
          <span className="text-[9rem] sm:text-[11rem] font-black text-muted-foreground/10 block leading-none">
            404
          </span>
          <span className="absolute inset-0 flex items-center justify-center text-[9rem] sm:text-[11rem] font-black leading-none bg-gradient-to-br from-indigo-400 via-violet-400 to-cyan-400 bg-clip-text text-transparent">
            404
          </span>
        </div>

        {/* Copy */}
        <div className="space-y-3">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            This page respawned somewhere else.
          </h1>
          <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">
            The link might be broken, the page moved, or it never existed in
            the first place. Happens to the best of us.
          </p>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
          <Button asChild size="lg">
            <Link href="/">Go home</Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/products">Browse assets</Link>
          </Button>
        </div>

      </div>
    </div>
  );
}
