// Client-side file uploads via Cloudinary's unsigned upload API — this
// fully replaces Firebase Storage. "Unsigned" means no API secret is ever
// shipped to the browser: Cloudinary enforces restrictions (folder, format,
// size) via the upload preset you configure in its dashboard, not via a
// signature computed here.
//
// Setup (see README): Cloudinary Console -> Settings -> Upload -> Add
// upload preset -> Signing Mode: Unsigned. Put its name in
// NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET and your cloud name in
// NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME.

export interface CloudinaryUploadResult {
  url: string; // secure_url — use this as the stored photoURL
  publicId: string; // needed later to delete the asset
  width: number;
  height: number;
}

function getCloudinaryConfig() {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
  if (!cloudName || !uploadPreset) {
    throw new Error(
      "Cloudinary is not configured. Set NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME and NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET in .env.local."
    );
  }
  return { cloudName, uploadPreset };
}

/**
 * Uploads a single image file to Cloudinary and returns its public URL.
 * Used for student profile / face-enrollment photos.
 */
export async function uploadToCloudinary(file: File, folder = "rostr/student-photos"): Promise<CloudinaryUploadResult> {
  const { cloudName, uploadPreset } = getCloudinaryConfig();

  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", uploadPreset);
  formData.append("folder", folder);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: "POST",
    body: formData
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body?.error?.message || `Cloudinary upload failed (${res.status}).`);
  }

  const data = await res.json();
  return {
    url: data.secure_url,
    publicId: data.public_id,
    width: data.width,
    height: data.height
  };
}

/**
 * Deletes a Cloudinary asset by public id. Deletion requires a signed
 * request (the API secret can't be exposed to the browser), so this calls
 * our own server route — see src/app/api/cloudinary/delete/route.ts.
 */
export async function deleteFromCloudinary(publicId: string): Promise<void> {
  const res = await fetch("/api/cloudinary/delete", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ publicId })
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body?.error || `Failed to delete Cloudinary asset (${res.status}).`);
  }
}
