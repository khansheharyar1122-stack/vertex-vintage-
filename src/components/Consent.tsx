"use client";

import Link from "next/link";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  CONSENT_EVENT,
  readConsent,
  saveConsent,
  type Consent as Choice,
} from "@/lib/analytics";
import { GA_ID, META_PIXEL_ID, TIKTOK_PIXEL_ID, hasTrackers } from "@/lib/tracker-ids";
import { Button } from "./Button";

const OPEN_EVENT = "vertex:cookie-settings";

export function CookieSettingsButton() {
  if (!hasTrackers) return null;
  return (
    <button type="button" className="py-1 hover:text-bone" onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}>
      Cookie settings
    </button>
  );
}

/** Asks before anything that isn't strictly necessary runs. With no tracking
 * ids set there is nothing to ask about, so nothing is shown. */
export function Consent() {
  const [choice, setChoice] = useState<Choice | null>(null);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Choice>({ analytics: false, marketing: false });
  const [detail, setDetail] = useState(false);

  useEffect(() => {
    if (!hasTrackers) return;
    const load = () => {
      const saved = readConsent();
      setChoice(saved);
      setOpen(!saved);
    };
    const reopen = () => {
      setDraft(readConsent() ?? { analytics: false, marketing: false });
      setDetail(true);
      setOpen(true);
    };
    load();
    window.addEventListener(CONSENT_EVENT, load);
    window.addEventListener(OPEN_EVENT, reopen);
    return () => {
      window.removeEventListener(CONSENT_EVENT, load);
      window.removeEventListener(OPEN_EVENT, reopen);
    };
  }, []);

  if (!hasTrackers) return null;
  const wantsMarketing = Boolean(META_PIXEL_ID || TIKTOK_PIXEL_ID);

  return (
    <>
      {choice && <Trackers choice={choice} />}
      {open && (
        <section
          aria-label="Cookie choices"
          className="fixed inset-x-0 bottom-0 z-50 border-t border-on-surface bg-bone p-5 sm:bottom-4 sm:left-4 sm:right-auto sm:max-w-md sm:border"
        >
          <p className="font-display text-lg font-semibold">Cookies</p>
          <p className="mt-1 text-sm">
            We’d like to use cookies to see how the shop is used
            {wantsMarketing ? " and to measure our ads" : ""}. The shop works the same if you say no.{" "}
            <Link href="/privacy#cookies" className="text-link">
              What they do
            </Link>
          </p>
          {detail && (
            <div className="mt-3 flex flex-col text-sm">
              {GA_ID && (
                <label className="flex min-h-11 items-center gap-3">
                  <input type="checkbox" className="h-5 w-5 accent-accent" checked={draft.analytics} onChange={(e) => setDraft({ ...draft, analytics: e.target.checked })} />
                  Analytics (Google Analytics)
                </label>
              )}
              {wantsMarketing && (
                <label className="flex min-h-11 items-center gap-3">
                  <input type="checkbox" className="h-5 w-5 accent-accent" checked={draft.marketing} onChange={(e) => setDraft({ ...draft, marketing: e.target.checked })} />
                  Advertising ({[META_PIXEL_ID && "Meta", TIKTOK_PIXEL_ID && "TikTok"].filter(Boolean).join(", ")})
                </label>
              )}
            </div>
          )}
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Button size="sm" variant="secondary" onClick={() => saveConsent({ analytics: false, marketing: false })}>
              Reject all
            </Button>
            <Button size="sm" variant="secondary" onClick={() => saveConsent({ analytics: true, marketing: true })}>
              Accept all
            </Button>
          </div>
          <button
            type="button"
            className="mt-2 min-h-10 text-sm underline underline-offset-4"
            onClick={() => (detail ? saveConsent(draft) : setDetail(true))}
          >
            {detail ? "Save my choices" : "Choose"}
          </button>
        </section>
      )}
    </>
  );
}

function Trackers({ choice }: { choice: Choice }) {
  const pathname = usePathname();
  const first = useRef(true);

  // GA4 follows in-app navigation itself; the ad pixels need telling.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    window.fbq?.("track", "PageView");
    window.ttq?.page();
  }, [pathname]);

  return (
    <>
      {choice.analytics && GA_ID && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
          <Script id="ga" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};gtag('js',new Date());gtag('config','${GA_ID}',{allow_google_signals:false});`}
          </Script>
        </>
      )}
      {choice.marketing && META_PIXEL_ID && (
        <Script id="meta-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${META_PIXEL_ID}');fbq('track','PageView');`}
        </Script>
      )}
      {choice.marketing && TIKTOK_PIXEL_ID && (
        <Script id="tiktok-pixel" strategy="afterInteractive">
          {`!function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie"];ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.load=function(e){var n="https://analytics.tiktok.com/i18n/pixel/events.js";ttq._i=ttq._i||{};ttq._i[e]=[];ttq._i[e]._u=n;ttq._t=ttq._t||{};ttq._t[e]=+new Date;ttq._o=ttq._o||{};ttq._o[e]={};var o=d.createElement("script");o.type="text/javascript";o.async=!0;o.src=n+"?sdkid="+e+"&lib="+t;var a=d.getElementsByTagName("script")[0];a.parentNode.insertBefore(o,a)};ttq.load('${TIKTOK_PIXEL_ID}');ttq.page();}(window,document,'ttq');`}
        </Script>
      )}
    </>
  );
}
