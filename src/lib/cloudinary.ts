export interface UploadedAsset {
  slideNumber: number;
  publicId: string;
  secureUrl: string;
  originalFilename: string;
}

const CLOUDINARY_CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME || "";
const CLOUDINARY_UPLOAD_PRESET = process.env.CLOUDINARY_UPLOAD_PRESET || "";
const CLOUDINARY_API_KEY = process.env.CLOUDINARY_API_KEY || "";
const CLOUDINARY_API_SECRET = process.env.CLOUDINARY_API_SECRET || "";
const CLOUDINARY_FOLDER = process.env.CLOUDINARY_FOLDER || "carouselme";

const requireCloudinaryConfig = () => {
  const hasUnsignedFlow = !!CLOUDINARY_UPLOAD_PRESET;
  const hasSignedFlow = !!CLOUDINARY_API_KEY && !!CLOUDINARY_API_SECRET;

  if (!CLOUDINARY_CLOUD_NAME || (!hasUnsignedFlow && !hasSignedFlow)) {
    throw new Error(
      "Missing Cloudinary config. Set CLOUDINARY_CLOUD_NAME plus either CLOUDINARY_UPLOAD_PRESET or CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET."
    );
  }
};

const sha1Hex = async (message: string) => {
  const data = new TextEncoder().encode(message);
  const hashBuffer = await crypto.subtle.digest("SHA-1", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((byte) => byte.toString(16).padStart(2, "0")).join("");
};

export const getBatchTag = (batchId: string) => `batch:${batchId}`;

export const buildSlideFilename = (batchId: string, index: number) =>
  `${batchId}__slide-${index + 1}.png`;

export const uploadSlideToCloudinary = async ({
  blob,
  batchId,
  slideIndex,
  topicSlug,
}: {
  blob: Blob;
  batchId: string;
  slideIndex: number;
  topicSlug: string;
}): Promise<UploadedAsset> => {
  requireCloudinaryConfig();

  const filename = buildSlideFilename(batchId, slideIndex);
  const basePublicId = filename.replace(/\.png$/i, "");
  const folder = `${CLOUDINARY_FOLDER}/${batchId}`;
  const tags = `carousel,batch:${batchId},topic:${topicSlug}`;
  const formData = new FormData();
  formData.append("file", blob, filename);
  formData.append("folder", folder);
  formData.append("public_id", basePublicId);
  formData.append("overwrite", "true");
  formData.append("tags", tags);

  if (CLOUDINARY_UPLOAD_PRESET) {
    formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
  } else {
    const timestamp = Math.floor(Date.now() / 1000);
    const signaturePayload = `folder=${folder}&overwrite=true&public_id=${basePublicId}&tags=${tags}&timestamp=${timestamp}${CLOUDINARY_API_SECRET}`;
    const signature = await sha1Hex(signaturePayload);
    formData.append("api_key", CLOUDINARY_API_KEY);
    formData.append("timestamp", String(timestamp));
    formData.append("signature", signature);
  }

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
    {
      method: "POST",
      body: formData,
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Cloudinary upload failed: ${errorText}`);
  }

  const data = await response.json();
  return {
    slideNumber: slideIndex + 1,
    publicId: data.public_id,
    secureUrl: data.secure_url,
    originalFilename: filename,
  };
};
