import { File, UploadResult, UploadType } from "expo-file-system";
import { clearSession, getToken } from "@/auth/session";
import { getApiUrl } from "@/config/env";

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

type RequestOptions = Omit<RequestInit, "body" | "headers"> & {
  body?: unknown;
  headers?: Record<string, string>;
  auth?: boolean;
};

type ErrorBody = {
  message?: string;
  errors?: { errors?: string[] }[];
};

let onUnauthorized: (() => void) | null = null;

export function setUnauthorizedHandler(handler: () => void): void {
  onUnauthorized = handler;
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function errorMessage(status: number, body: unknown): string {
  // Yanıt beklenen biçimde değilse durum koduna göre genel mesaj kullanılır.
  const data = (body ?? {}) as ErrorBody;
  const details = Array.isArray(data.errors) ? data.errors.flatMap((item) => item?.errors ?? []).filter(Boolean) : [];
  if (details.length > 0) {
    return details.join("\n");
  }
  if (data.message) {
    return data.message;
  }
  if (status === 401) {
    return "Bu işlem için giriş gerekli.";
  }
  if (status === 400) {
    return "Gönderilen bilgiler geçersiz.";
  }
  if (status >= 500) {
    return "Sunucu hatası. Lütfen daha sonra tekrar deneyin.";
  }
  return "İstek tamamlanamadı.";
}

async function failRequest(status: number, body: unknown, token: string | null): Promise<never> {
  if (status === 401 && token) {
    await clearSession();
    onUnauthorized?.();
  }
  throw new ApiError(status, errorMessage(status, body));
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, headers, auth = true, ...rest } = options;
  const token = auth ? await getToken() : null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  let response: Response;
  try {
    response = await fetch(`${getApiUrl()}${path}`, {
      ...rest,
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "Sunucuya bağlanılamadı. Ağ bağlantısını ve API adresini kontrol edin.");
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    return failRequest(response.status, await response.json().catch(() => undefined), token);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

const UPLOAD_IDLE_MS = 20000;

/**
 * Fotoğrafı form alanlarıyla birlikte gönderir. onProgress: gönderilen oran (0-1). Gönderim ilerlediği sürece
 * beklenir; 20 saniye hiç ilerlemezse ya da sunucu o sürede yanıt vermezse iptal edilir.
 */
export async function apiUpload<T>(
  path: string,
  uri: string,
  fields: Record<string, string> = {},
  onProgress?: (ratio: number) => void,
): Promise<T> {
  const token = await getToken();
  const controller = new AbortController();
  let timeout = setTimeout(() => controller.abort(), UPLOAD_IDLE_MS);

  let result: UploadResult;
  try {
    result = await new File(uri)
      .createUploadTask(`${getApiUrl()}${path}`, {
        uploadType: UploadType.MULTIPART,
        fieldName: "file",
        parameters: fields,
        headers: {
          Accept: "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        sessionType: "foreground",
        signal: controller.signal,
        onProgress: ({ bytesSent, totalBytes }) => {
          clearTimeout(timeout);
          timeout = setTimeout(() => controller.abort(), UPLOAD_IDLE_MS);
          if (totalBytes > 0) onProgress?.(Math.min(1, bytesSent / totalBytes));
        },
      })
      .uploadAsync();
  } catch (caught) {
    // Geliştirmede asıl hatayı Expo terminaline yaz; zaman aşımını ayrı söyle.
    if (__DEV__) console.warn(`[api] ${path} gönderilemedi:`, caught);
    throw new ApiError(
      0,
      controller.signal.aborted
        ? "Sunucu 20 saniyede yanıt vermedi. Bağlantın yavaş olabilir, tekrar dene."
        : "Sunucuya bağlanılamadı. Ağ bağlantısını ve API adresini kontrol edin.",
    );
  } finally {
    clearTimeout(timeout);
  }

  if (result.status < 200 || result.status >= 300) {
    return failRequest(result.status, parseJson(result.body), token);
  }
  return parseJson(result.body) as T;
}
