import { useEffect, useRef, useState } from 'react';
import { MarkdownPreview, type WikilinkHandlers } from '../notes/MarkdownPreview';
import guideMarkdown from './guide.md?raw';

interface Section {
  title: string;
  isSubsection: boolean;
  heading: HTMLElement;
}

/** The built-in guide tab: the guide rendered read-only, with a contents column
 *  that stays in view while the guide scrolls. */
export function GuideView({ wikilinks }: { wikilinks: WikilinkHandlers }) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [sections, setSections] = useState<Section[]>([]);

  // The contents are read from the rendered headings, so they always match the
  // text. The guide never changes while the app runs, so once is enough.
  useEffect(() => {
    const headings = contentRef.current?.querySelectorAll<HTMLElement>(
      ':scope > .preview > h2, :scope > .preview > h3',
    );
    setSections(
      [...(headings ?? [])].map((heading) => ({
        title: heading.textContent ?? '',
        isSubsection: heading.tagName === 'H3',
        heading,
      })),
    );
  }, []);

  return (
    <div className="guide">
      <nav className="guide-toc" aria-label="Guide contents">
        <div className="pane-title">Contents</div>
        <ul>
          {sections.map((section, i) => (
            <li key={i} className={section.isSubsection ? 'guide-toc-sub' : undefined}>
              <button onClick={() => section.heading.scrollIntoView({ block: 'start' })}>
                {section.title}
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <div className="note-scroll" ref={contentRef}>
        <MarkdownPreview markdown={guideMarkdown} wikilinks={wikilinks} />
      </div>
    </div>
  );
}
