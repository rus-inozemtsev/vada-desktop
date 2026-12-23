/**
 * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog
 * @see https://react.dev/reference/react/useActionState
 */
import {
  type ReactNode,
  startTransition,
  useActionState,
  useEffect,
  useRef,
} from "react";
import { errorText, type Texts } from "@/lib/messages";
import { PRIMARY_BUTTON, TEXT_BUTTON } from "@/lib/styles";

/** Properties of the dialog. */
interface DialogProps {
  title: string;
  /** Text of the main button. Without it the button says that the form is saved. */
  submitLabel?: string;
  texts: Texts;
  onSubmit: (data: FormData) => Promise<void>;
  onClose: () => void;
  children: ReactNode;
}

/** Modal form that closes after a successful submission and shows an error otherwise. */
export function Dialog({
  title,
  submitLabel,
  texts,
  onSubmit,
  onClose,
  children,
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const [error, submit, isPending] = useActionState<string | null, FormData>(
    async (_previous, data) => {
      try {
        await onSubmit(data);
        ref.current?.close();
        return null;
      } catch (cause) {
        return errorText(texts, String(cause));
      }
    },
    null,
  );

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-label={title}
      className="m-auto w-full max-w-md rounded-2xl bg-background p-6 text-foreground backdrop:bg-foreground/30"
    >
      <form
        className="flex flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          startTransition(() => submit(data));
        }}
      >
        <h2 className="text-xl font-semibold">{title}</h2>
        {children}
        {error && (
          <p role="alert" className="text-danger">
            {error}
          </p>
        )}
        <div className="flex items-center gap-5">
          <button
            tabIndex={0}
            type="submit"
            disabled={isPending}
            className={PRIMARY_BUTTON}
          >
            {submitLabel ?? texts.save}
          </button>
          <button
            tabIndex={0}
            type="button"
            onClick={() => ref.current?.close()}
            className={TEXT_BUTTON}
          >
            {texts.cancel}
          </button>
        </div>
      </form>
    </dialog>
  );
}
