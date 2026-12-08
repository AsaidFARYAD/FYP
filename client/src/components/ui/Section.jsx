// A white card with a heading, used to group parts of a form page.
export default function Section({ title, text, children, tone = 'normal' }) {
  const border = tone === 'danger' ? 'border-danger/30' : 'border-line';
  return (
    <section className={`flex flex-col gap-5 rounded-lg border ${border} bg-card p-5 sm:p-7`}>
      <div className="flex flex-col gap-1">
        <h2 className={`text-xl font-semibold ${tone === 'danger' ? 'text-danger' : 'text-ink'}`}>{title}</h2>
        {text && <p className="text-sm text-stone">{text}</p>}
      </div>
      {children}
    </section>
  );
}
