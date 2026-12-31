import Link from "next/link";
import { Button } from "~/components/ui/button";
import { FlaskConical } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4 px-6 text-center">
      <div className="flex size-14 items-center justify-center rounded-full bg-primary/10">
        <FlaskConical className="size-7 text-primary" />
      </div>
      <div>
        <h1 className="text-4xl font-bold tracking-tight">404</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          This page doesn&apos;t exist - but plenty of chemistry puzzles do.
        </p>
      </div>
      <div className="flex gap-2">
        <Button asChild>
          <Link href="/practice">Practice questions</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/">Back home</Link>
        </Button>
      </div>
    </div>
  );
}
