import ReactMarkdown, { defaultUrlTransform } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ATTACHMENT_PROTOCOL,
  remarkWikilinks,
  WIKILINK_PROTOCOL,
} from '../../markdown/remarkWikilinks';

export interface WikilinkHandlers {
  /** Vault path for a wikilink target, or null when the note doesn't exist. */
  resolveWikilink: (target: string) => string | null;
  onWikilinkClick: (target: string) => void;
}

interface MarkdownPreviewProps {
  markdown: string;
  wikilinks?: WikilinkHandlers;
}

// react-markdown strips unknown protocols; let our pseudo-protocols through.
const urlTransform = (url: string) =>
  url.startsWith(WIKILINK_PROTOCOL) || url.startsWith(ATTACHMENT_PROTOCOL)
    ? url
    : defaultUrlTransform(url);

/** Sanitized markdown rendering — raw HTML in notes is never rendered. */
export function MarkdownPreview({ markdown, wikilinks }: MarkdownPreviewProps) {
  return (
    <div className="preview">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkWikilinks]}
        urlTransform={urlTransform}
        components={{
          a: ({ href, children, node: _node, ...rest }) => {
            if (href !== undefined && href.startsWith(WIKILINK_PROTOCOL)) {
              const target = decodeURIComponent(href.slice(WIKILINK_PROTOCOL.length));
              const resolved = wikilinks?.resolveWikilink(target) ?? null;
              return (
                <a
                  {...rest}
                  href="#"
                  className={resolved !== null ? 'wikilink' : 'wikilink broken'}
                  title={resolved ?? `Create “${target}”`}
                  onClick={(e) => {
                    e.preventDefault();
                    wikilinks?.onWikilinkClick(target);
                  }}
                >
                  {children}
                </a>
              );
            }
            return (
              <a {...rest} href={href} target="_blank" rel="noreferrer">
                {children}
              </a>
            );
          },
          img: ({ src, alt, node: _node, ...rest }) => {
            const source =
              typeof src === 'string' && src.startsWith(ATTACHMENT_PROTOCOL)
                ? `/api/attachment/${src.slice(ATTACHMENT_PROTOCOL.length)}`
                : src;
            return <img {...rest} src={source} alt={alt} loading="lazy" />;
          },
        }}
      >
        {markdown}
      </ReactMarkdown>
    </div>
  );
}
