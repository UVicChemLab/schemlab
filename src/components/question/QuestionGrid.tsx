import type { QuestionSummary } from "~/lib/types";
import Link from "next/link";
import { Badge } from "~/components/ui/badge";

const QuestionGrid = ({ questions }: { questions: QuestionSummary[] }) => {
  if (questions.length === 0) {
    return (
      <div className="rounded-xl border border-dashed p-12 text-center">
        <h3 className="font-semibold">No questions yet</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Practice questions will appear here once they are created.
        </p>
      </div>
    );
  }

  return (
    <div>
      <h2 className="mb-4 text-sm font-medium uppercase tracking-wide text-muted-foreground">
        Practice Questions
      </h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {questions.map((question) => {
          const preview = question.desc?.replace(/\s+/g, " ").trim() ?? "";
          const hasMetadata = [
            question.levelName,
            question.typeName,
            question.setName,
          ].some(Boolean);
          return (
            <Link
              key={question.id}
              href={`/practice/${question.id}`}
              aria-label={`Practice question ${question.number}`}
              className="group flex min-h-28 flex-col gap-2 rounded-xl border bg-card p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <div className="flex items-center gap-2">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-sm font-semibold text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                  {question.number}
                </span>
                <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Question
                </span>
              </div>
              <p className="line-clamp-2 text-sm font-medium text-foreground">
                {preview ? preview : "Open question"}
              </p>
              {hasMetadata && (
                <div className="mt-auto flex flex-wrap gap-1.5 pt-1">
                  {question.levelName && (
                    <Badge variant="secondary" className="font-medium">
                      {question.levelName}
                    </Badge>
                  )}
                  {question.typeName && (
                    <Badge variant="outline" className="font-medium">
                      {question.typeName}
                    </Badge>
                  )}
                  {question.setName && (
                    <Badge variant="outline" className="font-medium">
                      {question.setName}
                    </Badge>
                  )}
                </div>
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
};

export default QuestionGrid;
