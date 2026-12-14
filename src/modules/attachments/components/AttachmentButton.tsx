import { useEffect, useRef, useState } from "react";
import { FiDownload, FiFile } from "react-icons/fi";
import { apiError } from "../../../shared/api/http";
import type { Attachment } from "../../messages/types/messages.types";
import { downloadAttachment } from "../api/attachments.api";
export default function AttachmentButton({ ticketId, file, guestToken }: {
  ticketId: string;
  file: Attachment;
  guestToken?: string | undefined;
}) {
  const controller = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => () => controller.current?.abort(), []);
  async function download() {
    if (controller.current)
      return;
    const task = new AbortController();
    controller.current = task;
    setBusy(true);
    setError("");
    try {
      await downloadAttachment(ticketId, file, task.signal, guestToken);
    }
    catch (error) {
      if (!task.signal.aborted)
        setError(apiError(error).message);
    }
    finally {
      if (controller.current === task) {
        controller.current = null;
        if (!task.signal.aborted)
          setBusy(false);
      }
    }
  }
  const size = file.size >= 1024 * 1024
    ? `${(file.size / (1024 * 1024)).toFixed(1)} МиБ`
    : `${Math.max(1, Math.ceil(file.size / 1024))} КиБ`;
  return (<div className="nl-chat-file-wrap">
    <button
      type="button"
      className="nl-chat-file"
      disabled={busy}
      onClick={() => void download()}
    >
      <FiFile aria-hidden="true" />
      <span>
        <strong>
          {file.fileName}
        </strong>
        <small>
          {size}
        </small>
      </span>
      <FiDownload aria-label={busy ? "Загрузка" : "Скачать"} />
    </button>
    {error && <small role="alert">
      {error}
    </small>}
  </div>);
}
