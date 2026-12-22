import { collection, doc, getDoc, getDocs } from "firebase/firestore";
import { getFirebaseDb, isFirebaseConfigured } from "./firebase/client";

export interface Category {
  id: string;
  slug: string;
  title: string;
  description: string;
  parentCategory?: string; // for subcategories, e.g. "t-shirts"
  active: boolean;
}

function mapDoc(id: string, data: Record<string, unknown>): Category {
  return {
    id,
    slug: (data.slug as string) ?? id,
    title: (data.title as string) ?? id,
    description: (data.description as string) ?? "",
    parentCategory: data.parentCategory as string | undefined,
    active: data.active !== false,
  };
}

export async function getCategories(): Promise<Category[]> {
  if (!isFirebaseConfigured) return [];
  try {
    const snap = await getDocs(collection(getFirebaseDb(), "categories"));
    return snap.docs.map((d) => mapDoc(d.id, d.data())).filter((c) => c.active);
  } catch (err) {
    console.error("[categories] getCategories failed:", err);
    return [];
  }
}

export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  if (!isFirebaseConfigured) return null;
  try {
    const snap = await getDoc(doc(getFirebaseDb(), "categories", slug));
    if (!snap.exists()) return null;
    const data = mapDoc(snap.id, snap.data());
    return data.active ? data : null;
  } catch (err) {
    console.error("[categories] getCategoryBySlug failed:", err);
    return null;
  }
}
