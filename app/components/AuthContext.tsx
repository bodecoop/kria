"use client";

import type { AuthError, User } from "@supabase/supabase-js";
import { createContext, useContext, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

interface AuthContextType {
    user: User | null;
    loading: boolean;
    signUp: (email: string, password: string) => Promise<{ error: AuthError | null; needsConfirmation: boolean }>;
    login: (email: string, password: string) => Promise<AuthError | null>;
    signOut: () => Promise<AuthError | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({children} : {children: React.ReactNode}) => {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const supabase = createClient();
        const { data: { subscription } } = supabase.auth.onAuthStateChange(
            (_event, session) => {
                setUser(session?.user ?? null);
                setLoading(false)
            }
        );
        return () => subscription.unsubscribe();
    }, []);

    const login = async (email: string, password: string) => {
        const { error } = await createClient().auth.signInWithPassword({ email, password});
        return error;
    }

    const signUp = async (email: string, password: string) => {
        const { data, error } = await createClient().auth.signUp({ 
            email, 
            password,
            options: { emailRedirectTo: `${window.location.origin}/`},
        });
        return { error, needsConfirmation: !error && !data.session};
    }

    const signOut = async () => {
        const { error } = await createClient().auth.signOut();
        return error;
    }

    return (
        <AuthContext.Provider value={{ user, loading, signUp, login, signOut }}>
            {children}
        </AuthContext.Provider>
    )
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) throw new Error("useAuth must be used inside AuthProvider");
    return context;
}