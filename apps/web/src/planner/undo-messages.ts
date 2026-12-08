import type { Language } from "../i18n";

const en = {
  undo: "Undo",
  dismiss: "Dismiss",
  undone: "Change undone.",
  failed: "This change can no longer be undone because the plan changed.",
  labels: {
    ai: "AI proposal",
    suggestion: "suggestion",
    plan: "plan change",
    busy: "busy period removal",
    completed: "record deletion",
    remove: "course removal",
    edit: "change",
  },
};
type Copy = {
  undo: string;
  dismiss: string;
  undone: string;
  failed: string;
  labels: { [K in keyof typeof en.labels]: string };
};
export const undoMessages: Record<Language, Copy> = {
  en,
  de: {
    undo: "Rückgängig",
    dismiss: "Ausblenden",
    undone: "Änderung rückgängig gemacht.",
    failed:
      "Diese Änderung kann nicht mehr rückgängig gemacht werden, weil sich der Plan geändert hat.",
    labels: {
      ai: "KI-Vorschlag",
      suggestion: "Vorschlag",
      plan: "Planänderung",
      busy: "Entfernen der belegten Zeit",
      completed: "Löschen des Eintrags",
      remove: "Entfernen des Kurses",
      edit: "Änderung",
    },
  },
  fr: {
    undo: "Annuler",
    dismiss: "Masquer",
    undone: "Modification annulée.",
    failed:
      "Cette modification ne peut plus être annulée, car le plan a changé.",
    labels: {
      ai: "proposition IA",
      suggestion: "suggestion",
      plan: "modification du plan",
      busy: "suppression de la période occupée",
      completed: "suppression de l’entrée",
      remove: "retrait du cours",
      edit: "modification",
    },
  },
};
export function undoLabel(language: Language, suggestionId: string): string {
  const labels = undoMessages[language].labels;
  if (suggestionId.startsWith("ai:")) return labels.ai;
  if (suggestionId.startsWith("edit:")) {
    const kind = suggestionId.slice(5);
    return kind in labels ? labels[kind as keyof typeof labels] : labels.edit;
  }
  return labels.suggestion;
}
