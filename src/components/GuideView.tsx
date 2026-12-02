import { guideMarkdown } from '../content/guide';
import { MarkdownPreview, type WikilinkHandlers } from './editor/MarkdownPreview';

/** The built-in guide tab: the guide markdown rendered read-only. */
export function GuideView({ wikilinks }: { wikilinks: WikilinkHandlers }) {
  return (
    <div className="note-scroll">
      <div className="guide">
        <MarkdownPreview markdown={guideMarkdown} wikilinks={wikilinks} />
      </div>
    </div>
  );
}
