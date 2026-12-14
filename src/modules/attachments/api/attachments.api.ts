import axios from "axios";
import { http, publicHttp, type ApiSuccess } from "../../../shared/api/http";
import type { Attachment, SendResult } from "../../messages/types/messages.types";
export const MAX_ATTACHMENT_SIZE = 5 * 1024 * 1024;
export const ATTACHMENT_ACCEPT = ".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf";
export function validateAttachment(file: File): string | null {
  if (!file.size || file.size > MAX_ATTACHMENT_SIZE) {
    return "Размер файла должен быть от 1 байта до 5 МиБ.";
  }
  if (!/\.(jpe?g|png|webp|pdf)$/i.test(file.name) && !["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(file.type)) {
    return "Разрешены JPG, PNG, WebP и PDF.";
  }
  return null;
}
export async function uploadAttachment(
  ticketId: string,
  file: File,
  body: string,
  clientMessageId: string,
  onProgress: (percent: number) => void,
  signal: AbortSignal,
  token?: string) {
  const form = new FormData();
  form.append("clientMessageId", clientMessageId);
  if (body.trim())
    form.append("body", body.trim());
  form.append("file", file);
  const response = await (token ? publicHttp : http).post<ApiSuccess<SendResult>>(`/tickets/${ticketId}/attachments`, form, {
    signal,
    ...(token ? { headers: { Authorization: `Bearer ${token}` } } : {}),
    timeout: 90000,
    onUploadProgress: (event) => {
      if (event.total)
        onProgress(Math.min(100, Math.round(event.loaded / event.total * 100)));
    },
  });
  return response.data.data;
}
export async function downloadAttachment(ticketId: string, file: Attachment, signal: AbortSignal, token?: string) {
  try {
    const response = await (token ? publicHttp : http).get<Blob>(`/tickets/${ticketId}/attachments/${file.id}`, {
      signal,
      ...(token ? { headers: { Authorization: `Bearer ${token}` } } : {}),
      responseType: "blob",
      timeout: 60000,
    });
    if (signal.aborted)
      return;
    const url = URL.createObjectURL(response.data);
    const link = document.createElement("a");
    link.href = url;
    link.download = file.fileName.replace(/[\\/]/g, "_");
    document.body.appendChild(link);
    try {
      link.click();
    }
    finally {
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 30000);
    }
  }
  catch (error) {
    if (axios.isAxiosError(error) && error.response?.data instanceof Blob) {
      try {
        error.response.data = JSON.parse(await error.response.data.text());
      }
      catch {
        // A non-JSON error is handled by the shared HTTP client.
      }
    }
    throw error;
  }
}
