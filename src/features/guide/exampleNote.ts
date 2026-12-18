// The example note: shown in the example tab as a scratch copy, and added to
// the vault on request (example tab banner or empty-vault state) so users can
// pick apart real syntax in the editor. It touches every syntax the guide covers.

import type { NodeColor } from '../../../shared/types';
import exampleNoteContent from './exampleNote.md?raw';

export const exampleNotePath = 'Photosynthesis (example).md';

export { exampleNoteContent };

/** Mock linked mentions for the example tab, whose note isn't in the vault. */
export const exampleBacklinks: { note: string; color: NodeColor; snippet: string }[] = [
  {
    note: 'Lecture 7 — Energy in plants',
    color: 'amber',
    snippet: '…the light reactions feed the Calvin cycle, see [[Photosynthesis]] for the…',
  },
  {
    note: 'Cellular respiration',
    color: 'green',
    snippet: '…the reverse of [[Photosynthesis]]: glucose and oxygen in, CO₂ and water out…',
  },
  {
    note: 'BIO 101 exam prep',
    color: 'blue',
    snippet: '…chapter 10, [[Photosynthesis]]: redo the self-test until every answer sticks…',
  },
];
