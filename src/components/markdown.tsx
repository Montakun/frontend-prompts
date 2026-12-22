import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { safeHttpUrl } from "@/lib/format";

const REL = "nofollow ugc noopener noreferrer";

function Outside({ href, children }: { href: unknown; children: React.ReactNode }) {
  const url = typeof href === "string" ? safeHttpUrl(href) : null;
  return url ? (
    <a href={url} rel={REL}>
      {children}
    </a>
  ) : (
    <>{children}</>
  );
}

// The page title is the only h1, so headings in a post start one level down.
const components: Components = {
  h1: ({ children }) => <h2>{children}</h2>,
  h2: ({ children }) => <h3>{children}</h3>,
  h3: ({ children }) => <h4>{children}</h4>,
  h4: ({ children }) => <h5>{children}</h5>,
  h5: ({ children }) => <h6>{children}</h6>,
  a: ({ href, children }) => <Outside href={href}>{children}</Outside>,
  // Pictures are not checked by moderation yet, so they show as a link.
  img: ({ src, alt }) => (
    <Outside href={src}>{alt || (typeof src === "string" ? src : "")}</Outside>
  ),
  table: ({ children }) => (
    <div className="overflow-x-auto">
      <table>{children}</table>
    </div>
  ),
};

/** A member's Markdown: no raw HTML, no pictures, links marked as theirs. */
export function Markdown({ text }: { text: string }) {
  return (
    <div className="post-body">
      <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml components={components}>
        {text}
      </ReactMarkdown>
    </div>
  );
}
