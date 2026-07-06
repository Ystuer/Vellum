import { guideMarkdown } from '../guide';
import { MarkdownPreview } from './editor/MarkdownPreview';

/** The built-in guide tab: the guide markdown rendered read-only. */
export function GuideView() {
  return (
    <div className="note-scroll">
      <div className="guide">
        <MarkdownPreview markdown={guideMarkdown} />
      </div>
    </div>
  );
}
