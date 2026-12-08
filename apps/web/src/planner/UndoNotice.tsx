import { useEffect, useState } from "react";
import { Button } from "../components";
import type { Language } from "../i18n";
import { usePlans } from "./context";
import { undoLabel, undoMessages } from "./undo-messages";

/** App-wide "Undo <label>" for the latest revision of the active plan. It is
 * shown only while the plan still equals the revision result. */
export default function UndoNotice({ language }: { language: Language }) {
  const t = undoMessages[language];
  const { plan, revision, undo, busy } = usePlans();
  const [dismissed, setDismissed] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<"undone" | "failed" | null>(null);
  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 8000);
    return () => clearTimeout(timer);
  }, [feedback]);
  const key = revision ? JSON.stringify(revision.after) : null;
  const current =
    !!revision && !!plan && key === JSON.stringify(plan) && dismissed !== key;
  if (!current)
    return feedback ? (
      <p
        className="undo-notice"
        role={feedback === "failed" ? "alert" : "status"}
      >
        {t[feedback]}
      </p>
    ) : null;
  const label = undoLabel(language, revision.suggestionId);
  return (
    <div className="undo-notice" role="region" aria-label={t.undo}>
      <Button
        disabled={busy}
        onClick={() =>
          void undo().then((ok) => setFeedback(ok ? "undone" : "failed"))
        }
      >
        {t.undo}: {label}
      </Button>
      <Button
        aria-label={`${t.dismiss}: ${t.undo} ${label}`}
        onClick={() => {
          setDismissed(key);
          setFeedback(null);
        }}
      >
        ×
      </Button>
    </div>
  );
}
