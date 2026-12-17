import type { IdType } from "@/types/hedera";

/**
 * Whether the identity check asks for the back of the ID. A passport is its
 * photo page alone; a driver's licence and a voter's card carry details on
 * the back; a NIN may be the card (two sides) or the slip (one), so its back
 * is the player's call.
 */
export const ID_BACK: Record<IdType, "required" | "optional" | "none"> = {
  nin: "optional",
  passport: "none",
  drivers: "required",
  voters: "required",
};

export const ID_PICTURE_ACCEPT = "image/jpeg,image/png,image/webp";

/** Before shrinking: a phone's camera stays well under this. */
const MAX_BYTES = 15 * 1024 * 1024;

/** The long edge after shrinking: the ID's print stays legible, the upload stays small. */
const LONG_EDGE = 2000;

export class IdPictureError extends Error {}

/**
 * Checks a picked picture and redraws it as a JPEG, at most 2000px on its long
 * edge. A phone photo is 3-12 MB and the audience is on metered data; and
 * redrawing drops the photo's metadata, so where it was taken never leaves
 * the phone. Throws `IdPictureError` for a file that isn't a readable image.
 */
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
  // A transparent PNG would turn black as a JPEG.
  context.fillStyle = "white";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
  if (!blob) return file;
  return new File([blob], `${file.name.replace(/\.[^.]+$/, "") || "id"}.jpg`, { type: "image/jpeg" });
}
