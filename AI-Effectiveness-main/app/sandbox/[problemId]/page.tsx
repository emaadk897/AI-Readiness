import { notFound } from "next/navigation";
import { getProblem } from "@/lib/data";
import { Sandbox } from "@/components/sandbox";

export default function SandboxPage({ params }: { params: { problemId: string } }) {
  const problem = getProblem(params.problemId);
  if (!problem) notFound();
  return <Sandbox problem={problem} />;
}
