import { useState, type ReactNode } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "./alert-dialog";
import { Button, type ButtonProps } from "./button";

type ConfirmationProps = {
  title: ReactNode;
  description?: ReactNode;
  action: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};
export function Confirmation({
  title,
  description,
  action,
  destructive,
  onConfirm,
  onCancel,
}: ConfirmationProps) {
  return (
    <AlertDialog
      open
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {description && (
            <AlertDialogDescription>{description}</AlertDialogDescription>
          )}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            variant={destructive ? "destructive" : "default"}
            size="default"
            onClick={onConfirm}
          >
            {action}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

type ConfirmButtonProps = Omit<ConfirmationProps, "onCancel"> &
  Omit<ButtonProps, "title" | "onClick">;
export function ConfirmButton({
  title,
  description,
  action,
  destructive,
  onConfirm,
  ...button
}: ConfirmButtonProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        variant="outline"
        aria-haspopup="dialog"
        {...button}
        onClick={() => setOpen(true)}
      />
      {open && (
        <Confirmation
          title={title}
          action={action}
          description={description}
          destructive={destructive}
          onCancel={() => setOpen(false)}
          onConfirm={() => {
            setOpen(false);
            if (!button.disabled && !button.busy) onConfirm();
          }}
        />
      )}
    </>
  );
}
