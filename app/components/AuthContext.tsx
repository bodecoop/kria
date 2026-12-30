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
    profile: Profile | null;
    saveProfile: (changes: ProfileChanges) => Promise<string | null>;
}

interface Profile {
    id: string;
    username: string | null;
    display_name: string | null;
    avatar_path: string | null;
}

interface ProfileChanges {
    username: string;
    display_name: string;
    bio: string | null;
    is_public: boolean;
    avatar_path?: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({children} : {children: React.ReactNode}) => {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const [savedProfile, setSavedProfile] = useState<Profile | null>(null);
    const userId = user?.id;
    const profile = savedProfile?.id === userId ? savedProfile : null;

    useEffect(() => {
        if (!userId) return;
        let ignore = false;
        createClient().from("profiles").select("id, username, display_name, avatar_path").eq("id", userId).single()
            .then(({data}) => { if (!ignore) setSavedProfile(data); });
        return () => { ignore = true; };
    }, [userId]);

    const saveProfile = async (changes: ProfileChanges) => {
        if (!userId) return "You need to be logged in.";
        const { data, error } = await createClient().from("profiles").update(changes).eq("id", userId).select("id, username, display_name, avatar_path").single();
        if (error?.code === "23505") return "Username is already taken.";
        if (error) return error.message;
        setSavedProfile(data);
        return null;
    }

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
        <AuthContext.Provider value={{ user, loading, signUp, login, signOut, profile, saveProfile }}>
            {children}
        </AuthContext.Provider>
    )
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) throw new Error("useAuth must be used inside AuthProvider");
    return context;
}