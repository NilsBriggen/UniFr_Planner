import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  AccountFailure,
  accountClient,
  required,
  type Identity,
} from "./session";

type AccountContext = {
  identity: Identity | null;
  signedIn: boolean;
  /** True until the first session check finished, and during rechecks. */
  checking: boolean;
  /** Set when a background recheck found another account (or none). */
  identityChanged: boolean;
  clearIdentityChanged: () => void;
  /** Store public identity fields only (never a recovery code). */
  applyIdentity: (next: Identity | null) => void;
  /** Re-read the session; false when it no longer matches `expected`. */
  revalidate: (expected: string | null) => Promise<boolean>;
  refresh: () => Promise<void>;
  client: ReturnType<typeof accountClient>;
};
const Context = createContext<AccountContext>({
  identity: null,
  signedIn: false,
  checking: false,
  identityChanged: false,
  clearIdentityChanged: () => {},
  applyIdentity: () => {},
  revalidate: async () => true,
  refresh: async () => {},
  client: accountClient(),
});

export function AccountProvider({ children }: { children: ReactNode }) {
  const [identity, setIdentity] = useState<Identity | null>(null);
  const identityRef = useRef<Identity | null>(null);
  const [checking, setChecking] = useState(true);
  const [identityChanged, setIdentityChanged] = useState(false);
  const lock = useRef(false);
  const applyIdentity = useCallback((next: Identity | null) => {
    const current = next
      ? { accountId: next.accountId, username: next.username }
      : null;
    if (
      identityRef.current?.accountId === current?.accountId &&
      identityRef.current?.username === current?.username
    )
      return;
    identityRef.current = current;
    setIdentity(current);
  }, []);
  const revalidate = useCallback(
    async (expected: string | null) => {
      const result = await accountClient().GET("/api/v1/account/session");
      const next = result.response.status === 401 ? null : required(result);
      if (next && !next.accountId) throw new AccountFailure(401);
      applyIdentity(next);
      return (next?.accountId ?? null) === expected;
    },
    [applyIdentity],
  );
  useEffect(() => {
    let active = true;
    void accountClient()
      .GET("/api/v1/account/session")
      .then((result) => {
        if (active && result.data?.accountId) applyIdentity(result.data);
      })
      .catch(() => {
        /* Guests keep planning; the settings page reports failures. */
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [applyIdentity]);
  useEffect(() => {
    const check = () => {
      if (lock.current || document.visibilityState === "hidden") return;
      lock.current = true;
      setChecking(true);
      const expected = identityRef.current?.accountId ?? null;
      void revalidate(expected)
        .then((same) => {
          if (!same) setIdentityChanged(true);
        })
        .catch(() => {
          /* Keep the displayed identity; actions recheck before mutating. */
        })
        .finally(() => {
          lock.current = false;
          setChecking(false);
        });
    };
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, [revalidate]);
  const refresh = useCallback(async () => {
    await revalidate(identityRef.current?.accountId ?? null);
  }, [revalidate]);
  const accountId = identity?.accountId ?? null;
  const client = useMemo(() => accountClient(accountId), [accountId]);
  const value = useMemo(
    () => ({
      identity,
      signedIn: !!identity,
      checking,
      identityChanged,
      clearIdentityChanged: () => setIdentityChanged(false),
      applyIdentity,
      revalidate,
      refresh,
      client,
    }),
    [
      identity,
      checking,
      identityChanged,
      applyIdentity,
      revalidate,
      refresh,
      client,
    ],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
// Kept beside the provider so every consumer shares the context instance.
// eslint-disable-next-line react-refresh/only-export-components
export const useAccount = () => useContext(Context);
