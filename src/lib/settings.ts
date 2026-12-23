import { cache } from "react";
import { doc, getDoc } from "firebase/firestore/lite";
import { getFirebaseDb, isFirebaseConfigured, readFailed } from "./firebase/client";
import type { StoreSettings } from "@/types";

// Nothing is invented here: until the owner fills these in from the admin,
// checkout stays closed and unset details are simply not shown.
export const DEFAULT_SETTINGS: StoreSettings = {
  announcement: "",
  announcementHref: "",
  heroImage: null,
  home: null,
  contactEmail: "",
  contactPhone: "",
  instagram: "",
  tiktok: "",
  facebook: "",
  shippingMethods: [],
  freeShippingOverPence: null,
  codEnabled: false,
  codMaxPence: null,
  legalName: "",
  legalAddress: "",
  companyNumber: "",
  vatNumber: "",
};

/** The shop's social pages that have been filled in. */
export const socialLinks = (s: StoreSettings) =>
  (
    [
      { href: s.instagram, label: "Instagram", icon: "instagram" },
      { href: s.tiktok, label: "TikTok", icon: "tiktok" },
      { href: s.facebook, label: "Facebook", icon: "facebook" },
    ] as const
  ).filter((x) => x.href);

/** Read once per page, however many parts of it ask. */
export const getSettings = cache(async (): Promise<StoreSettings> => {
  if (!isFirebaseConfigured) return DEFAULT_SETTINGS;
  try {
    const snap = await getDoc(doc(getFirebaseDb(), "settings", "store"));
    return { ...DEFAULT_SETTINGS, ...(snap.data() as Partial<StoreSettings> | undefined) };
  } catch (err) {
    return readFailed("settings", err, DEFAULT_SETTINGS);
  }
});
