import { useRef, useState } from "react";
import { apiError } from "../../api/http";
import { usePeopleInvalidation } from "./usePeople";
// Secrets stay in page-local state, never in mutation cache or persistent storage.
export function usePersonAction() {
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const invalidate = usePeopleInvalidation();
  async function run<T>(
    task: () => Promise<T>,
    success: (result: T) => void,
    message: string,
  ) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await task();
      success(result);
      setNotice(message);
      void invalidate();
    } catch (e) {
      setError(apiError(e).message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  function reset() {
    if (!lock.current) {
      setError("");
      setNotice("");
    }
  }
  return { busy, error, notice, run, reset };
}
