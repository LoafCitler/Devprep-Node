import React from "react";

// Safely renders inline **bold**, `code`, and newlines as React elements (no innerHTML).
export function FormattedText({ text }) {
  const lines = String(text ?? "").split("\n");
  return (
    <>
      {lines.map((line, li) => (
        <React.Fragment key={li}>
          {parseInline(line, li)}
          {li < lines.length - 1 && <br />}
        </React.Fragment>
      ))}
    </>
  );
}

function parseInline(line, lineIdx) {
  const tokens = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match;
  let key = 0;
  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(line.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      tokens.push(<strong key={`${lineIdx}-b-${key++}`}>{token.slice(2, -2)}</strong>);
    } else if (token.startsWith("`") && token.endsWith("`")) {
      tokens.push(<code key={`${lineIdx}-c-${key++}`}>{token.slice(1, -1)}</code>);
    }
    lastIndex = match.index + token.length;
  }
  if (lastIndex < line.length) tokens.push(line.slice(lastIndex));
  return tokens;
}

export default function AiChatBubble({
  className = "mentor-bubble",
  text = "",
  quickReplies = [],
  onReplyClick = null,
  typing = false,
}) {
  if (typing) {
    return (
      <div className={className}>
        <div className="ai-typing-dots">
          <span />
          <span />
          <span />
        </div>
      </div>
    );
  }
  return (
    <div className={className}>
      <div>
        <FormattedText text={text} />
      </div>
      {quickReplies.length > 0 && onReplyClick && (
        <div className="sp-msg-actions">
          {quickReplies.map((label, idx) => (
            <button
              key={`${label}-${idx}`}
              type="button"
              className="sp-reply-pill"
              onClick={() => onReplyClick(label)}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
