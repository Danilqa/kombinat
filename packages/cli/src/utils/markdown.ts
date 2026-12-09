export function unwrapFence(text: string): string {
  return /^```[\w-]*\n(?<body>[\s\S]*)\n```$/.exec(text)?.groups?.['body']?.trim() ?? text;
}
