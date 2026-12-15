export type ApiResult = {
  ok: boolean;
  message: string;
  data?: Record<string, unknown>;
};

export async function postJson(
  url: string,
  payload: Record<string, unknown>,
): Promise<ApiResult> {
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await response.json()) as Record<string, unknown>;
    return {
      ok: response.ok && data.ok === true,
      message: typeof data.message === "string" ? data.message : "Request failed.",
      data,
    };
  } catch {
    return { ok: false, message: "The server could not be reached. Please try again." };
  }
}

export async function fileToDataUrl(file: File | null | undefined): Promise<string | null> {
  if (!file) return null;
  if (file.size > 2 * 1024 * 1024) return null;
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : null);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}
