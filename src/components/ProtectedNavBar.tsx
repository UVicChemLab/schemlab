"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  Check,
  ChevronsUpDown,
  Menu,
  Home,
  FlaskConical,
  Settings2,
} from "lucide-react";
import { Button } from "~/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "~/components/ui/sheet";
import { UserButton } from "~/components/auth/user-button";
import { ModeToggle } from "~/components/Mode-Toggle";
import { cn, capitalize } from "~/lib/utils";
import { type ExtendedUser } from "~/lib/types";
import { useSession } from "next-auth/react";
import { appName } from "~/lib/types";
import type { Organization } from "~/server/db/schema";
import { Memo, observer, useObservable } from "@legendapp/state/react";
import { useProfile } from "~/components/profile-provider";

const navLinks = [
  { href: "/app/home", label: "Home", icon: Home },
  { href: "/practice", label: "Practice", icon: FlaskConical },
  { href: "/app/manage", label: "Manage", icon: Settings2 },
];

const findOrgRole = (org: string, user: ExtendedUser) => {
  const orgRole = user.orgRoles?.find(
    (orgRole) => orgRole.organizationUniqueName === org,
  );
  return orgRole;
};

const ProtectedNavBar = function ({ userOrgs }: { userOrgs: Organization[] }) {
  const pathname = usePathname();
  const user$ = useProfile();
  const userOrgs$ = useObservable<Organization[]>(userOrgs);
  const { update } = useSession();
  const [isPending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);

  const selectOrg = (selectedOrg: string) => {
    const orgRole = findOrgRole(selectedOrg, user$.get());
    if (orgRole) {
      user$.currentOrgRole.set(orgRole);
      startTransition(() => {
        update({
          user: user$.get(),
        }).catch((e) => {
          console.error(e);
        });
      });
    }
  };

  const currentOrgImage =
    userOrgs$
      .find(
        (org) =>
          org.uniqueName.get() ===
          user$.currentOrgRole.organizationUniqueName.get(),
      )
      ?.image.get() ?? "/compound.png";

  const currentOrgName =
    userOrgs$
      .find(
        (org) =>
          org.uniqueName.get() ===
          user$.currentOrgRole.organizationUniqueName.get(),
      )
      ?.name.get() ?? user$.currentOrgRole.organizationUniqueName.get();

  const isActive = (href: string) =>
    href === "/practice"
      ? pathname.startsWith("/practice")
      : pathname.startsWith(href);

  return (
    <header className="bg-background/80 sticky top-0 z-20 w-full border-b backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        {/* Org switcher */}
        <Memo>
          {() => (
            <DropdownMenu>
              <DropdownMenuTrigger asChild disabled={isPending}>
                <button
                  className="flex min-w-0 items-center gap-2.5 rounded-lg px-2 py-1.5 transition-colors hover:bg-accent"
                  aria-label="Switch organization"
                >
                  <Image
                    src={currentOrgImage}
                    width={32}
                    height={32}
                    alt=""
                    className="rounded-lg object-cover"
                  />
                  <span className="max-w-[10rem] truncate text-base font-bold tracking-tight sm:max-w-[14rem]">
                    {currentOrgName}
                  </span>
                  <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-64">
                <DropdownMenuLabel className="text-xs text-muted-foreground">
                  Organizations
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {user$.orgRoles.map((orgRole) => {
                  const uniqueName = orgRole.organizationUniqueName.get();
                  const org = userOrgs$.find(
                    (o) => o.uniqueName.get() === uniqueName,
                  );
                  const image = org?.image.get() ?? "/compound.png";
                  const name = org?.name.get() ?? uniqueName;
                  const active =
                    uniqueName ===
                    user$.currentOrgRole.organizationUniqueName.get();
                  return (
                    <DropdownMenuItem
                      key={`org-${uniqueName}`}
                      onSelect={() => selectOrg(uniqueName || appName)}
                      className="gap-2.5"
                    >
                      <Image
                        src={image}
                        width={24}
                        height={24}
                        alt=""
                        className="rounded-md object-cover"
                      />
                      <div className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-sm font-medium">
                          {name}
                        </span>
                        <span className="truncate text-xs text-muted-foreground">
                          {capitalize(orgRole.roleName.get())}
                        </span>
                      </div>
                      {active && <Check className="size-4 text-primary" />}
                    </DropdownMenuItem>
                  );
                })}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </Memo>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-1 md:flex">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground",
                isActive(link.href) && "bg-accent text-accent-foreground",
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ModeToggle />
          <UserButton />
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden">
                <Menu className="size-5" />
                <span className="sr-only">Open menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72">
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2">
                  <FlaskConical className="size-4 text-primary" />
                  {appName}
                </SheetTitle>
              </SheetHeader>
              <nav className="flex flex-col gap-1 px-4">
                {navLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                      isActive(link.href) && "bg-accent text-accent-foreground",
                    )}
                  >
                    <link.icon className="size-4" />
                    {link.label}
                  </Link>
                ))}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
};

export default observer(ProtectedNavBar);
