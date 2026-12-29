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

async function readErrorMessage(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as ErrorBody;
    const details = data.errors?.flatMap((item) => item.errors ?? []).filter(Boolean) ?? [];
    if (details.length > 0) {
      return details.join("\n");
    }
    if (data.message) {
      return data.message;
    }
  } catch {
    // Yanıt JSON değilse durum koduna göre genel mesaj kullanılır.
  }

  if (response.status === 401) {
    return "Bu işlem için giriş gerekli.";
  }
  if (response.status === 400) {
    return "Gönderilen bilgiler geçersiz.";
  }
  if (response.status >= 500) {
    return "Sunucu hatası. Lütfen daha sonra tekrar deneyin.";
  }
  return "İstek tamamlanamadı.";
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
    const message = await readErrorMessage(response);
    if (response.status === 401 && token) {
      await clearSession();
      onUnauthorized?.();
    }
    throw new ApiError(response.status, message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export async function apiFormRequest<T>(path: string, form: FormData, auth = true): Promise<T> {
  const token = auth ? await getToken() : null;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);

  let response: Response;
  try {
    response = await fetch(`${getApiUrl()}${path}`, {
      method: "POST",
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: form,
    });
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

  if (!response.ok) {
    const message = await readErrorMessage(response);
    if (response.status === 401 && token) {
      await clearSession();
      onUnauthorized?.();
    }
    throw new ApiError(response.status, message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
