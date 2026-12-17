"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { AlertCircleIcon, SparklesIcon } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

import { BIRTH_REGIONS, type FortuneInput, type FortuneResultState } from "./types";
import {
  type CalendarChecks,
  type FortuneInputDraft,
  type FortuneInputErrors,
  MIN_BIRTH_DATE,
  NAME_MAX_LENGTH,
  validateFortuneInput,
} from "./validate-input";

/**
 * Returned by the submit action: an error, a result to show in place
 * (acquaintance, or self when saving failed), or nothing when it redirected.
 */
export type FortuneSubmitResult =
  | { error: string }
  | { state: Extract<FortuneResultState, { status: "ready" }> }
  | void;

type FortuneInputFormProps = {
  /** Today's date (YYYY-MM-DD, KST) from the server, used as the upper bound. */
  today: string;
  /** Server action that calculates and opens the result. */
  onSubmit: (input: FortuneInput) => Promise<FortuneSubmitResult>;
  /** Engine-provided calendar checks (lunar day existence, DST gaps). */
  calendarChecks?: CalendarChecks;
  /** Prefill, e.g. the signed-in user's saved self input. */
  defaultValues?: Partial<FortuneInputDraft>;
  /** Called when the action returns a result to show in place. */
  onResult?: (state: Extract<FortuneResultState, { status: "ready" }>) => void;
};

const EMPTY_DRAFT: FortuneInputDraft = {
  subject: "self",
  name: "",
  calendar: "solar",
  birthDate: "",
  isLeapMonth: false,
  birthTime: "",
  birthTimeUnknown: false,
  gender: "",
  birthRegion: "",
};

const REGION_ITEMS = [
  { label: "선택 안 함 (서울 기준)", value: "" },
  ...BIRTH_REGIONS.map((region) => ({ label: region, value: region })),
];

export function FortuneInputForm({ today, onSubmit, calendarChecks, defaultValues, onResult }: FortuneInputFormProps) {
  const [draft, setDraft] = useState<FortuneInputDraft>({ ...EMPTY_DRAFT, ...defaultValues });
  const [errors, setErrors] = useState<FortuneInputErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  // Counts failed submits, so each one moves the view to the first wrong field.
  const [invalidTick, setInvalidTick] = useState(0);

  useEffect(() => {
    if (invalidTick === 0) return;
    const first = formRef.current?.querySelector<HTMLElement>("[aria-invalid=true]");
    if (!first) return;
    first.scrollIntoView?.({ behavior: "smooth", block: "center" });
    (first.matches("input,button,select,textarea") ? first : first.querySelector<HTMLElement>("button,input") ?? first).focus({ preventScroll: true });
  }, [invalidTick]);

  function update<K extends keyof FortuneInputDraft>(key: K, value: FortuneInputDraft[K]) {
    setDraft((prev) => ({ ...prev, [key]: value }));
    if (key in errors) setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);
    const result = validateFortuneInput(draft, today, calendarChecks);
    if (!result.ok) {
      setErrors(result.errors);
      setInvalidTick((n) => n + 1);
      return;
    }
    setErrors({});
    startTransition(async () => {
      const response = await onSubmit(result.input);
      if (!response) return;
      if ("error" in response) setSubmitError(response.error);
      else onResult?.(response.state);
    });
  }

  const isAcquaintance = draft.subject === "acquaintance";
  const errorMessages = Object.values(errors).filter((m): m is string => Boolean(m));

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate>
      <FieldGroup>
        <FieldSet>
          <FieldLegend variant="label">누구의 운세를 볼까요?</FieldLegend>
          <ToggleGroup
            aria-label="운세 대상"
            variant="outline"
            className="w-full"
            value={[draft.subject]}
            onValueChange={(value) => {
              if (value[0] === "self" || value[0] === "acquaintance") update("subject", value[0]);
            }}
          >
            <ToggleGroupItem value="self" className="flex-1">
              본인
            </ToggleGroupItem>
            <ToggleGroupItem value="acquaintance" className="flex-1">
              지인·가족
            </ToggleGroupItem>
          </ToggleGroup>
          <FieldDescription>
            {isAcquaintance
              ? "지인 정보는 저장하지 않아요. 화면을 떠나면 결과도 남지 않아요."
              : "본인 정보와 결과는 저장되어 다시 들어와도 볼 수 있어요."}
          </FieldDescription>
        </FieldSet>

        <Field data-invalid={Boolean(errors.name) || undefined}>
          <FieldLabel htmlFor="fortune-name">이름</FieldLabel>
          <Input
            id="fortune-name"
            autoComplete={isAcquaintance ? "off" : "name"}
            maxLength={NAME_MAX_LENGTH}
            placeholder="예: 김미리"
            value={draft.name}
            onChange={(e) => update("name", e.target.value)}
            aria-invalid={Boolean(errors.name) || undefined}
          />
          <FieldError>{errors.name}</FieldError>
        </Field>

        <FieldSeparator />

        <FieldSet>
          <FieldLegend variant="label">생년월일</FieldLegend>
          <ToggleGroup
            aria-label="달력 종류"
            variant="outline"
            className="w-full"
            value={[draft.calendar]}
            onValueChange={(value) => {
              if (value[0] === "solar" || value[0] === "lunar") update("calendar", value[0]);
            }}
          >
            <ToggleGroupItem value="solar" className="flex-1">
              양력
            </ToggleGroupItem>
            <ToggleGroupItem value="lunar" className="flex-1">
              음력
            </ToggleGroupItem>
          </ToggleGroup>
          <Field data-invalid={Boolean(errors.birthDate) || undefined}>
            <FieldLabel htmlFor="fortune-birth-date" className="sr-only">
              {draft.calendar === "solar" ? "양력 생년월일" : "음력 생년월일"}
            </FieldLabel>
            <Input
              id="fortune-birth-date"
              type="date"
              min={MIN_BIRTH_DATE}
              max={today}
              value={draft.birthDate}
              onChange={(e) => update("birthDate", e.target.value)}
              aria-invalid={Boolean(errors.birthDate) || undefined}
            />
            <FieldError>{errors.birthDate}</FieldError>
          </Field>
          {draft.calendar === "lunar" && (
            <Field orientation="horizontal">
              <Checkbox
                id="fortune-leap-month"
                checked={draft.isLeapMonth}
                onCheckedChange={(checked) => update("isLeapMonth", checked)}
              />
              <FieldLabel htmlFor="fortune-leap-month" className="font-normal">
                윤달이에요
              </FieldLabel>
            </Field>
          )}
        </FieldSet>

        <FieldSet>
          <FieldLegend variant="label">태어난 시간</FieldLegend>
          <Field data-invalid={Boolean(errors.birthTime) || undefined}>
            <FieldLabel htmlFor="fortune-birth-time" className="sr-only">
              태어난 시각
            </FieldLabel>
            <Input
              id="fortune-birth-time"
              type="time"
              value={draft.birthTime}
              disabled={draft.birthTimeUnknown}
              onChange={(e) => update("birthTime", e.target.value)}
              aria-invalid={Boolean(errors.birthTime) || undefined}
            />
            <FieldError>{errors.birthTime}</FieldError>
          </Field>
          <Field orientation="horizontal">
            <Checkbox
              id="fortune-birth-time-unknown"
              checked={draft.birthTimeUnknown}
              onCheckedChange={(checked) => {
                setDraft((prev) => ({ ...prev, birthTimeUnknown: checked, birthTime: checked ? "" : prev.birthTime }));
                setErrors((prev) => ({ ...prev, birthTime: undefined }));
              }}
            />
            <FieldLabel htmlFor="fortune-birth-time-unknown" className="font-normal">
              모름
            </FieldLabel>
          </Field>
          <FieldDescription>시간을 모르면 시주 없이 세 기둥으로 풀이해요.</FieldDescription>
        </FieldSet>

        <FieldSet data-invalid={Boolean(errors.gender) || undefined}>
          <FieldLegend variant="label">성별</FieldLegend>
          <ToggleGroup
            aria-label="성별"
            variant="outline"
            className="w-full rounded-md aria-invalid:ring-2 aria-invalid:ring-destructive/60"
            value={draft.gender ? [draft.gender] : []}
            onValueChange={(value) => update("gender", value[0] === "남" || value[0] === "여" ? value[0] : "")}
            aria-invalid={Boolean(errors.gender) || undefined}
          >
            <ToggleGroupItem value="남" className="flex-1">
              남
            </ToggleGroupItem>
            <ToggleGroupItem value="여" className="flex-1">
              여
            </ToggleGroupItem>
          </ToggleGroup>
          <FieldDescription>대운이 흐르는 방향을 계산할 때만 써요.</FieldDescription>
          <FieldError>{errors.gender}</FieldError>
        </FieldSet>

        <Field>
          <FieldLabel htmlFor="fortune-birth-region">출생지 (선택)</FieldLabel>
          <Select
            items={REGION_ITEMS}
            value={draft.birthRegion}
            onValueChange={(value) => update("birthRegion", (value ?? "") as FortuneInputDraft["birthRegion"])}
          >
            <SelectTrigger id="fortune-birth-region" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {REGION_ITEMS.map((item) => (
                  <SelectItem key={item.value || "none"} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <FieldDescription>출생지 경도로 태어난 시각을 보정해요. 해외 출생이면 비워 두세요.</FieldDescription>
        </Field>

        {errorMessages.length > 0 && (
          <Alert variant="destructive" role="alert">
            <AlertCircleIcon />
            <AlertTitle>입력을 확인해 주세요</AlertTitle>
            <AlertDescription>
              <ul className="flex flex-col gap-0.5">
                {errorMessages.map((message) => (
                  <li key={message}>{message}</li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        )}

        {submitError && (
          <Alert variant="destructive">
            <AlertCircleIcon />
            <AlertTitle>운세를 계산하지 못했어요</AlertTitle>
            <AlertDescription>{submitError}</AlertDescription>
          </Alert>
        )}

        <Field>
          <Button type="submit" size="lg" disabled={isPending}>
            {isPending ? <Spinner data-icon="inline-start" role="presentation" aria-hidden /> : <SparklesIcon data-icon="inline-start" />}
            {isPending ? "계산하고 있어요" : "2027년 운세 보기"}
          </Button>
        </Field>
      </FieldGroup>
    </form>
  );
}
