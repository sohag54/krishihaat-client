interface ImgBBResponse {
  success: boolean;
  data?: {
    url: string;
    display_url: string;
  };
  error?: {
    message?: string;
  };
}

/**
 * Uploads an image file to ImgBB and returns the hosted image URL.
 */
export async function uploadImageToImgBB(file: File): Promise<string> {
  const apiKey = process.env.NEXT_PUBLIC_IMGBB_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("ImgBB API key is not configured (NEXT_PUBLIC_IMGBB_API_KEY).");
  }

  const formData = new FormData();
  formData.append("image", file);

  const response = await fetch(`https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`, {
    method: "POST",
    body: formData,
  });

  const payload = (await response.json()) as ImgBBResponse;

  if (!response.ok || !payload.success || !payload.data?.display_url) {
    throw new Error(payload.error?.message || "Failed to upload image to ImgBB.");
  }

  return payload.data.display_url;
}
