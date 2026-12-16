import React from 'react'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "./alert-dialog";
import { Spinner } from "./spinner";

type Props = {
  title: string;
  description?: string;
  type?: "default" | "destructive";
  onOpenChange?: (open: boolean) => any;
  onConfirm: () => any;
  disabled?: boolean;
}

export default function ConfirmAlert({ title, description, type = "default", onOpenChange, onConfirm, disabled }: Props) {
  return (
    <AlertDialog defaultOpen onOpenChange={open => {
      if (disabled) return;
      onOpenChange?.(open);
    }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>
            {description}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={disabled}>Cancel</AlertDialogCancel>
          <AlertDialogAction variant={type} disabled={disabled} onClick={onConfirm}>
            {disabled && <Spinner />}
            {disabled ? "Please wait..." : title.split(" ")[0]}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
