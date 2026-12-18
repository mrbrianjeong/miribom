"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2Icon } from "lucide-react";

import { deleteSelfFortune } from "@/app/fortune/actions";
import { clearJourneyProgress } from "@/components/quest/journey/use-journey";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

// The old village collection, kept only so deleting a record also clears it.
const VILLAGE_STORAGE_KEY = "miribom:village:v1";

export function DeleteHistoryButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function onDelete() {
    setError("");
    startTransition(async () => {
      const result = await deleteSelfFortune();
      if (!result.ok) {
        setError("삭제하지 못했어요. 잠시 뒤에 다시 시도해 주세요.");
        return;
      }
      try {
        window.localStorage.removeItem(VILLAGE_STORAGE_KEY);
        clearJourneyProgress();
      } catch {
        // Storage may be unavailable; the saved input is already gone.
      }
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="ghost" size="icon" aria-label="이 운세 기록 삭제" />}>
        <Trash2Icon aria-hidden />
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>이 운세 기록을 삭제할까요?</DialogTitle>
          <DialogDescription>
            저장된 내 생년월일 정보와 모아 둔 카드 진행이 지워지고, 되돌릴 수 없어요. 언제든 새로 입력해서 다시 볼 수 있어요.
          </DialogDescription>
        </DialogHeader>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>취소</DialogClose>
          <Button variant="destructive" onClick={onDelete} disabled={pending}>
            {pending ? "삭제하는 중" : "삭제"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
