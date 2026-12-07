export default function SectionHead({ label, children }: { n?: string; label: string; children: React.ReactNode }) {
  return (
    <header>
      <p className="sr-only">{label}</p>
      <h2 className="h2">
        <span className="rv-mask"><span>{children}</span></span>
      </h2>
    </header>
  );
}
