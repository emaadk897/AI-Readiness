import { notFound } from "next/navigation";
import { getProblem } from "@/lib/data";
import { LiveSandbox } from "@/components/live-sandbox";

export default function LiveSandboxPage({ params }: { params: { problemId: string } }) {
  const problem = getProblem(params.problemId);
  if (!problem) notFound();
  return <LiveSandbox problem={problem} />;
}
