import React from "react";

/** Render message text, turning ```fenced``` blocks into mono code panels. */
export function MessageContent({ content }: { content: string }) {
  const parts = content.split("```");
  return (
    <>
      {parts.map((part, i) => {
        if (i % 2 === 1) {
          const code = part.replace(/^[\w-]*\n/, "");
          return (
            <pre
              key={i}
              className="my-2 overflow-x-auto rounded-lg border border-border bg-bg/70 p-3 font-mono text-[12.5px] leading-relaxed text-text"
            >
              <code>{code.replace(/\n$/, "")}</code>
            </pre>
          );
        }
        return (
          <span key={i} className="whitespace-pre-wrap">
            {part}
          </span>
        );
      })}
    </>
  );
}
