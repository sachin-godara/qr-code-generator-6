import React from "react";
import { AlertTriangle } from "lucide-react";
import { useTranslation } from "@/i18n/useTranslation";

export const ScannabilityAlert = ({ show, message, compact = false }: { show: boolean, message: React.ReactNode, compact?: boolean }) => {
  const { t } = useTranslation();

  if (!show) return null;

  if (compact) {
    return (
      <div className="flex items-center gap-1.5 mt-1.5 text-amber-800">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        <p className="text-xs font-medium leading-snug">
          {message}
        </p>
      </div>
    );
  }

  return (
    <div className="flex items-start bg-amber-50/75 border border-amber-300/80 rounded-md gap-2.5 p-3.5 mt-3 text-amber-950">
      <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden="true" />
      <div className="space-y-0.5">
        <p className="text-xs sm:text-[13px] font-semibold">
          {t("studio.download.scannabilityWarningTitle", {}, "Scan Check")}
        </p>
        <p className="text-xs text-amber-900/90 leading-relaxed">
          {message}
        </p>
      </div>
    </div>
  );
};
