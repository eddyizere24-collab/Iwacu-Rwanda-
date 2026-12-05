"use client";

import { Phone } from "lucide-react";
import { BottomSheet } from "./components/BottomSheet";
import { PrimaryButton, DestructiveButton } from "./components/PrimaryButton";
import { useLang } from "./LangContext";
import { useToast } from "./ToastContext";
import { api } from "./apiClient";
import { getPosition } from "../positions";
import { t } from "../i18n/index";
import type { Leader } from "../repo/types";

export function LeaderProfileSheet({
  leader,
  onClose,
  onEdit,
  onEnded,
}: {
  leader: Leader;
  onClose: () => void;
  onEdit: () => void;
  onEnded: () => void;
}) {
  const { dict } = useLang();
  const { showToast } = useToast();
  const position = getPosition(leader.positionCode);

  async function endTerm() {
    const question = t(dict.leaders.endTermConfirm, { name: `${leader.firstName} ${leader.lastName}` });
    if (typeof window !== "undefined" && !window.confirm(question)) return;
    const result = await api.post(`/leaders/${leader.id}/end`);
    if (result.ok) {
      showToast(dict.leaders.endedToast);
      onEnded();
    }
  }

  return (
    <BottomSheet title={dict.leaders.leaderDetails} onClose={onClose}>
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#20603D]/10 text-[15px] font-semibold text-[#20603D]">
            {leader.firstName[0]}
            {leader.lastName[0]}
          </div>
          <div className="min-w-0">
            <p className="truncate text-[17px] font-semibold text-foreground">
              {leader.firstName} {leader.lastName}
            </p>
            {position && <p className="text-[13px] text-muted-foreground">{dict.positions[position.labelKey]}</p>}
          </div>
        </div>

        {leader.phone && (
          <a
            href={`tel:${leader.phone.replace(/\s/g, "")}`}
            className="flex h-11 min-h-[44px] items-center gap-2 rounded-xl border border-border px-3 text-[15px] text-foreground"
          >
            <Phone size={18} aria-hidden="true" className="text-[#20603D]" />
            {leader.phone}
          </a>
        )}

        {leader.email && <DetailRow label={dict.leaders.fieldEmail} value={leader.email} />}
        {leader.startDate && <DetailRow label={dict.leaders.fieldStartDate} value={leader.startDate} />}
        {leader.officeLocation && <DetailRow label={dict.leaders.fieldOfficeLocation} value={leader.officeLocation} />}
        {leader.workingHours && <DetailRow label={dict.leaders.fieldWorkingHours} value={leader.workingHours} />}
        {leader.goals && <DetailRow label={dict.leaders.fieldGoals} value={leader.goals} />}

        <PrimaryButton onClick={onEdit}>{dict.leaders.editLeader}</PrimaryButton>
        {leader.status === "active" && <DestructiveButton onClick={endTerm}>{dict.leaders.endTerm}</DestructiveButton>}
      </div>
    </BottomSheet>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[13px] font-semibold text-muted-foreground">{label}</p>
      <p className="text-[15px] text-foreground">{value}</p>
    </div>
  );
}
