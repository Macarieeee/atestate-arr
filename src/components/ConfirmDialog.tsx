import { useEffect, useId, useRef } from "react";
import { useUiLanguage } from "../uiLanguage";

export default function ConfirmDialog({ message, onConfirm, onCancel }: {
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const { language } = useUiLanguage();
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return <dialog ref={ref} aria-labelledby={titleId}
    onCancel={(event) => { event.preventDefault(); onCancel(); }}
    className="m-auto w-[90vw] max-w-md rounded-lg bg-white p-6 text-black shadow-xl backdrop:bg-black/50">
    <p id={titleId} className="text-lg">{message}</p>
    <div className="mt-6 flex justify-end gap-3">
      <button type="button" autoFocus onClick={onCancel} className="rounded border px-5 py-2">{language === "en" ? "No" : "Nu"}</button>
      <button type="button" onClick={onConfirm} className="rounded bg-[#0b5fa5] px-5 py-2 text-white">{language === "en" ? "Yes" : "Da"}</button>
    </div>
  </dialog>;
}
