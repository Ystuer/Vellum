import type { Element } from 'hast';
import ReactMarkdown, { defaultUrlTransform } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { remarkTaskPositions, TASKPOS_ATTR } from '../../markdown/remarkTaskPositions';
import {
  ATTACHMENT_PROTOCOL,
  remarkWikilinks,
  WIKILINK_PROTOCOL,
} from '../../markdown/remarkWikilinks';
import { TableBlockView } from './TableBlockView';

export interface WikilinkHandlers {
  /** Vault path for a wikilink target, or null when the note doesn't exist. */
  resolveWikilink: (target: string) => string | null;
  onWikilinkClick: (target: string) => void;
}

interface MarkdownPreviewProps {
  markdown: string;
  wikilinks?: WikilinkHandlers;
  /** Splice the source markdown (enhanced-table edits); absent → read-only. */
  onEditSource?: (from: number, to: number, replacement: string) => void;
  /** Flip the task checkbox whose list item starts at this source offset. */
  onToggleTask?: (offset: number) => void;
}

/** The inner text of a ```table fence, or null when `pre` holds anything else. */
function tableSource(node: Element | undefined): string | null {
  const child = node?.children[0];
  if (!child || child.type !== 'element' || child.tagName !== 'code') return null;
  const className = child.properties.className;
  if (!Array.isArray(className) || !className.includes('language-table')) return null;
  const text = child.children[0];
  if (text === undefined) return ''; // empty block → the invalid-table hint
  return text.type === 'text' ? text.value.replace(/\n$/, '') : null;
}

// react-markdown strips unknown protocols; let our pseudo-protocols through.
const urlTransform = (url: string) =>
  url.startsWith(WIKILINK_PROTOCOL) || url.startsWith(ATTACHMENT_PROTOCOL)
    ? url
    : defaultUrlTransform(url);

/** Sanitized markdown rendering — raw HTML in notes is never rendered. */
export function MarkdownPreview({
  markdown,
  wikilinks,
  onEditSource,
  onToggleTask,
}: MarkdownPreviewProps) {
  return (
    <div className="preview">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkWikilinks, remarkTaskPositions]}
        urlTransform={urlTransform}
        components={{
          li: ({ node: _node, children, ...rest }) => {
            const taskpos = (rest as Record<string, unknown>)[TASKPOS_ATTR];
            if (typeof taskpos === 'string' && onToggleTask !== undefined) {
              return (
                <li
                  {...rest}
                  onClick={(e) => {
                    const target = e.target as HTMLElement;
                    if (target instanceof HTMLInputElement && target.type === 'checkbox') {
                      e.preventDefault(); // the source edit re-renders the state
                      onToggleTask(Number(taskpos));
                    }
                  }}
                >
                  {children}
                </li>
              );
            }
            return <li {...rest}>{children}</li>;
          },
          input: ({ node: _node, disabled, ...rest }) => (
            <input
              {...rest}
              disabled={rest.type === 'checkbox' && onToggleTask !== undefined ? false : disabled}
              readOnly
            />
          ),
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
          pre: ({ node, children, ...rest }) => {
            const source = tableSource(node);
            if (source !== null) {
              const from = node?.position?.start.offset;
              const to = node?.position?.end.offset;
              const commit =
                onEditSource !== undefined && from !== undefined && to !== undefined
                  ? (serialized: string) =>
                      onEditSource(from, to, '```table\n' + serialized + '\n```')
                  : undefined;
              return <TableBlockView source={source} onCommit={commit} />;
            }
            return <pre {...rest}>{children}</pre>;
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
