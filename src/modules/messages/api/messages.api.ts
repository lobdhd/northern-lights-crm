import { http, publicHttp, type ApiSuccess } from "../../../shared/api/http";
import type { MessageInput, MessagePage, SendResult } from "../types/messages.types";
function client(token?: string) {
  return token ? publicHttp : http;
}
function authorization(token?: string) {
  return token ? { headers: { Authorization: `Bearer ${token}` } } : {};
}
export const messagesApi = {
  async list(ticketId: string, beforeSequence: number | null, signal?: AbortSignal, token?: string) {
    const response = await client(token).get<ApiSuccess<MessagePage>>(`/tickets/${ticketId}/messages`, {
      ...authorization(token),
      params: { beforeSequence: beforeSequence ?? undefined, limit: 30 },
      ...(signal ? { signal } : {}),
    });
    return response.data.data;
  },
  async send(ticketId: string, input: MessageInput, signal: AbortSignal, token?: string) {
    const response = await client(token).post<ApiSuccess<SendResult>>(`/tickets/${ticketId}/messages`, input, { signal, ...authorization(token) });
    return response.data.data;
  },
  async read(ticketId: string, messageIds: string[], signal: AbortSignal, token?: string) {
    const response = await client(token).post<ApiSuccess<{
      marked: number;
    }>>(`/tickets/${ticketId}/messages/read`, { messageIds }, { signal, ...authorization(token) });
    return response.data.data;
  },
};
