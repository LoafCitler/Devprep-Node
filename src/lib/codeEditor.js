/**
 * Handles Tab (indent) and Shift+Tab (outdent) inside code editor textareas
 * instead of moving keyboard focus to the next button.
 */
export function handleCodeEditorKeyDown(e, value, onChange, indentSize = 2) {
  if (e.key !== "Tab") return;

  e.preventDefault();
  const el = e.currentTarget;
  const text = String(value ?? "");
  const start = el.selectionStart ?? 0;
  const end = el.selectionEnd ?? start;
  const indent = " ".repeat(indentSize);

  const restoreSelection = (nextStart, nextEnd = nextStart) => {
    requestAnimationFrame(() => {
      try {
        el.setSelectionRange(nextStart, nextEnd);
      } catch {
        // Ignore if element unmounted
      }
    });
  };

  const hasMultiLineSelection = start !== end && text.slice(start, end).includes("\n");

  if (!e.shiftKey && !hasMultiLineSelection) {
    const next = text.slice(0, start) + indent + text.slice(end);
    onChange(next);
    restoreSelection(start + indent.length);
    return;
  }

  const lineStart = text.lastIndexOf("\n", start - 1) + 1;
  const endLineBreak = text.indexOf("\n", end);
  const blockEnd = endLineBreak === -1 ? text.length : endLineBreak;
  const block = text.slice(lineStart, blockEnd);
  const lines = block.split("\n");

  let nextStart = start;
  let nextEnd = end;

  if (!e.shiftKey) {
    const updated = lines.map((line) => indent + line).join("\n");
    nextStart = start + indent.length;
    nextEnd = end + indent.length * lines.length;
    onChange(text.slice(0, lineStart) + updated + text.slice(blockEnd));
    restoreSelection(nextStart, nextEnd);
    return;
  }

  let removedFirst = 0;
  let removedTotal = 0;
  const updated = lines
    .map((line, idx) => {
      const leading = line.match(/^ +/)?.[0].length || 0;
      const removeCount = line.startsWith("\t")
        ? 1
        : Math.min(leading, indentSize);
      if (idx === 0) removedFirst = removeCount;
      removedTotal += removeCount;
      return line.slice(removeCount);
    })
    .join("\n");

  if (removedTotal === 0) return;

  nextStart = Math.max(lineStart, start - removedFirst);
  nextEnd = Math.max(nextStart, end - removedTotal);
  onChange(text.slice(0, lineStart) + updated + text.slice(blockEnd));
  restoreSelection(nextStart, nextEnd);
}
