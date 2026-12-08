import { useEffect, useState } from "react";
import { Button } from "../components";
import type { Language } from "../i18n";
import { useAccount } from "./AccountProvider";
import {
  AiError,
  anthropicModels,
  getAiSettings,
  removeAiSettings,
  saveAiSettings,
  type AiProvider,
  type AiSettings as Settings,
} from "../assistant/api";
import { assistantMessages } from "../assistant/messages";

/** Bring-your-own-key settings; rendered only for signed-in accounts and only
 * when the server can encrypt keys (`available`). */
export default function AiSettings({ language }: { language: Language }) {
  const t = assistantMessages[language];
  const { identity } = useAccount();
  const owner = identity?.accountId ?? null;
  const [settings, setSettings] = useState<Settings | null>(null);
  const [provider, setProvider] = useState<AiProvider>("anthropic");
  const [model, setModel] = useState<string>(anthropicModels[0]);
  const [baseUrl, setBaseUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<
    { kind: "saved" | "removed" } | { kind: "error"; message: string } | null
  >(null);
  useEffect(() => {
    setSettings(null);
    if (!owner) return;
    let active = true;
    void getAiSettings(owner)
      .then((value) => {
        if (!active) return;
        setSettings(value);
        if (value.provider) setProvider(value.provider);
        if (value.model) setModel(value.model);
        setBaseUrl(value.base_url ?? "");
      })
      .catch(() => {
        /* The section stays hidden when the server cannot answer. */
      });
    return () => {
      active = false;
    };
  }, [owner]);
  if (!owner || !settings?.available) return null;
  const fail = (error: unknown) =>
    setNotice({
      kind: "error",
      message: t.errors[error instanceof AiError ? error.code : "unknown"],
    });
  const describedBy = "ai-privacy ai-key-help";
  return (
    <section className="ai-settings" aria-labelledby="ai-settings-title">
      <h2 id="ai-settings-title">{t.settingsTitle}</h2>
      <p>{t.settingsIntro}</p>
      <p id="ai-privacy" className="notice">
        {t.privacy}
      </p>
      <p role="status">
        {settings.configured
          ? `${t.configured}: ${settings.provider === "openai_compatible" ? t.openai : t.anthropic} · ${settings.model ?? ""}${
              settings.key_last4
                ? ` · ${t.keyEnding} ••${settings.key_last4}`
                : ""
            }`
          : t.notConfigured}
      </p>
      {notice && (
        <p
          className="notice"
          role={notice.kind === "error" ? "alert" : "status"}
        >
          {notice.kind === "error" ? notice.message : t[notice.kind]}
        </p>
      )}
      <form
        aria-busy={busy}
        onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const key = String(new FormData(form).get("apiKey") ?? "").trim();
          setBusy(true);
          setNotice(null);
          void saveAiSettings(owner, {
            provider,
            model: model.trim(),
            base_url:
              provider === "openai_compatible" ? baseUrl.trim() || null : null,
            api_key: key,
          })
            .then((value) => {
              setSettings(value);
              form.reset();
              setNotice({ kind: "saved" });
            })
            .catch(fail)
            .finally(() => setBusy(false));
        }}
      >
        <label>
          {t.provider}
          <select
            value={provider}
            onChange={(event) => {
              const next = event.target.value as AiProvider;
              setProvider(next);
              setModel(next === "anthropic" ? anthropicModels[0] : "");
            }}
          >
            <option value="anthropic">{t.anthropic}</option>
            <option value="openai_compatible">{t.openai}</option>
          </select>
        </label>
        {provider === "anthropic" ? (
          <label>
            {t.model}
            <select value={model} onChange={(e) => setModel(e.target.value)}>
              {anthropicModels.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <>
            <label>
              {t.model}
              <input
                value={model}
                onChange={(e) => setModel(e.target.value)}
                required
                maxLength={100}
                aria-describedby="ai-model-help"
              />
              <small id="ai-model-help">{t.modelHelp}</small>
            </label>
            <label>
              {t.baseUrl}
              <input
                type="url"
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
                required
                pattern="https://.*"
                placeholder="https://"
                aria-describedby="ai-base-help"
              />
              <small id="ai-base-help">{t.baseUrlHelp}</small>
            </label>
          </>
        )}
        <label>
          {settings.configured ? t.apiKeyReplace : t.apiKey}
          <input
            name="apiKey"
            type="password"
            autoComplete="off"
            spellCheck={false}
            minLength={8}
            maxLength={400}
            required
            aria-describedby={describedBy}
          />
          <small id="ai-key-help">{t.apiKeyHelp}</small>
        </label>
        {busy && <p role="status">{t.saving}</p>}
        <div className="actions">
          <Button type="submit" className="primary" disabled={busy}>
            {t.save}
          </Button>
          {settings.configured && (
            <Button
              disabled={busy}
              onClick={() => {
                setBusy(true);
                setNotice(null);
                void removeAiSettings(owner)
                  .then(() => getAiSettings(owner))
                  .then((value) => {
                    setSettings(value);
                    setNotice({ kind: "removed" });
                  })
                  .catch(fail)
                  .finally(() => setBusy(false));
              }}
            >
              {t.remove}
            </Button>
          )}
        </div>
      </form>
    </section>
  );
}
