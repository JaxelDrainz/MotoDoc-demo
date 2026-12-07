// Server text like "Diagnostics · Sara Demo" comes as one string. Splitting it at the dots
// lets the Finnish switch translate each part on its own.
export function splitDots(text) {
  if (typeof text !== 'string' || !text.includes(' · ')) return text;
  return text.split(' · ').map((part, i) => (
    <span key={i}>
      {i > 0 && ' · '}
      <span>{part}</span>
    </span>
  ));
}
