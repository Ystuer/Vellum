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
  /** Player view: drop ```secret blocks from the output entirely. */
  hideSecrets?: boolean;
}

/** The inner text of a fence with the given language, or null otherwise. */
function fencedSource(node: Element | undefined, language: string): string | null {
  const child = node?.children[0];
  if (!child || child.type !== 'element' || child.tagName !== 'code') return null;
  const className = child.properties.className;
  if (!Array.isArray(className) || !className.includes(`language-${language}`)) return null;
  const text = child.children[0];
  if (text === undefined) return ''; // empty block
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
  hideSecrets,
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
            const source = fencedSource(node, 'table');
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
            const secret = fencedSource(node, 'secret');
            if (secret !== null) {
              if (hideSecrets === true) return null;
              // Rendered read-only: table/checkbox offsets inside the fence
              // don't map to the outer note, so no interactive edits here.
              return (
                <div className="secret-block">
                  <div className="secret-label">DM only</div>
                  <MarkdownPreview markdown={secret} wikilinks={wikilinks} />
                </div>
              );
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
