import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@wedding/ui/components/alert-dialog";
import { Button } from "@wedding/ui/components/button";
import { FieldError } from "@wedding/ui/components/field";
import { useRef, useState, type ReactNode } from "react";

export function ConfirmChange({
  open,
  onOpenChange,
  title,
  description,
  dismiss,
  confirm,
  pending,
  failure,
  run,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: ReactNode;
  dismiss: string;
  confirm: string;
  pending: string;
  failure: string;
  run: () => Promise<void>;
}) {
  const [running, setRunning] = useState(false);
  const [failed, setFailed] = useState(false);

  const submit = async () => {
    setRunning(true);
    setFailed(false);
    try {
      await run();
    } catch {
      setFailed(true);
    } finally {
      setRunning(false);
    }
  };

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (running) return;
        if (!next) setFailed(false);
        onOpenChange(next);
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {failed && <FieldError>{failure}</FieldError>}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={running}>{dismiss}</AlertDialogCancel>
          <Button variant="destructive" disabled={running} onClick={() => void submit()}>
            {running ? pending : confirm}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function useOncePerConfirmation<T>(make: () => Promise<T>) {
  const pending = useRef<Promise<T> | undefined>(undefined);
  const forget = () => {
    pending.current = undefined;
  };
  const get = () =>
    (pending.current ??= make().catch((error: unknown) => {
      forget();
      throw error;
    }));
  return { get, forget };
}
