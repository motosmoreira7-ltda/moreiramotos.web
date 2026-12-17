import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "./lib/supabase";

export type AppRole = "owner" | "seller";
export type AppCapability = "manage_payment_settings";
export interface Profile {
  id: string;
  display_name: string;
  email: string | null;
  role: AppRole;
  active: boolean;
}

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  role: AppRole | null;
  capabilities: AppCapability[];
  loading: boolean;
  error: string;
  isAuthenticated: boolean;
  isOwner: boolean;
  isSeller: boolean;
  canManagePaymentSettings: boolean;
  signIn: (email: string, password: string) => Promise<{ ok: boolean; message?: string }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>(null!);

function friendlyError(error: unknown) {
  if (error instanceof Error && error.message.includes("Supabase não configurado")) return "Não foi possível conectar ao sistema. Tente novamente.";
  return "Não foi possível conectar ao sistema. Tente novamente.";
}

async function loadProfile(userId: string) {
  if (!supabase) throw new Error("Supabase não configurado");
  const { data, error } = await supabase
    .from("profiles")
    .select("id, display_name, email, role, active")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("PROFILE_NOT_FOUND");
  if (data.role !== "owner" && data.role !== "seller") throw new Error("PROFILE_ROLE_INVALID");
  return data as Profile;
}

async function loadCapabilities(userId: string, role: AppRole) {
  if (role === "owner" || !supabase) return [] as AppCapability[];
  const { data, error } = await supabase
    .from("profile_capabilities")
    .select("capability")
    .eq("profile_id", userId);
  if (error) throw error;
  return (data ?? [])
    .map((row) => row.capability)
    .filter((capability): capability is AppCapability => capability === "manage_payment_settings");
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [capabilities, setCapabilities] = useState<AppCapability[]>([]);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [error, setError] = useState("");
  const userIdRef = useRef<string | null>(null);

  useEffect(() => {
    let mounted = true;
    if (!supabase) {
      return;
    }
    void supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!mounted) return;
      if (sessionError) setError("Não foi possível recuperar sua sessão.");
      setSession(data.session);
      setUser(data.session?.user ?? null);
      userIdRef.current = data.session?.user.id ?? null;
      if (!data.session) setLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;
      const nextUserId = nextSession?.user.id ?? null;
      const identityChanged = userIdRef.current !== nextUserId;
      userIdRef.current = nextUserId;
      setSession(nextSession);
      if (identityChanged || event === "INITIAL_SESSION") setUser(nextSession?.user ?? null);
      if (!nextSession) {
        setProfile(null);
        setCapabilities([]);
        setError("");
        setLoading(false);
      } else if (identityChanged && event !== "INITIAL_SESSION") {
        setLoading(true);
      }
    });
    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    const userId = user?.id;
    if (!userId) {
      return;
    }
    void loadProfile(userId)
      .then(async (nextProfile) => {
        if (!nextProfile.active) throw new Error("PROFILE_INACTIVE");
        const nextCapabilities = await loadCapabilities(userId, nextProfile.role);
        if (!mounted) return;
        setProfile(nextProfile);
        setCapabilities(nextCapabilities);
        setError("");
      })
      .catch((reason: unknown) => {
        if (!mounted) return;
        setProfile(null);
        setCapabilities([]);
        setError(reason instanceof Error && reason.message === "PROFILE_INACTIVE"
          ? "Seu acesso ao painel está desativado."
          : reason instanceof Error && reason.message === "PROFILE_NOT_FOUND"
            ? "Seu perfil comercial não foi encontrado."
            : "Não foi possível carregar seu perfil.");
        void supabase?.auth.signOut();
      })
      .finally(() => mounted && setLoading(false));
    return () => { mounted = false; };
  }, [user?.id]);

  const value = useMemo<AuthContextValue>(() => ({
    session, user, profile, role: profile?.role ?? null, capabilities, loading, error,
    isAuthenticated: Boolean(session && profile?.active),
    isOwner: profile?.role === "owner",
    isSeller: profile?.role === "seller",
    canManagePaymentSettings: profile?.role === "owner" || capabilities.includes("manage_payment_settings"),
    async signIn(email, password) {
      if (!supabase) return { ok: false, message: "Não foi possível conectar ao sistema." };
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (signInError) return { ok: false, message: "E-mail ou senha incorretos." };
      return { ok: true };
    },
    async signOut() {
      if (supabase) await supabase.auth.signOut();
    },
  }), [session, user, profile, capabilities, loading, error]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
export { friendlyError };
