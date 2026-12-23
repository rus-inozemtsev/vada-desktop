import { Dialog } from "@/components/Dialog";
import type { Texts } from "@/lib/messages";

/** Properties of the question. */
interface ConfirmDialogProps {
  question: string;
  texts: Texts;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

/** Question before a deletion. */
export function ConfirmDialog({
  question,
  texts,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  return (
    <Dialog
      title={texts.remove}
      submitLabel={texts.remove}
      texts={texts}
      onSubmit={onConfirm}
      onClose={onClose}
    >
      <p>{question}</p>
    </Dialog>
  );
}
