import { FiCheck } from "react-icons/fi";
import AttachmentButton from "../../attachments/components/AttachmentButton";
import type { ChatMessage } from "../types/messages.types";
export default function MessageBubble({ message, guestToken }: {
  message: ChatMessage;
  guestToken?: string | undefined;
}) {
  const system = message.senderType === "SYSTEM";
  const label = system ? "Система" : message.isMine ? "Вы" : message.senderType === "AUTHOR" ? "Автор" : "Психолог";
  const time = new Date(message.createdAt).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
  return (<article
    className={`nl-chat-message ${system ? "nl-chat-system" : message.isMine ? "nl-chat-mine" : ""}`}
    data-message-id={message.id}
  >
    <div className="nl-chat-bubble">
      <span className="nl-chat-sender">
        {label}
      </span>
      {message.body && <p>
        {message.body}
      </p>}
      {message.attachments.map((file) => (<AttachmentButton
        key={file.id}
        ticketId={message.ticketId}
        file={file}
        guestToken={guestToken}
      />))}
      <div className="nl-chat-time">
        <time dateTime={message.createdAt} title={new Date(message.createdAt).toLocaleString("ru-RU")}>
          {time}
        </time>
        {message.isMine && (<span
          className={message.readByOther ? "nl-chat-read" : ""}
          aria-label={message.readByOther ? "Прочитано" : "Отправлено"}
        >
          <FiCheck />
          {message.readByOther && <FiCheck />}
        </span>)}
      </div>
    </div>
  </article>);
}
