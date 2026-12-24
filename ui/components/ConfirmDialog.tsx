import { Dialog } from "@/components/Dialog";
import type { Texts } from "@/lib/app-messages";

/** Properties of the question. */
interface ConfirmDialogProps {
  title: string;
  text: string;
  texts: Texts;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

/** Question before a deletion. */
export function ConfirmDialog({
  title,
  text,
  texts,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  return (
    <Dialog
      title={title}
      submitLabel={texts.remove}
      isDangerous
      texts={texts}
      onSubmit={onConfirm}
      onClose={onClose}
    >
      <p className="text-muted">{text}</p>
    </Dialog>
  );
}
