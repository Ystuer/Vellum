import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

/** Sanitized markdown rendering — raw HTML in notes is never rendered. */
export function MarkdownPreview({ markdown }: { markdown: string }) {
  return (
    <div className="preview">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{markdown}</ReactMarkdown>
    </div>
  );
}
