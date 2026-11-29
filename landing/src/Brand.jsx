export function Brand({ href = '/', className = '' }) {
  return (
    <a href={href} className={`brand ${className}`.trim()} aria-label="MotoDoc home">
      <img src="/landing/assets/motodoc-logo.png" alt="" width="30" height="30" />
      <span>MotoDoc</span>
    </a>
  );
}
