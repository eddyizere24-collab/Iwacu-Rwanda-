"use client";

import { useState, type ReactNode } from "react";
import { BottomSheet } from "./components/BottomSheet";
import { PrimaryButton, DestructiveButton } from "./components/PrimaryButton";
import { useLang } from "./LangContext";
import { useToast } from "./ToastContext";
import { api } from "./apiClient";
import { positionsForLevel } from "../positions";
import { t } from "../i18n/index";
import type { LeaderLevel, Leader } from "../repo/types";

interface LeaderSheetProps {
  mode: "add" | "edit";
  placeScopeCode: string;
  placeName: string;
  placeLevel: LeaderLevel;
  existingLeader?: Leader;
  onClose: () => void;
  onSaved: () => void;
}

interface FormState {
  positionCode: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  startDate: string;
  officeLocation: string;
  workingHours: string;
  goals: string;
}

function initialForm(props: LeaderSheetProps): FormState {
  const l = props.existingLeader;
  const options = positionsForLevel(props.placeLevel);
  return {
    positionCode: l?.positionCode ?? options[0]?.code ?? "",
    firstName: l?.firstName ?? "",
    lastName: l?.lastName ?? "",
    phone: l?.phone ?? "",
    email: l?.email ?? "",
    startDate: l?.startDate ?? "",
    officeLocation: l?.officeLocation ?? "",
    workingHours: l?.workingHours ?? "",
    goals: l?.goals ?? "",
  };
}

export function LeaderSheet(props: LeaderSheetProps) {
  const { dict } = useLang();
  const { showToast } = useToast();
  const [form, setForm] = useState<FormState>(() => initialForm(props));
  const [moreOpen, setMoreOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [conflict, setConflict] = useState<{ messageRw: string; existingLeaderId: string } | null>(null);

  const positionOptions = positionsForLevel(props.placeLevel);

  function update<K extends keyof FormState>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function submit(replaceLeaderId?: string) {
    setSaving(true);
    setError(null);
    setConflict(null);

    const body = {
      placeScopeCode: props.placeScopeCode,
      positionCode: form.positionCode,
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      phone: form.phone.trim() || undefined,
      email: form.email.trim() || undefined,
      startDate: form.startDate || undefined,
      officeLocation: form.officeLocation.trim() || undefined,
      workingHours: form.workingHours.trim() || undefined,
      goals: form.goals.trim() || undefined,
      replaceLeaderId,
    };

    const result =
      props.mode === "edit" && props.existingLeader
        ? await api.patch(`/leaders/${props.existingLeader.id}`, body)
        : await api.post("/leaders", body);

    setSaving(false);
    if (!result.ok) {
      if (result.error.code === "position_conflict" && result.error.existing_leader_id) {
        setConflict({ messageRw: result.error.message_rw, existingLeaderId: result.error.existing_leader_id });
        return;
      }
      setError(result.error.message_rw);
      return;
    }
    showToast(dict.leaders.savedToast);
    props.onSaved();
    props.onClose();
  }

  async function endTerm() {
    if (!props.existingLeader) return;
    const question = t(dict.leaders.endTermConfirm, {
      name: `${props.existingLeader.firstName} ${props.existingLeader.lastName}`,
    });
    if (typeof window !== "undefined" && !window.confirm(question)) return; // section 9: "destructive actions ask once"
    setSaving(true);
    const result = await api.post(`/leaders/${props.existingLeader.id}/end`);
    setSaving(false);
    if (result.ok) {
      showToast(dict.leaders.endedToast);
      props.onSaved();
      props.onClose();
    } else {
      setError(result.error.message_rw);
    }
  }

  const title = props.mode === "edit" ? dict.leaders.editLeader : dict.leaders.addLeader;

  return (
    <BottomSheet title={title} onClose={props.onClose}>
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <Field label={dict.leaders.fieldPlace}>
          <div className="flex h-11 items-center rounded-xl border border-border bg-black/5 px-3 text-[15px] text-muted-foreground">
            {props.placeName}
          </div>
        </Field>

        <Field label={dict.leaders.fieldPosition}>
          <select
            value={form.positionCode}
            onChange={(e) => update("positionCode", e.target.value)}
            className="h-11 w-full rounded-xl border border-border bg-card px-3 text-[15px] text-foreground"
          >
            {positionOptions.map((p) => (
              <option key={p.code} value={p.code}>
                {dict.positions[p.labelKey]}
              </option>
            ))}
          </select>
        </Field>

        <Field label={dict.leaders.fieldFirstName}>
          <input
            required
            value={form.firstName}
            onChange={(e) => update("firstName", e.target.value)}
            className="h-11 w-full rounded-xl border border-border bg-card px-3 text-[15px] text-foreground"
          />
        </Field>

        <Field label={dict.leaders.fieldLastName}>
          <input
            required
            value={form.lastName}
            onChange={(e) => update("lastName", e.target.value)}
            className="h-11 w-full rounded-xl border border-border bg-card px-3 text-[15px] text-foreground"
          />
        </Field>

        <button
          type="button"
          onClick={() => setMoreOpen((v) => !v)}
          className="h-11 min-h-[44px] text-left text-[13px] font-semibold text-[#20603D]"
        >
          {moreOpen ? "—" : "+"} {dict.leaders.moreFieldsGroup}
        </button>

        {moreOpen && (
          <div className="flex flex-col gap-3">
            <Field label={dict.leaders.fieldPhone}>
              <input
                value={form.phone}
                onChange={(e) => update("phone", e.target.value)}
                placeholder="07X XXX XXXX"
                className="h-11 w-full rounded-xl border border-border bg-card px-3 text-[15px] text-foreground"
              />
            </Field>
            <Field label={dict.leaders.fieldEmail}>
              <input
                type="email"
                value={form.email}
                onChange={(e) => update("email", e.target.value)}
                className="h-11 w-full rounded-xl border border-border bg-card px-3 text-[15px] text-foreground"
              />
            </Field>
            <Field label={dict.leaders.fieldStartDate}>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => update("startDate", e.target.value)}
                className="h-11 w-full rounded-xl border border-border bg-card px-3 text-[15px] text-foreground"
              />
            </Field>
            <Field label={dict.leaders.fieldOfficeLocation}>
              <input
                value={form.officeLocation}
                onChange={(e) => update("officeLocation", e.target.value)}
                className="h-11 w-full rounded-xl border border-border bg-card px-3 text-[15px] text-foreground"
              />
            </Field>
            <Field label={dict.leaders.fieldWorkingHours}>
              <input
                value={form.workingHours}
                onChange={(e) => update("workingHours", e.target.value)}
                className="h-11 w-full rounded-xl border border-border bg-card px-3 text-[15px] text-foreground"
              />
            </Field>
            <Field label={dict.leaders.fieldGoals}>
              <textarea
                value={form.goals}
                onChange={(e) => update("goals", e.target.value)}
                rows={3}
                className="w-full rounded-xl border border-border bg-card p-3 text-[15px] text-foreground"
              />
            </Field>
          </div>
        )}

        {conflict && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
            <p className="mb-2 text-[13px] text-amber-900">{conflict.messageRw}</p>
            <button
              type="button"
              disabled={saving}
              onClick={() => submit(conflict.existingLeaderId)}
              className="h-9 min-h-[36px] rounded-lg bg-amber-900 px-3 text-[13px] font-semibold text-white"
            >
              {dict.leaders.conflictEndAndAdd}
            </button>
          </div>
        )}

        {error && <p className="text-[13px] text-red-600">{error}</p>}

        <PrimaryButton type="submit" disabled={saving || !form.firstName.trim() || !form.lastName.trim()}>
          {dict.common.save}
        </PrimaryButton>

        {props.mode === "edit" && props.existingLeader && (
          <DestructiveButton onClick={endTerm}>{dict.leaders.endTerm}</DestructiveButton>
        )}
      </form>
    </BottomSheet>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[13px] font-semibold text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}
