import { getQuestionSummaries } from "~/server/db/calls/crud";
import { getCurrentUser } from "~/actions/profile";
import QuestionGrid from "~/components/question/QuestionGrid";
import { Button } from "~/components/ui/button";
import Link from "next/link";
import { FlaskConical, Settings2 } from "lucide-react";

export default async function OrgHomePage() {
  const [user, userQuestions] = await Promise.all([
    getCurrentUser(),
    getQuestionSummaries(),
  ]);

  const firstName = user?.name?.split(" ")[0];

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {firstName ? `Welcome back, ${firstName}` : "Welcome back"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Pick a question to practice your chemistry skills.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" asChild>
            <Link href="/practice">
              <FlaskConical className="size-4" />
              Practice
            </Link>
          </Button>
          <Button asChild>
            <Link href="/app/manage">
              <Settings2 className="size-4" />
              Manage
            </Link>
          </Button>
        </div>
      </section>
      <QuestionGrid questions={userQuestions} />
    </div>
  );
}
