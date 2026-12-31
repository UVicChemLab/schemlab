"use client";

import { useCallback, useEffect, useState } from "react";
import type { PracticeQuestion } from "~/lib/types";
import {
  checkQuestionAnswerAction,
  getQuestionSolutionAction,
} from "~/actions/question";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Button } from "~/components/ui/button";
import type { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnswerSchema } from "~/lib/formSchemas";
import Link from "next/link";
import dynamic from "next/dynamic";
import parse from "html-react-parser";
import { useObservable, observer, Memo } from "@legendapp/state/react";
import Confetti from "react-confetti";
import Image from "next/image";
import type { Ketcher } from "ketcher-core";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "~/components/ui/dialog";
import {
  ArrowLeft,
  CheckCircle2,
  RotateCcw,
  Lightbulb,
  Keyboard,
} from "lucide-react";
import { toast } from "sonner";

const MAX_ATTEMPTS = 5;

const Sketcher = dynamic(() => import("~/components/sketcher/editor"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center">
      <p className="text-sm text-muted-foreground">Loading structure editor…</p>
    </div>
  ),
});

const PracticeCard = ({ question }: { question: PracticeQuestion }) => {
  const answerForm = useForm<z.infer<typeof AnswerSchema>>({
    resolver: zodResolver(AnswerSchema),
    defaultValues: {
      answer: "",
    },
  });
  const wrongCount$ = useObservable<number>(0);
  const solved$ = useObservable<boolean>(false);
  const revealed$ = useObservable<boolean>(false);
  const currentImage$ = useObservable("");
  const ketcher$ = useObservable<Ketcher | null>(null);
  const [windowSize, setWindowSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const handleResize = () =>
      setWindowSize({ width: window.innerWidth, height: window.innerHeight });
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    const images = document.querySelectorAll(".enlargeable-image");

    const handleImageClick = (event: Event) => {
      if (event.target instanceof HTMLImageElement) {
        currentImage$.set(event.target.src);
      }
    };

    images.forEach((img) => img.addEventListener("click", handleImageClick));

    return () => {
      images.forEach((img) =>
        img.removeEventListener("click", handleImageClick),
      );
    };
  }, [currentImage$]);

  function onSubmit(values: z.infer<typeof AnswerSchema>) {
    const questionId = question.id;
    if (questionId == null) {
      toast.error("Something went wrong", {
        description: "This question could not be found.",
      });
      return;
    }
    checkQuestionAnswerAction(questionId, values.answer)
      .then((res) => {
        if ("error" in res && res.error) {
          toast.error("Something went wrong", { description: res.error });
          return;
        }
        if (res.correct) {
          solved$.set(true);
          toast.success("Correct Answer!", {
            description: "You got it right!",
          });
          return;
        }

        const nextCount = wrongCount$.get() + 1;
        wrongCount$.set(nextCount);
        if (nextCount >= MAX_ATTEMPTS) {
          revealed$.set(true);
          getQuestionSolutionAction(questionId)
            .then((solution) => {
              if ("answer" in solution && solution.answer) {
                ketcher$.get()?.editor.clear();
                void ketcher$.get()?.setMolecule(solution.answer);
              }
            })
            .catch(() => console.log("error"));
          toast.error("Out of attempts", {
            description: "The solution has been loaded in the editor.",
          });
        } else {
          toast.error("Wrong Answer!", {
            description: `${MAX_ATTEMPTS - nextCount} attempt${MAX_ATTEMPTS - nextCount === 1 ? "" : "s"} remaining — try again!`,
          });
        }
      })
      .catch(() => {
        toast.error("Something went wrong", {
          description: "Could not check your answer — please try again.",
        });
      });
    answerForm.reset();
  }

  const submitAnswer = useCallback(() => {
    ketcher$
      .get()
      ?.getSmiles()
      .then((smiles: string) => {
        if (!smiles || smiles === "") {
          toast.error("Nothing to submit", {
            description: "Draw a structure before submitting.",
          });
          return;
        }
        answerForm.setValue("answer", smiles);
        answerForm
          .handleSubmit(onSubmit)()
          .catch(() => {
            console.log("error");
          });
      })
      .catch((e) => {
        console.log("getSmiles failed:", e);
        toast.error("Could not read your structure", {
          description:
            "The structure editor could not process the drawing. Please try again.",
        });
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answerForm, ketcher$, wrongCount$, solved$]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
        event.preventDefault();
        if (!solved$.get() && wrongCount$.get() < MAX_ATTEMPTS) {
          submitAnswer();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [submitAnswer, solved$, wrongCount$]);

  return (
    <div className="relative mx-auto w-full max-w-5xl">
      {/* Success overlay */}
      <Memo>
        {() =>
          solved$.get() && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
              {windowSize.width > 0 && (
                <Confetti
                  width={windowSize.width}
                  height={windowSize.height}
                  numberOfPieces={250}
                  opacity={0.8}
                  recycle={false}
                />
              )}
              <Card className="relative z-10 w-[min(28rem,90vw)] text-center">
                <CardContent className="flex flex-col items-center gap-4 p-8">
                  <CheckCircle2 className="size-14 text-chart-2" />
                  <div>
                    <h2 className="text-2xl font-bold">
                      Question {question.number} solved!
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Nice work — your structure matched the solution.
                    </p>
                  </div>
                  <div className="flex w-full flex-col gap-2 sm:flex-row">
                    <Button variant="outline" className="flex-1" asChild>
                      <Link href="/practice">
                        <ArrowLeft className="size-4" />
                        All questions
                      </Link>
                    </Button>
                    <Button
                      className="flex-1"
                      onClick={() => {
                        solved$.set(false);
                        wrongCount$.set(0);
                        revealed$.set(false);
                        ketcher$.get()?.editor.clear();
                        answerForm.reset();
                      }}
                    >
                      <RotateCcw className="size-4" />
                      Practice again
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          )
        }
      </Memo>

      <Card>
        <CardHeader className="flex flex-row items-start justify-between space-y-0">
          <div className="space-y-1.5">
            <CardTitle className="text-2xl sm:text-3xl">
              {`Question ${question.number}`}
            </CardTitle>
            <CardDescription>
              Draw your answer in the editor below
            </CardDescription>
          </div>
          <Memo>
            {() =>
              !solved$.get() &&
              wrongCount$.get() < MAX_ATTEMPTS && (
                <div
                  className="flex shrink-0 items-center gap-1.5"
                  aria-label={`${MAX_ATTEMPTS - wrongCount$.get()} of ${MAX_ATTEMPTS} attempts remaining`}
                >
                  {Array.from({ length: MAX_ATTEMPTS }).map((_, i) => (
                    <span
                      key={i}
                      className={
                        i < MAX_ATTEMPTS - wrongCount$.get()
                          ? "size-2.5 rounded-full bg-primary"
                          : "size-2.5 rounded-full bg-muted-foreground/25"
                      }
                    />
                  ))}
                </div>
              )
            }
          </Memo>
        </CardHeader>
        <CardContent>
          {/* Solution banner */}
          <Memo>
            {() =>
              revealed$.get() && (
                <div className="mb-4 flex items-center gap-2 rounded-lg border border-warning/40 bg-warning/10 px-4 py-3 text-sm">
                  <Lightbulb className="size-4 shrink-0 text-warning" />
                  <span>
                    You&apos;ve used all {MAX_ATTEMPTS} attempts. The solution
                    is now shown in the editor below.
                  </span>
                </div>
              )
            }
          </Memo>

          <div className="prose prose-sm dark:prose-invert sm:prose-base max-w-none">
            {parse(question.question ?? "")}
          </div>

          <Memo>
            {() => (
              <>
                <Dialog
                  open={!!currentImage$.peek()}
                  onOpenChange={(open) => !open && currentImage$.set("")}
                >
                  <DialogTrigger asChild>
                    <div />
                  </DialogTrigger>
                  <DialogContent className="w-full max-w-screen-2xl p-4">
                    <DialogHeader>
                      <DialogTitle>Enlarged Image</DialogTitle>
                    </DialogHeader>
                    {currentImage$.get() && (
                      <Image
                        src={currentImage$.get()}
                        alt="Enlarged"
                        width={1000}
                        height={1000}
                        className="h-auto w-full"
                        style={{ objectFit: "contain" }}
                      />
                    )}
                  </DialogContent>
                </Dialog>

                <div className="mt-6">
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-sm font-medium">Your answer</p>
                    <p className="hidden items-center gap-1.5 text-xs text-muted-foreground sm:flex">
                      <Keyboard className="size-3.5" />
                      Ctrl + Enter to submit
                    </p>
                  </div>
                  <div className="h-[55svh] min-h-[24rem] overflow-hidden rounded-xl border-2">
                    <Sketcher initialContent={""} ketcher$={ketcher$} />
                  </div>
                </div>

                <div className="mt-4 flex flex-col-reverse items-stretch justify-end gap-2 sm:flex-row sm:items-center">
                  <Button variant="outline" asChild>
                    <Link href="/practice">
                      <ArrowLeft className="size-4" />
                      All questions
                    </Link>
                  </Button>
                  <Memo>
                    {() => (
                      <Button
                        type="button"
                        onClick={submitAnswer}
                        disabled={
                          solved$.get() || wrongCount$.get() >= MAX_ATTEMPTS
                        }
                      >
                        Submit answer
                      </Button>
                    )}
                  </Memo>
                </div>
              </>
            )}
          </Memo>
        </CardContent>
      </Card>
    </div>
  );
};

export default observer(PracticeCard);
