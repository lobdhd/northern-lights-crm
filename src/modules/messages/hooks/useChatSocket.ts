import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { io, type Socket } from "socket.io-client";
import { getSession, refreshSession, subscribeSession } from "../../../shared/api/http";
import { messagesApi } from "../api/messages.api";
import type { JoinResult, MessageInput, SendResult, SocketAck } from "../types/messages.types";
export class ChatSocketError extends Error {
  constructor(public code: string, message: string) {
    super(message);
  }
}
type Callbacks = {
  changed: () => void;
  ticketChanged: () => void;
  revoked: () => void;
};
const AUTH_ERRORS = ["INVALID_SESSION", "UNAUTHORIZED", "INVALID_TOKEN", "INVALID_ANONYMOUS_SESSION"];
export function useChatSocket(ticketId: string, callbacks: Callbacks, enabled: boolean, guestToken?: string) {
  const session = useSyncExternalStore(subscribeSession, getSession, getSession);
  const token = guestToken ?? session?.accessToken;
  const socketRef = useRef<Socket | null>(null);
  const joined = useRef(false);
  const cb = useRef(callbacks);
  const [online, setOnline] = useState(false);
  const [typing, setTyping] = useState(false);
  const remoteTimer = useRef<number | undefined>(undefined);
  const localTimer = useRef<number | undefined>(undefined);
  const lastTyping = useRef(0);
  useEffect(() => {
    cb.current = callbacks;
  }, [callbacks]);
  const stopTyping = useCallback(() => {
    window.clearTimeout(localTimer.current);
    if (lastTyping.current && joined.current && socketRef.current?.connected) {
      socketRef.current.emit("typing:stop", { ticketId });
    }
    lastTyping.current = 0;
  }, [ticketId]);
  const notifyTyping = useCallback(() => {
    const socket = socketRef.current;
    if (!socket?.connected || !joined.current)
      return;
    if (Date.now() - lastTyping.current >= 2000) {
      socket.emit("typing:start", { ticketId });
      lastTyping.current = Date.now();
    }
    window.clearTimeout(localTimer.current);
    localTimer.current = window.setTimeout(stopTyping, 2500);
  }, [ticketId, stopTyping]);
  useEffect(() => {
    if (!token || !enabled)
      return;
    const socket = io({
      path: "/socket.io",
      auth: { token },
      autoConnect: false,
      forceNew: true,
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 8000,
    });
    socketRef.current = socket;
    let live = true;
    let refreshing = false;
    const clearRemote = () => {
      window.clearTimeout(remoteTimer.current);
      if (live)
        setTyping(false);
    };
    const offline = () => {
      joined.current = false;
      if (live)
        setOnline(false);
      clearRemote();
      stopTyping();
    };
    const renew = async () => {
      if (guestToken) {
        if (live)
          cb.current.revoked();
        return;
      }
      if (!live || refreshing || getSession()?.accessToken !== token)
        return;
      refreshing = true;
      try {
        await refreshSession();
      }
      catch {
        // REST polling continues; AuthProvider handles invalid sessions.
      }
      finally {
        refreshing = false;
      }
    };
    const match = (event: {
      ticketId: string;
    }) => live && event.ticketId === ticketId;
    socket.on("connect", () => {
      socket.timeout(8000).emit("ticket:join", { ticketId }, (error: Error | null, ack?: SocketAck<JoinResult>) => {
        if (!live || !socket.connected)
          return;
        if (!error && ack?.success) {
          joined.current = true;
          setOnline(true);
          cb.current.changed();
        }
        else if (ack && !ack.success) {
          if (AUTH_ERRORS.includes(ack.error.code))
            void renew();
          else
            cb.current.changed();
        }
      });
    });
    socket.on("disconnect", offline);
    socket.on("connect_error", (error: Error & {
      data?: {
        code?: string;
      };
    }) => {
      offline();
      if (AUTH_ERRORS.includes(error.data?.code ?? ""))
        void renew();
    });
    socket.on("auth:expired", () => {
      offline();
      void renew();
    });
    socket.on("ticket:access_revoked", (event) => {
      if (!match(event))
        return;
      offline();
      cb.current.revoked();
    });
    socket.on("ticket:updated", (event) => {
      if (!match(event))
        return;
      cb.current.ticketChanged();
      cb.current.changed();
    });
    socket.on("message:new", (event) => {
      if (match(event))
        cb.current.changed();
    });
    socket.on("message:read", (event) => {
      if (match(event))
        cb.current.changed();
    });
    socket.on("typing:start", (event) => {
      if (!match(event))
        return;
      setTyping(true);
      window.clearTimeout(remoteTimer.current);
      remoteTimer.current = window.setTimeout(clearRemote, 4000);
    });
    socket.on("typing:stop", (event) => {
      if (match(event))
        clearRemote();
    });
    socket.connect();
    return () => {
      live = false;
      stopTyping();
      joined.current = false;
      socketRef.current = null;
      window.clearTimeout(remoteTimer.current);
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, [ticketId, token, enabled, stopTyping, guestToken]);
  const send = useCallback(async (input: MessageInput, signal: AbortSignal): Promise<SendResult> => {
    const socket = socketRef.current;
    const actor = guestToken ?? getSession()?.user.id;
    if (!actor || signal.aborted)
      throw new ChatSocketError("SESSION_CHANGED", "Сессия изменилась");
    if (socket?.connected && joined.current) {
      const ack = await new Promise<SocketAck<SendResult> | null>((resolve) => {
        socket.timeout(7000).emit("message:send", { ticketId, ...input }, (error: Error | null, result?: SocketAck<SendResult>) => {
          resolve(error ? null : result ?? null);
        });
      });
      if (ack?.success)
        return ack.data;
      if (ack && !ack.success && !["CHAT_NOT_JOINED", ...AUTH_ERRORS].includes(ack.error.code)) {
        throw new ChatSocketError(ack.error.code, ack.error.message);
      }
    }
    // Retry with the same UUID if the server committed before the connection dropped.
    if (signal.aborted || (guestToken ?? getSession()?.user.id) !== actor) {
      throw new ChatSocketError("SESSION_CHANGED", "Сессия изменилась");
    }
    return messagesApi.send(ticketId, input, signal, guestToken);
  }, [ticketId, guestToken]);
  return {
    online: enabled && online && joined.current,
    typing: enabled && typing && joined.current,
    send,
    notifyTyping,
    stopTyping
  };
}
