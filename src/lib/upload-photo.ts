"use client";

import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { getFirebaseStorage } from "@/lib/firebase/client";
import type { ProductImage } from "@/types";

const MAX_EDGE = 2000;

/** Shrinks a phone photo before upload. Redrawing it also drops hidden data
 * such as the GPS position it was taken at. */
async function prepare(file: File): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error(`${file.name} isn’t a photo this browser can open. Use a JPEG, PNG or WebP.`);
  }
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.86));
  if (!blob) throw new Error(`${file.name} couldn’t be processed.`);
  return blob;
}

/** `folder` is "products/{id}" or "site". Storage rules allow admins only. */
export async function uploadPhoto(file: File, folder: string): Promise<ProductImage> {
  const path = `${folder}/${crypto.randomUUID()}.jpg`;
  const target = ref(getFirebaseStorage(), path);
  await uploadBytes(target, await prepare(file), {
    contentType: "image/jpeg",
    cacheControl: "public, max-age=31536000, immutable",
  });
  return { path, url: await getDownloadURL(target) };
}
