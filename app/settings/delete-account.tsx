"use client";

import { Trash2 } from "lucide-react";
import { useActionState, useState } from "react";
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader,
  AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLanguage } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/translator";
import { deleteAccount } from "./actions";

/** The same in every language, so the keyboard and the instructions always match. */
const WORD = "DELETE";

export function DeleteAccount() {
  const { t: { settings: { deleteAccount: t }, history: { cancel } } } = useLanguage();
  const [failed, action, deleting] = useActionState(deleteAccount, false);
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  // An earlier failure isn't shown when the dialog is opened again.
  const [tried, setTried] = useState(false);

  function change(next: boolean) {
    if (deleting) return;
    setOpen(next);
    setTyped("");
    setTried(false);
  }

  return (
    <AlertDialog open={open} onOpenChange={change}>
      <AlertDialogTrigger render={<Button variant="ghost" className="mt-2 h-auto min-h-11 w-full text-base whitespace-normal text-destructive hover:text-destructive" />}>
        <Trash2 aria-hidden /> {t.button}
      </AlertDialogTrigger>
      <AlertDialogContent className="max-w-[calc(100%-2rem)]! sm:max-w-md!">
        <form action={action} onSubmit={() => setTried(true)} className="grid gap-4">
          <AlertDialogHeader className="place-items-start text-left">
            <AlertDialogTitle>{t.title}</AlertDialogTitle>
            <AlertDialogDescription>{t.warning}</AlertDialogDescription>
          </AlertDialogHeader>
          <div className="grid gap-1.5">
            <Label htmlFor="confirm-delete">{fill(t.confirm, { word: WORD })}</Label>
            <Input id="confirm-delete" value={typed} onChange={(event) => setTyped(event.target.value)} className="h-11"
              autoComplete="off" autoCapitalize="characters" autoCorrect="off" spellCheck={false} />
          </div>
          {failed && tried && !deleting && <p role="alert" className="text-destructive">{t.failed}</p>}
          <AlertDialogFooter>
            <AlertDialogCancel className="h-11" disabled={deleting}>{cancel}</AlertDialogCancel>
            <Button type="submit" variant="destructive" className="h-11" disabled={deleting || typed.trim() !== WORD}>
              {deleting ? t.deleting : t.button}
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
