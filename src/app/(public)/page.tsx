import Link from "next/link";
import Image from "next/image";
import { auth } from "~/server/auth";
import { redirect } from "next/navigation";
import NavBar from "~/components/NavBar";
import { Button } from "~/components/ui/button";
import { appName } from "~/lib/types";
import {
  FlaskConical,
  PenTool,
  Building2,
  Layers,
  ListChecks,
  Timer,
} from "lucide-react";

const features = [
  {
    icon: FlaskConical,
    title: "Interactive chemistry questions",
    description:
      "Practice structure drawing, reactions and more with questions authored by real chemistry instructors.",
  },
  {
    icon: PenTool,
    title: "Draw your answers",
    description:
      "Sketch molecules with a full-featured chemical structure editor and get instant feedback on your answer.",
  },
  {
    icon: Building2,
    title: "Built for organizations",
    description:
      "Universities and labs manage their own question sets, levels and types with role-based access.",
  },
];

const steps = [
  {
    icon: Layers,
    title: "Pick a set",
    description: "Browse question sets published by your organization.",
  },
  {
    icon: ListChecks,
    title: "Practice questions",
    description: "Read the question, hints and supporting media at your pace.",
  },
  {
    icon: Timer,
    title: "Get instant feedback",
    description:
      "Submit your structure and see whether it matches - learn from the solution after a few tries.",
  },
];

export default async function LandingPage() {
  const session = await auth();
  if (session?.user) redirect("/app/home");

  return (
    <div className="flex min-h-svh flex-col">
      <NavBar />
      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(45rem_25rem_at_70%_-10%,--theme(--color-primary/15%),transparent)]"
          />
          <div className="mx-auto flex max-w-5xl flex-col items-center gap-6 px-6 py-24 text-center sm:py-32">
            <Image
              src="/compound.png"
              alt=""
              width={72}
              height={72}
              className="rounded-xl"
            />
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
              Practice chemistry,{" "}
              <span className="text-primary">one puzzle at a time</span>
            </h1>
            <p className="max-w-2xl text-balance text-lg text-muted-foreground">
              {appName} is an open-source platform where students sharpen their
              chemistry skills by drawing real molecular structures - and
              instructors build the question banks behind them.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Button size="lg" asChild>
                <Link href="/practice">Start practicing</Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="/auth/login">Sign in</Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="border-t bg-muted/40">
          <div className="mx-auto grid max-w-5xl gap-8 px-6 py-16 sm:grid-cols-3">
            {features.map((feature) => (
              <div key={feature.title} className="flex flex-col gap-3">
                <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <feature.icon className="size-5" />
                </div>
                <h3 className="font-semibold">{feature.title}</h3>
                <p className="text-sm text-muted-foreground">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section className="border-t">
          <div className="mx-auto max-w-5xl px-6 py-16">
            <h2 className="text-center text-2xl font-semibold tracking-tight">
              How it works
            </h2>
            <div className="mt-10 grid gap-8 sm:grid-cols-3">
              {steps.map((step, index) => (
                <div
                  key={step.title}
                  className="relative rounded-xl border bg-card p-6"
                >
                  <span className="absolute -top-3 left-6 rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">
                    {index + 1}
                  </span>
                  <step.icon className="mb-3 size-6 text-primary" />
                  <h3 className="font-semibold">{step.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {step.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
      <footer className="border-t py-8 text-center text-sm text-muted-foreground">
        {appName} - an open-source interactive chemistry platform.
      </footer>
    </div>
  );
}
