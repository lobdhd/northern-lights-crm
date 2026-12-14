export type MessageSide = "AUTHOR" | "PSYCHOLOGIST";

export interface Attachment {
  id: string;
  fileName: string;
  mimeType: string;
  size: number;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  ticketId: string;
  senderType: MessageSide | "SYSTEM";
  clientMessageId: string | null;
  sequence: number;
  body: string | null;
  createdAt: string;
  attachments: Attachment[];
  isMine: boolean;
  readByMe: boolean;
  readByOther: boolean;
}

export interface MessagePage {
  items: ChatMessage[];
  hasMore: boolean;
  oldestSequence: number | null;
  newestSequence: number | null;
  lastSequence: number;
  canSend: boolean;
}

export interface MessageInput {
  clientMessageId: string;
  body: string;
}

export interface SendResult {
  message: ChatMessage;
  duplicate: boolean;
}

export interface JoinResult {
  ticketId: string;
  side: MessageSide;
  canSend: boolean;
  lastSequence: number;
}

export type SocketAck<T> =
  | { success: true; data: T }
  | { success: false; error: { code: string; message: string } };
