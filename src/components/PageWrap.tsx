import { clsx } from "clsx";
import { Fragment } from "react";

/**
 * Whatever a page streams in goes inside a fragment, never straight into an HTML element.
 * React retries the parent of a child that is still on its way. Retrying an element loses its
 * place in the page and redraws everything (error 418). A fragment can be retried safely.
 */
export const Streamed = ({ children }: { children: React.ReactNode }) => <Fragment key="streamed">{children}</Fragment>;

/** The outer box of a page. */
export const PageWrap = ({ className, children }: { className?: string; children: React.ReactNode }) => (
  <div className={clsx("wrap pb-20", className)}>
    <Streamed>{children}</Streamed>
  </div>
);
