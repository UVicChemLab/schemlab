"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "~/lib/utils";

const tabs = [
  { href: "/app/manage/organizations", label: "Organizations" },
  { href: "/app/manage/sets", label: "Sets" },
  { href: "/app/manage/types", label: "Question Types" },
  { href: "/app/manage/levels", label: "Levels" },
  { href: "/app/manage/questions", label: "Questions" },
];

export const ManageTabs = () => {
  const pathname = usePathname();

  return (
    <nav className="flex flex-wrap gap-1.5">
      {tabs.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          className={cn(
            "rounded-full border px-4 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground",
            pathname.startsWith(tab.href) &&
              "border-primary bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground",
          )}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
};
