// Vercel serverless function for ASC Virtual Tailor. Cloudfare AI
// Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN in Vercel Project Settings -> Environment Variables.
const recentRequests = new Map();
const MAX_IMAGE_CHARS = 3_200_000;

function reply(res, status, body) {
  res.setHeader("Cache-Control", "no-store");
  res.status(status).json(body);
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return reply(res, 405, { error: "Method not allowed." });
  }

  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const apiToken = process.env.CLOUDFLARE_API_TOKEN;
  if (!accountId || !apiToken) {
    return reply(res, 503, {
      error: "Virtual Tailor is not configured yet. The website owner needs to add CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN in Vercel."
    });
  }

  // Soft per-instance rate limit to discourage accidental repeated generation.
  const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "unknown").split(",")[0].trim();
  const now = Date.now();
  const recent = (recentRequests.get(ip) || []).filter((time) => now - time < 60 * 60 * 1000);
  if (recent.length >= 5) {
    return reply(res, 429, { error: "Too many previews from this connection. Please try again later." });
  }

  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { return reply(res, 400, { error: "Invalid request format." }); }
  }
  const { customerImage, fabricImage, outfitType, designNotes } = body || {};
  const validImage = (image) =>
    image &&
    ["image/jpeg", "image/png", "image/webp"].includes(image.mimeType) &&
    typeof image.data === "string" &&
    image.data.length > 100 &&
    image.data.length <= MAX_IMAGE_CHARS &&
    /^[A-Za-z0-9+/]+={0,2}$/.test(image.data);

  if (!validImage(customerImage) || !validImage(fabricImage)) {
    return reply(res, 400, { error: "Please provide valid customer and fabric photographs. Each image must be under 10 MB before upload." });
  }
  if (typeof outfitType !== "string" || outfitType.length > 100 || typeof designNotes !== "string" || designNotes.length > 900) {
    return reply(res, 400, { error: "Please check the outfit style and design details." });
  }

  const prompt = [
    "Create ONE photorealistic virtual tailoring preview image using the two reference images.",
    "REFERENCE IMAGE 1 is the customer. Preserve this person's identity, face, hairstyle, skin tone, age appearance, body proportions and natural appearance. Do not beautify, replace or alter the person's identity.",
    "REFERENCE IMAGE 2 is the selected fabric reference. Reproduce its visible fabric colour, weave, texture, pattern and motifs as faithfully as possible in the clothing. If the reference includes a model or a garment catalogue page, use it ONLY to understand the fabric and textile details; do not copy that model's identity.",
    `Dress the customer in this outfit: ${outfitType}.`,
    `Design preferences from the customer: ${designNotes || "Use a refined, timeless tailored design appropriate to the selected outfit."}.`,
    "Show a full-length, front-facing fashion photograph with the complete outfit visible, realistic tailoring, natural fabric drape, believable seams and buttons, and a clean understated studio background.",
    "Keep the customer's face clearly recognisable and avoid changing their pose more than needed to show the outfit. Do not add text, watermarks, labels, brand logos or extra people.",
    "This is a design visualisation, not a technical garment pattern or exact fit simulation. Generate the image now."
  ].join("\n");

  try {
    // FLUX.2 [klein] 4B accepts up to four reference images through multipart form data.
    // The browser resizes both references to under 512x512 as required by Cloudflare.
    const form = new FormData();
    form.append("prompt", prompt + "\nUse image 0 as the person to dress. Use image 1 only as the fabric reference. Preserve the person from image 0.");
    form.append("input_image_0", new Blob([Buffer.from(customerImage.data, "base64")], { type: customerImage.mimeType }), "customer.jpg");
    form.append("input_image_1", new Blob([Buffer.from(fabricImage.data, "base64")], { type: fabricImage.mimeType }), "fabric.jpg");
    form.append("width", "768");
    form.append("height", "1024");
    form.append("guidance", "4");

    const response = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/ai/run/@cf/black-forest-labs/flux-2-klein-4b`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${apiToken}` },
        body: form
      }
    );

    if (!response.ok) {
      let detail = "The image service could not complete this request.";
      const contentType = response.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        const result = await response.json().catch(() => null);
        detail = result?.errors?.[0]?.message || result?.message || detail;
      }
      return reply(res, response.status === 429 ? 429 : 502, { error: detail });
    }

    const imageBuffer = Buffer.from(await response.arrayBuffer());
    if (!imageBuffer.length) {
      return reply(res, 502, { error: "Cloudflare returned an empty image. Please try again with clearer photographs." });
    }

    recentRequests.set(ip, [...recent, now]);
    return reply(res, 200, {
      imageBase64: imageBuffer.toString("base64"),
      mimeType: response.headers.get("content-type") || "image/png"
    });
  } catch (error) {
    return reply(res, 500, { error: "A connection error interrupted image generation. Please try again." });
  }
}

export const config = { maxDuration: 60 };
