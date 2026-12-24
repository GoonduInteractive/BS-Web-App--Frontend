import type { IdType } from "@/types/hedera";

export const ID_BACK: Record<IdType, "required" | "optional" | "none"> = {
  nin: "optional",
  passport: "none",
  drivers: "required",
  voters: "required",
};

export const ID_PICTURE_ACCEPT = "image/jpeg,image/png,image/webp";

const MAX_BYTES = 15 * 1024 * 1024;

const LONG_EDGE = 2000;

export class IdPictureError extends Error {}

export async function prepareIdPicture(file: File): Promise<File> {
  if (!ID_PICTURE_ACCEPT.split(",").includes(file.type) || file.size > MAX_BYTES) throw new IdPictureError();

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new IdPictureError();
  }

  const scale = Math.min(1, LONG_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    return file;
  }
  context.fillStyle = "white";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
  if (!blob) return file;
  return new File([blob], `${file.name.replace(/\.[^.]+$/, "") || "id"}.jpg`, { type: "image/jpeg" });
}
