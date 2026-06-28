import React from "react";

/** Inline formatter: **bold** and `code`. */
function inline(text: string, keyBase: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  const re = /(\*\*([^*]+)\*\*|`([^`]+)`)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[2] !== undefined) {
      out.push(
        <strong key={`${keyBase}-b${i}`} className="font-semibold text-text">
          {m[2]}
        </strong>
      );
    } else if (m[3] !== undefined) {
      out.push(
        <code
          key={`${keyBase}-c${i}`}
          className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-[0.85em] text-accent"
        >
          {m[3]}
        </code>
      );
    }
    last = m.index + m[0].length;
    i++;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** Minimal markdown for problem scenarios: ##/### headings, - lists, paragraphs. */
export function RichText({ text, className }: { text: string; className?: string }) {
  const lines = text.split("\n");
  const blocks: React.ReactNode[] = [];
  let list: string[] = [];
  let para: string[] = [];
  const flushList = (k: number) => {
    if (!list.length) return;
    blocks.push(
      <ul key={`ul-${k}`} className="my-2 list-disc space-y-1 pl-5 text-muted">
        {list.map((li, j) => (
          <li key={j}>{inline(li, `li-${k}-${j}`)}</li>
        ))}
      </ul>
    );
    list = [];
  };
  const flushPara = (k: number) => {
    if (!para.length) return;
    blocks.push(
      <p key={`p-${k}`} className="my-2 leading-relaxed text-muted">
        {inline(para.join(" "), `p-${k}`)}
      </p>
    );
    para = [];
  };

  lines.forEach((raw, k) => {
    const line = raw.trimEnd();
    if (/^###\s+/.test(line)) {
      flushList(k);
      flushPara(k);
      blocks.push(
        <h4 key={`h-${k}`} className="mt-4 font-display text-sm font-semibold text-text">
          {inline(line.replace(/^###\s+/, ""), `h-${k}`)}
        </h4>
      );
    } else if (/^##\s+/.test(line)) {
      flushList(k);
      flushPara(k);
      blocks.push(
        <h3 key={`h-${k}`} className="mt-5 font-display text-base font-semibold text-text">
          {inline(line.replace(/^##\s+/, ""), `h-${k}`)}
        </h3>
      );
    } else if (/^[-*]\s+/.test(line)) {
      flushPara(k);
      list.push(line.replace(/^[-*]\s+/, ""));
    } else if (line === "") {
      flushList(k);
      flushPara(k);
    } else {
      flushList(k);
      para.push(line);
    }
  });
  flushList(lines.length);
  flushPara(lines.length);

  return <div className={className}>{blocks}</div>;
}
