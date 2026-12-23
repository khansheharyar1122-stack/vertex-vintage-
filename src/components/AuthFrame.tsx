import { GarmentFlat } from "./GarmentFlat";

/** Sign in and sign up: the form beside a drawing, or alone on a phone. */
export function AuthFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="lg:grid lg:min-h-[calc(100vh-72px)] lg:grid-cols-2">
      <div className="hidden items-center justify-center bg-ink p-12 lg:flex">
        <div className="flat w-full max-w-md">
          <GarmentFlat category="sweatshirts-hoodies" className="h-auto w-full" />
        </div>
      </div>
      <div className="mx-auto flex w-full max-w-md flex-col justify-center px-margin-mobile py-14">{children}</div>
    </div>
  );
}
