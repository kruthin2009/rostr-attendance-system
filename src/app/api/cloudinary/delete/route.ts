// Server-only route: deletes a Cloudinary asset by public_id.
//
// This has to run on the server because Cloudinary's destroy endpoint
// requires a *signed* request (HMAC-SHA1 of the params + your API secret),
// and the API secret must never reach the browser. CLOUDINARY_API_KEY and
// CLOUDINARY_API_SECRET (no NEXT_PUBLIC_ prefix) are read here only.
import { NextResponse } from "next/server";
import { createHash } from "crypto";

export async function POST(req: Request) {
  try {
    const { publicId } = await req.json();
    if (!publicId || typeof publicId !== "string") {
      return NextResponse.json({ error: "publicId is required" }, { status: 400 });
    }

    const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!cloudName || !apiKey || !apiSecret) {
      return NextResponse.json(
        { error: "Cloudinary server credentials are not configured (CLOUDINARY_API_KEY / CLOUDINARY_API_SECRET)." },
        { status: 500 }
      );
    }

    const timestamp = Math.floor(Date.now() / 1000);
    // Cloudinary's signature is SHA1 of the sorted param string + api_secret,
    // per https://cloudinary.com/documentation/authentication_signatures
    const paramsToSign = `public_id=${publicId}&timestamp=${timestamp}${apiSecret}`;
    const signature = createHash("sha1").update(paramsToSign).digest("hex");

    const form = new URLSearchParams();
    form.append("public_id", publicId);
    form.append("timestamp", String(timestamp));
    form.append("api_key", apiKey);
    form.append("signature", signature);

    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString()
    });

    const data = await res.json();
    if (data.result !== "ok" && data.result !== "not found") {
      return NextResponse.json({ error: data.result || "Cloudinary deletion failed" }, { status: 502 });
    }

    return NextResponse.json({ result: data.result });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Unexpected error deleting asset" }, { status: 500 });
  }
}
