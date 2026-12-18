// Incremental reader for server-sent events (the text/event-stream format).
// Network chunks can end anywhere — mid-line or mid-event — so incomplete
// lines are buffered until their newline arrives. Only the `data` field is
// used; the event type is repeated inside our JSON payloads.

/** Feed raw text chunks; `onData` gets each complete event's data. */
export function createSseParser(onData: (data: string) => void) {
  let buffer = '';
  let dataLines: string[] = [];

  const handleLine = (line: string) => {
    if (line === '') {
      // A blank line ends the event.
      if (dataLines.length > 0) onData(dataLines.join('\n'));
      dataLines = [];
      return;
    }
    if (line.startsWith(':')) return; // comment / keep-alive
    const colon = line.indexOf(':');
    const field = colon === -1 ? line : line.slice(0, colon);
    if (field !== 'data') return;
    const value = colon === -1 ? '' : line.slice(colon + 1);
    dataLines.push(value.startsWith(' ') ? value.slice(1) : value);
  };

  return (chunk: string) => {
    buffer += chunk;
    // Lines end in \n or \r\n (a \r stays with its line until the \n arrives);
    // bare-\r line endings aren't used by our server and aren't handled.
    let newline = buffer.indexOf('\n');
    while (newline !== -1) {
      handleLine(buffer.slice(0, newline).replace(/\r$/, ''));
      buffer = buffer.slice(newline + 1);
      newline = buffer.indexOf('\n');
    }
  };
}
