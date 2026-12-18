export default function CodeBlock({ code }: { code?: string }) {
  if (!code) return null;
  return (
    <pre className="code">
      <code>{code}</code>
    </pre>
  );
}
