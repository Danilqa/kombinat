function getLongestRun(text: string, char: string): number {
  let longest = 0;
  let current = 0;
  for (const value of text) {
    current = value === char ? current + 1 : 0;
    longest = Math.max(longest, current);
  }
  return longest;
}

// A fence longer than any backtick run inside keeps the text from closing it early.
export function fence(text: string, language = ''): string {
  const marks = '`'.repeat(Math.max(3, getLongestRun(text, '`') + 1));
  return `${marks}${language}\n${text}\n${marks}`;
}

export function toInlineCode(text: string): string {
  const marks = '`'.repeat(getLongestRun(text, '`') + 1);
  const padding = text.startsWith('`') || text.endsWith('`') ? ' ' : '';
  return `${marks}${padding}${text}${padding}${marks}`;
}

export function escapeMarkdown(text: string): string {
  return text.replace(/[\\`*_[\]<>#|~]/g, '\\$&');
}

// Agent text with a code fence that never closes would turn the rest of the file into code.
export function closeOpenFence(text: string): string {
  let open: string | null = null;
  for (const line of text.split('\n')) {
    const found = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1];
    if (found === undefined) continue;
    if (open === null) open = found;
    else if (found[0] === open[0] && found.length >= open.length && line.trim() === found)
      open = null;
  }
  return open === null ? text : `${text}\n${open}`;
}

export function quote(text: string): string {
  return text
    .split('\n')
    .map(line => (line ? `> ${line}` : '>'))
    .join('\n');
}

export function unwrapFence(text: string): string {
  return /^```[\w-]*\n(?<body>[\s\S]*)\n```$/.exec(text)?.groups?.['body']?.trim() ?? text;
}
