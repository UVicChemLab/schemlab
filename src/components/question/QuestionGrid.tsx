"use client";

import { type Question } from "~/server/db/schema";
import Link from "next/link";

const QuestionGrid = ({ questions }: { questions: Question[] }) => {
  if (questions.length === 0) {
    return (
      <div className="rounded-xl border border-dashed p-12 text-center">
        <h3 className="font-semibold">No questions yet</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Questions created by your organization will appear here.
        </p>
        <Link
          href="/app/manage"
          className="text-primary mt-3 inline-block text-sm font-medium hover:underline"
        >
          Create your first question →
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h2 className="mb-4 text-sm font-medium uppercase tracking-wide text-muted-foreground">
        Practice Questions
      </h2>
      <div className="grid grid-cols-4 gap-3 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10">
        {questions.map((question) => (
          <Link
            key={question.id}
            href={`/practice/${question.id}`}
            aria-label={`Practice question ${question.number}`}
            className="group flex aspect-square items-center justify-center rounded-xl border bg-card font-semibold shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary hover:bg-primary hover:text-primary-foreground hover:shadow-md"
          >
            <span className="text-lg sm:text-xl">{question.number}</span>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default QuestionGrid;
