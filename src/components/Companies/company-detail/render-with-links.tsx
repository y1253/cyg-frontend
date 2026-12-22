export function renderWithLinks(text: string): React.ReactNode {
  // Matches https://... , http://... , www.xxx , and bare domains like hi.com
  const urlRegex = /https?:\/\/[^\s]+|(?:[a-zA-Z][a-zA-Z0-9-]*\.)+[a-zA-Z]{2,6}(?:\/[^\s]*)?/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match;
  while ((match = urlRegex.exec(text)) !== null) {
    if (match.index > lastIndex) parts.push(text.slice(lastIndex, match.index));
    const raw = match[0].replace(/[.,;:!?)\]]+$/, ''); // strip trailing punctuation
    const href = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    parts.push(
      <a
        key={match.index}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="text-blue-600 underline cursor-pointer hover:text-blue-800 break-all"
        onClick={e => e.stopPropagation()}
      >
        {raw}
      </a>
    );
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < text.length) parts.push(text.slice(lastIndex));
  return <>{parts}</>;
}
