const countWords = (text) => text
  .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
  .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
  .replace(/<[^>]*>/g, ' ')
  .replace(/[`*_#>]/g, ' ')
  .trim()
  .split(/\s+/)
  .filter(Boolean)
  .length;

export function countPostWords(body) {
  let annotationWords = 0;
  const bodyWithVisibleAnnotations = body.replace(
    /<button\b([^>]*)>([\s\S]*?)<\/button>/gi,
    (buttonMarkup, attributes, label) => {
      if (!/\bclass=["'][^"']*\bannotation-trigger\b[^"']*["']/.test(attributes)) return buttonMarkup;

      const annotation = /\bdata-annotation=(["'])([\s\S]*?)\1/.exec(attributes)?.[2];
      if (annotation === undefined) return label;

      annotationWords += countWords(annotation);
      return label;
    },
  );
  const bodyWords = countWords(bodyWithVisibleAnnotations);
  return { main: bodyWords, total: bodyWords + annotationWords, annotations: annotationWords };
}

export function formatWordCount(count) {
  return count.toLocaleString('en-GB');
}
