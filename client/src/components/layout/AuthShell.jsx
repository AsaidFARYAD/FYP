// Two-column frame for the sign-in pages: the form on one side and a local photo on
// the other (direction B). On phones only the form is shown.
import photo from '../../assets/photos/tailor.jpg';

export default function AuthShell({ title, subtitle, children, wide = false }) {
  return (
    <section className="mx-auto grid max-w-[1280px] gap-8 px-5 py-10 lg:grid-cols-[1fr_minmax(0,520px)] lg:px-8 lg:py-14">
      <div className={`mx-auto flex w-full flex-col gap-6 ${wide ? 'max-w-xl' : 'max-w-md'} lg:mx-0 lg:justify-self-center`}>
        <div className="flex flex-col gap-2">
          <h1 className="font-display text-4xl font-semibold tracking-tight text-ink">{title}</h1>
          {subtitle && <p className="text-base text-stone">{subtitle}</p>}
        </div>
        {children}
      </div>
      <div className="relative hidden overflow-hidden rounded-xl lg:block">
        <img src={photo} alt="" className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#06170f]/80 via-transparent to-transparent" aria-hidden="true" />
      </div>
    </section>
  );
}
