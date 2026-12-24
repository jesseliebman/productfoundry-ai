/** Escapes text for a Markdown table cell or inline use. */
export function md(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/\|/g, "\\|").replace(/[<>]/g, (m) => (m === "<" ? "&lt;" : "&gt;")).replace(/[\r\n]+/g, " ").trim();
}
