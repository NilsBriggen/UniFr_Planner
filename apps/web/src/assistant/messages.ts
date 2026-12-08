import type { Language } from "../i18n";
import type { AiErrorCode } from "./api";

const en = {
  // Settings section
  settingsTitle: "AI assistant",
  settingsIntro:
    "Use your own API key to let an AI model propose timetable changes. You review every change before it is applied.",
  privacy:
    "Privacy: when you ask the assistant, your current plan and a summary of your study requirements are sent to the provider you choose here. Your key is stored encrypted and is never shown again.",
  provider: "Provider",
  anthropic: "Anthropic",
  openai: "OpenAI-compatible",
  model: "Model",
  modelHelp: "The model name exactly as your provider expects it.",
  fetchModels: "Fetch models",
  fetchingModels: "Loading the provider's models…",
  modelsLoaded: "Models loaded. Choose one from the list.",
  noModels: "The provider returned no models. Enter the model name manually.",
  enterManually: "Enter manually",
  chooseFromList: "Choose from list",
  fetchModelsHelp:
    "Uses the key entered above, or your saved key, to list the available models.",
  baseUrl: "Base URL",
  baseUrlHelp:
    "HTTPS address of the API, for example https://api.example.com/v1",
  apiKey: "API key",
  apiKeyReplace: "New API key",
  apiKeyHelp:
    "The key is checked with a tiny request to the provider before it is saved.",
  keyEnding: "Key ending",
  save: "Save key",
  remove: "Remove key",
  saving: "Checking the key with the provider…",
  saved: "AI assistant settings saved.",
  removed: "API key removed.",
  configured: "Configured",
  notConfigured: "No API key saved yet.",
  loadingSettings: "Loading AI assistant settings…",
  // Assistant page
  title: "Planning assistant",
  eyebrow: "AI assistant",
  intro:
    "Describe what you want for a semester. The assistant proposes changes; nothing changes until you apply the ones you choose.",
  open: "Planning assistant",
  signIn: "Sign in to use the planning assistant.",
  toSettings: "Open settings",
  setup: "Add an API key in settings to use the planning assistant.",
  unavailableServer: "The AI assistant is not available on this server.",
  noPlan: "Create a plan first.",
  semester: "Semester",
  goal: "Your goal",
  goalPlaceholder:
    "For example: keep Friday free and finish the mathematics minor",
  ask: "Ask the assistant",
  asking:
    "The assistant is working on a proposal. This can take up to a minute and a half.",
  cancel: "Cancel request",
  summary: "Proposal",
  operations: "Proposed changes",
  noOperations: "The assistant proposed no changes.",
  include: "Include",
  ops: {
    add: "Add",
    remove: "Remove",
    move: "Move",
    swap: "Swap",
  },
  to: "to",
  replaces: "replaces",
  warnings: "Warnings from the assistant",
  impact: "Impact of the selected changes",
  remainingCredits: "Remaining ECTS",
  missingRequirements: "Open requirements",
  conflicts: "Timetable conflicts",
  hard: "Overlaps",
  travel: "Travel time",
  unavailable: "Busy periods",
  impactUnknown: "The impact could not be calculated for this selection.",
  computing: "Calculating impact…",
  apply: "Apply selected changes",
  applying: "Applying changes…",
  applied: "Changes applied. Use Undo to revert them.",
  applyFailed: "The changes could not be applied. Your plan is unchanged.",
  stale:
    "Your plan changed after you asked. Ask again so the proposal matches your current plan.",
  rerun: "Ask again",
  followUp: "Follow-up",
  followUpPlaceholder: "For example: avoid courses before 10:00",
  send: "Refine proposal",
  you: "You",
  assistant: "Assistant",
  modelUsed: "Model",
  notInCatalogue: "Course not found in the catalogue",
  notOffered: "Course not offered in this semester",
  pinned: "Pinned course cannot be changed",
  missingCourse: "Course is not in your plan",
  duplicate: "Course is already in your plan",
  invalid: "This change does not fit your plan",
  back: "Back to my studies",
  errors: {
    ai_not_configured: "No API key is saved. Add one in settings.",
    provider_auth:
      "The provider rejected the API key. Check the key and try again.",
    invalid_base_url: "The base URL is not a valid HTTPS address.",
    provider_quota:
      "Your provider account has reached its quota or spending limit.",
    provider_timeout:
      "The provider took too long to answer. Try again, perhaps with a shorter goal.",
    provider_error: "The provider returned an error. Try again later.",
    ai_unavailable: "The AI assistant is not available on this server.",
    unauthenticated: "Your session ended. Sign in again.",
    owner:
      "The account changed in another tab. Reload settings before trying again.",
    invalid: "Some input was not accepted. Check the fields and try again.",
    limited: "Too many requests. Wait a moment before trying again.",
    network: "The server could not be reached. Check your connection.",
    unknown: "Something went wrong. Try again.",
  } satisfies Record<AiErrorCode, string>,
};
type Copy = {
  [K in keyof typeof en]: (typeof en)[K] extends string
    ? string
    : { [L in keyof (typeof en)[K]]: string };
};
export const assistantMessages: Record<Language, Copy> = {
  en,
  de: {
    settingsTitle: "KI-Assistent",
    settingsIntro:
      "Mit deinem eigenen API-Schlüssel schlägt ein KI-Modell Änderungen am Stundenplan vor. Du prüfst jede Änderung, bevor sie übernommen wird.",
    privacy:
      "Datenschutz: Wenn du den Assistenten fragst, werden dein aktueller Plan und eine Zusammenfassung deiner Studienanforderungen an den hier gewählten Anbieter gesendet. Dein Schlüssel wird verschlüsselt gespeichert und nie wieder angezeigt.",
    provider: "Anbieter",
    anthropic: "Anthropic",
    openai: "OpenAI-kompatibel",
    model: "Modell",
    modelHelp: "Der Modellname genau so, wie ihn dein Anbieter erwartet.",
    fetchModels: "Modelle abrufen",
    fetchingModels: "Die Modelle des Anbieters werden geladen …",
    modelsLoaded: "Modelle geladen. Wähle eines aus der Liste.",
    noModels:
      "Der Anbieter hat keine Modelle geliefert. Gib den Modellnamen manuell ein.",
    enterManually: "Manuell eingeben",
    chooseFromList: "Aus Liste wählen",
    fetchModelsHelp:
      "Verwendet den oben eingegebenen oder deinen gespeicherten Schlüssel, um die verfügbaren Modelle aufzulisten.",
    baseUrl: "Basis-URL",
    baseUrlHelp:
      "HTTPS-Adresse der API, zum Beispiel https://api.example.com/v1",
    apiKey: "API-Schlüssel",
    apiKeyReplace: "Neuer API-Schlüssel",
    apiKeyHelp:
      "Der Schlüssel wird vor dem Speichern mit einer kleinen Anfrage beim Anbieter geprüft.",
    keyEnding: "Schlüssel endet auf",
    save: "Schlüssel speichern",
    remove: "Schlüssel entfernen",
    saving: "Der Schlüssel wird beim Anbieter geprüft …",
    saved: "Einstellungen des KI-Assistenten gespeichert.",
    removed: "API-Schlüssel entfernt.",
    configured: "Eingerichtet",
    notConfigured: "Noch kein API-Schlüssel gespeichert.",
    loadingSettings: "Einstellungen des KI-Assistenten werden geladen …",
    title: "Planungsassistent",
    eyebrow: "KI-Assistent",
    intro:
      "Beschreibe, was du dir für ein Semester wünschst. Der Assistent schlägt Änderungen vor; nichts ändert sich, bis du die gewünschten übernimmst.",
    open: "Planungsassistent",
    signIn: "Melde dich an, um den Planungsassistenten zu nutzen.",
    toSettings: "Einstellungen öffnen",
    setup:
      "Hinterlege in den Einstellungen einen API-Schlüssel, um den Planungsassistenten zu nutzen.",
    unavailableServer:
      "Der KI-Assistent ist auf diesem Server nicht verfügbar.",
    noPlan: "Erstelle zuerst einen Plan.",
    semester: "Semester",
    goal: "Dein Ziel",
    goalPlaceholder:
      "Zum Beispiel: Freitag freihalten und das Nebenfach Mathematik abschliessen",
    ask: "Assistenten fragen",
    asking:
      "Der Assistent erstellt einen Vorschlag. Das kann bis zu anderthalb Minuten dauern.",
    cancel: "Anfrage abbrechen",
    summary: "Vorschlag",
    operations: "Vorgeschlagene Änderungen",
    noOperations: "Der Assistent hat keine Änderungen vorgeschlagen.",
    include: "Übernehmen",
    ops: {
      add: "Hinzufügen",
      remove: "Entfernen",
      move: "Verschieben",
      swap: "Tauschen",
    },
    to: "nach",
    replaces: "ersetzt",
    warnings: "Hinweise des Assistenten",
    impact: "Auswirkung der ausgewählten Änderungen",
    remainingCredits: "Verbleibende ECTS",
    missingRequirements: "Offene Anforderungen",
    conflicts: "Stundenplankonflikte",
    hard: "Überschneidungen",
    travel: "Wegzeit",
    unavailable: "Belegte Zeiten",
    impactUnknown:
      "Die Auswirkung konnte für diese Auswahl nicht berechnet werden.",
    computing: "Auswirkung wird berechnet …",
    apply: "Ausgewählte Änderungen übernehmen",
    applying: "Änderungen werden übernommen …",
    applied:
      "Änderungen übernommen. Mit Rückgängig machst du sie wieder rückgängig.",
    applyFailed:
      "Die Änderungen konnten nicht übernommen werden. Dein Plan ist unverändert.",
    stale:
      "Dein Plan hat sich seit der Anfrage geändert. Frage erneut, damit der Vorschlag zu deinem aktuellen Plan passt.",
    rerun: "Erneut fragen",
    followUp: "Nachfrage",
    followUpPlaceholder: "Zum Beispiel: keine Kurse vor 10 Uhr",
    send: "Vorschlag verfeinern",
    you: "Du",
    assistant: "Assistent",
    modelUsed: "Modell",
    notInCatalogue: "Kurs nicht im Katalog gefunden",
    notOffered: "Kurs wird in diesem Semester nicht angeboten",
    pinned: "Fixierter Kurs kann nicht geändert werden",
    missingCourse: "Kurs ist nicht in deinem Plan",
    duplicate: "Kurs ist bereits in deinem Plan",
    invalid: "Diese Änderung passt nicht zu deinem Plan",
    back: "Zurück zu meinem Studium",
    errors: {
      ai_not_configured:
        "Kein API-Schlüssel gespeichert. Füge in den Einstellungen einen hinzu.",
      provider_auth:
        "Der Anbieter hat den API-Schlüssel abgelehnt. Prüfe den Schlüssel und versuche es erneut.",
      invalid_base_url: "Die Basis-URL ist keine gültige HTTPS-Adresse.",
      provider_quota:
        "Dein Konto beim Anbieter hat sein Kontingent oder Ausgabenlimit erreicht.",
      provider_timeout:
        "Der Anbieter hat zu lange gebraucht. Versuche es erneut, eventuell mit einem kürzeren Ziel.",
      provider_error:
        "Der Anbieter hat einen Fehler gemeldet. Versuche es später erneut.",
      ai_unavailable: "Der KI-Assistent ist auf diesem Server nicht verfügbar.",
      unauthenticated: "Deine Sitzung ist abgelaufen. Melde dich erneut an.",
      owner:
        "Das Konto wurde in einem anderen Tab gewechselt. Lade die Einstellungen neu, bevor du es erneut versuchst.",
      invalid:
        "Einige Eingaben wurden nicht akzeptiert. Prüfe die Felder und versuche es erneut.",
      limited: "Zu viele Anfragen. Warte einen Moment und versuche es erneut.",
      network:
        "Der Server ist nicht erreichbar. Prüfe deine Internetverbindung.",
      unknown: "Etwas ist schiefgelaufen. Versuche es erneut.",
    },
  },
  fr: {
    settingsTitle: "Assistant IA",
    settingsIntro:
      "Avec votre propre clé API, un modèle d’IA propose des modifications de votre horaire. Vous vérifiez chaque modification avant qu’elle soit appliquée.",
    privacy:
      "Confidentialité : lorsque vous interrogez l’assistant, votre plan actuel et un résumé de vos exigences d’études sont envoyés au fournisseur choisi ici. Votre clé est enregistrée chiffrée et n’est plus jamais affichée.",
    provider: "Fournisseur",
    anthropic: "Anthropic",
    openai: "Compatible OpenAI",
    model: "Modèle",
    modelHelp:
      "Le nom du modèle exactement tel que votre fournisseur l’attend.",
    fetchModels: "Récupérer les modèles",
    fetchingModels: "Chargement des modèles du fournisseur…",
    modelsLoaded: "Modèles chargés. Choisissez-en un dans la liste.",
    noModels:
      "Le fournisseur n’a renvoyé aucun modèle. Saisissez le nom du modèle manuellement.",
    enterManually: "Saisir manuellement",
    chooseFromList: "Choisir dans la liste",
    fetchModelsHelp:
      "Utilise la clé saisie ci-dessus, ou votre clé enregistrée, pour lister les modèles disponibles.",
    baseUrl: "URL de base",
    baseUrlHelp:
      "Adresse HTTPS de l’API, par exemple https://api.example.com/v1",
    apiKey: "Clé API",
    apiKeyReplace: "Nouvelle clé API",
    apiKeyHelp:
      "La clé est vérifiée par une petite requête auprès du fournisseur avant d’être enregistrée.",
    keyEnding: "Clé se terminant par",
    save: "Enregistrer la clé",
    remove: "Supprimer la clé",
    saving: "Vérification de la clé auprès du fournisseur…",
    saved: "Paramètres de l’assistant IA enregistrés.",
    removed: "Clé API supprimée.",
    configured: "Configuré",
    notConfigured: "Aucune clé API enregistrée pour l’instant.",
    loadingSettings: "Chargement des paramètres de l’assistant IA…",
    title: "Assistant de planification",
    eyebrow: "Assistant IA",
    intro:
      "Décrivez ce que vous souhaitez pour un semestre. L’assistant propose des modifications ; rien ne change tant que vous n’appliquez pas celles que vous choisissez.",
    open: "Assistant de planification",
    signIn: "Connectez-vous pour utiliser l’assistant de planification.",
    toSettings: "Ouvrir les paramètres",
    setup:
      "Ajoutez une clé API dans les paramètres pour utiliser l’assistant de planification.",
    unavailableServer: "L’assistant IA n’est pas disponible sur ce serveur.",
    noPlan: "Créez d’abord un plan.",
    semester: "Semestre",
    goal: "Votre objectif",
    goalPlaceholder:
      "Par exemple : garder le vendredi libre et terminer le domaine secondaire en mathématiques",
    ask: "Interroger l’assistant",
    asking:
      "L’assistant prépare une proposition. Cela peut prendre jusqu’à une minute et demie.",
    cancel: "Annuler la requête",
    summary: "Proposition",
    operations: "Modifications proposées",
    noOperations: "L’assistant n’a proposé aucune modification.",
    include: "Inclure",
    ops: {
      add: "Ajouter",
      remove: "Retirer",
      move: "Déplacer",
      swap: "Échanger",
    },
    to: "vers",
    replaces: "remplace",
    warnings: "Avertissements de l’assistant",
    impact: "Effet des modifications sélectionnées",
    remainingCredits: "ECTS restants",
    missingRequirements: "Exigences ouvertes",
    conflicts: "Conflits d’horaire",
    hard: "Chevauchements",
    travel: "Temps de trajet",
    unavailable: "Périodes occupées",
    impactUnknown: "L’effet n’a pas pu être calculé pour cette sélection.",
    computing: "Calcul de l’effet…",
    apply: "Appliquer les modifications sélectionnées",
    applying: "Application des modifications…",
    applied:
      "Modifications appliquées. Utilisez Annuler pour revenir en arrière.",
    applyFailed:
      "Les modifications n’ont pas pu être appliquées. Votre plan est inchangé.",
    stale:
      "Votre plan a changé depuis votre demande. Interrogez à nouveau l’assistant pour que la proposition corresponde à votre plan actuel.",
    rerun: "Demander à nouveau",
    followUp: "Précision",
    followUpPlaceholder: "Par exemple : éviter les cours avant 10 h",
    send: "Affiner la proposition",
    you: "Vous",
    assistant: "Assistant",
    modelUsed: "Modèle",
    notInCatalogue: "Cours introuvable dans le catalogue",
    notOffered: "Cours non proposé ce semestre",
    pinned: "Un cours épinglé ne peut pas être modifié",
    missingCourse: "Le cours ne figure pas dans votre plan",
    duplicate: "Le cours figure déjà dans votre plan",
    invalid: "Cette modification ne correspond pas à votre plan",
    back: "Retour à mes études",
    errors: {
      ai_not_configured:
        "Aucune clé API n’est enregistrée. Ajoutez-en une dans les paramètres.",
      provider_auth:
        "Le fournisseur a refusé la clé API. Vérifiez la clé et réessayez.",
      invalid_base_url: "L’URL de base n’est pas une adresse HTTPS valide.",
      provider_quota:
        "Votre compte chez le fournisseur a atteint son quota ou sa limite de dépenses.",
      provider_timeout:
        "Le fournisseur a mis trop de temps à répondre. Réessayez, éventuellement avec un objectif plus court.",
      provider_error:
        "Le fournisseur a renvoyé une erreur. Réessayez plus tard.",
      ai_unavailable: "L’assistant IA n’est pas disponible sur ce serveur.",
      unauthenticated: "Votre session a expiré. Reconnectez-vous.",
      owner:
        "Le compte a changé dans un autre onglet. Rechargez les paramètres avant de réessayer.",
      invalid:
        "Certaines saisies n’ont pas été acceptées. Vérifiez les champs et réessayez.",
      limited: "Trop de requêtes. Patientez un instant avant de réessayer.",
      network: "Le serveur est injoignable. Vérifiez votre connexion.",
      unknown: "Une erreur s’est produite. Réessayez.",
    },
  },
};
