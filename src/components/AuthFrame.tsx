import { GarmentFlat } from "./GarmentFlat";

/** Sign in and sign up: a black title panel with a drawing, and the form. */
export function AuthFrame({
  title,
  intro,
  art,
  children,
}: {
  title: string;
  intro: string;
  art: string;
  children: React.ReactNode;
}) {
  return (
    <div className="lg:grid lg:min-h-[calc(100vh-72px)] lg:grid-cols-[1.1fr_1fr]">
      <div className="relative overflow-hidden bg-ink text-bone">
        <div className="flex h-full flex-col px-margin-mobile py-9 pr-[38%] lg:px-12 lg:pb-0 lg:pt-16">
          <h1 className="headline text-[clamp(2.25rem,9vw,3rem)] lg:text-[clamp(3.5rem,5vw,5rem)]">{title}</h1>
          <p className="mt-3 max-w-sm text-bone-muted lg:mt-5 lg:text-lg">{intro}</p>
          <div className="flat pointer-events-none absolute -right-10 top-6 w-44 sm:right-6 lg:static lg:mx-auto lg:mt-auto lg:w-full lg:max-w-[460px] lg:translate-y-[12%]">
            <GarmentFlat category={art} className="h-auto w-full" />
          </div>
        </div>
      </div>
      <div className="mx-auto flex w-full max-w-md flex-col justify-center px-margin-mobile pb-20 pt-9 lg:py-14">{children}</div>
    </div>
  );
}
