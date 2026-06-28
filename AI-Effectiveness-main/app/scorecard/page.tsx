"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { FileQuestion } from "lucide-react";
import { ScorecardView, type ScoreResult } from "@/components/scorecard-view";
import { getSession, getProblem, weightedScore } from "@/lib/data";

function ScorecardInner() {
  const params = useSearchParams();
  const example = params.get("example");
  const [result, setResult] = useState<ScoreResult | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (example) {
      const session = getSession(example);
      if (session) {
        const problem = getProblem(session.problemId);
        setResult({
          problemTitle: problem?.title ?? session.problemId,
          candidateName: session.candidateName,
          transcript: session.transcript,
          scorecard: session.scorecard,
          overall: weightedScore(session.scorecard),
          mode: "example",
        });
      }
    } else {
      const raw = sessionStorage.getItem("crucible:result");
      if (raw) {
        try {
          setResult(JSON.parse(raw));
        } catch {
          /* ignore */
        }
      }
    }
    setReady(true);
  }, [example]);

  if (!ready) return null;

  if (!result) {
    return (
      <div className="mx-auto max-w-md px-5 py-28 text-center">
        <FileQuestion className="mx-auto h-8 w-8 text-muted" />
        <h1 className="mt-4 font-display text-xl font-semibold">No feedback yet</h1>
        <p className="mt-2 text-sm text-muted">
          Run a practice problem in the sandbox, or view an example from the library.
        </p>
        <Link href="/" className="btn-primary mt-6 inline-flex">
          Back to the library
        </Link>
      </div>
    );
  }

  return <ScorecardView result={result} />;
}

export default function ScorecardPage() {
  return (
    <Suspense fallback={null}>
      <ScorecardInner />
    </Suspense>
  );
}
