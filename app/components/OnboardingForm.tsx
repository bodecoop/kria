"use client";

import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { useAuth } from "@/app/components/AuthContext";
import { inputStyles } from "@/app/components/LoginForm";
import { createClient } from "@/lib/supabase/client";

const usernamePattern = "[a-z0-9_]{3,20}";

async function isUsernameTaken(username: string) {
    const { data } = await createClient()
        .from("profiles")
        .select("id")
        .eq("username", username)
        .maybeSingle()
        .throwOnError();
    return data !== null;
}

export default function OnboardingForm() {
    const { user, saveProfile } = useAuth();
    const dialogRef = useRef<HTMLDialogElement>(null);
    const [error, setError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [username, setUsername] = useState("");
    // The last finished check, and which username it was for.
    const [checked, setChecked] = useState<{ username: string; result: "available" | "taken" | "failed" } | null>(null);

    const isValidUsername = new RegExp(`^${usernamePattern}$`).test(username);
    let usernameStatus: "hint" | "checking" | "available" | "taken" | "failed" = "hint";
    if (isValidUsername) usernameStatus = checked?.username === username ? checked.result : "checking";

    // Waits for a pause in typing, so it doesn't send a request for every letter.
    useEffect(() => {
        if (!isValidUsername) return;
        let ignore = false;
        const timer = setTimeout(async () => {
            let result: "available" | "taken" | "failed";
            try {
                result = (await isUsernameTaken(username)) ? "taken" : "available";
            } catch {
                result = "failed";
            }
            if (!ignore) setChecked({ username, result });
        }, 400);
        return () => {
            ignore = true;
            clearTimeout(timer);
        };
    }, [username, isValidUsername]);

    // showModal blocks the page behind the form and keeps keyboard focus inside it.
    useEffect(() => {
        dialogRef.current?.showModal();
    }, []);

    // Returns an error message, or null if everything saved.
    async function submitProfile(formData: FormData) {
        if (!user) return "You need to be logged in.";
        const supabase = createClient();

        // Checked before uploading, so a taken name doesn't leave an unused picture behind.
        try {
            if (await isUsernameTaken(username)) return "Username is already taken.";
        } catch {
            return "Couldn't check that username. Please try again.";
        }

        let avatarPath: string | undefined;
        const avatar = formData.get("avatar");
        if (avatar instanceof File && avatar.size > 0) {
            const path = `${user.id}/${crypto.randomUUID()}`;
            const { error: uploadError } = await supabase.storage.from("avatars").upload(path, avatar);
            if (uploadError) return uploadError.message;
            avatarPath = path;
        }

        return saveProfile({
            username,
            display_name: String(formData.get("display_name")).trim() || username,
            bio: String(formData.get("bio")).trim() || null,
            is_public: formData.get("is_public") === "on",
            avatar_path: avatarPath,
        });
    }

    async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);

        setError(null);
        setSubmitting(true);
        // On success the profile has a username, so OnboardingGate removes this form.
        setError(await submitProfile(formData));
        setSubmitting(false);
    }

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby="onboarding-title"
            // Escape can't skip this step. Some browsers close anyway, so reopen it.
            onCancel={(event) => event.preventDefault()}
            onClose={(event) => event.currentTarget.showModal()}
            className="m-auto w-[calc(100%-2rem)] max-w-100 rounded-default bg-white font-sans text-body leading-5 text-black backdrop:bg-black/50"
        >
            <form method="post" onSubmit={handleSubmit} className="group flex flex-col gap-4 px-4 py-8">
                <h1 id="onboarding-title" className="text-center text-title font-bold leading-6">
                    Set Up Your Profile
                </h1>

                <label className="flex flex-col gap-1">
                    Username
                    <input
                        name="username"
                        value={username}
                        onChange={(event) => setUsername(event.target.value)}
                        autoComplete="off"
                        autoCapitalize="none"
                        pattern={usernamePattern}
                        title="3-20 characters: lowercase letters, numbers and underscores"
                        aria-describedby="username-hint"
                        required
                        className={inputStyles}
                    />
                    <span id="username-hint" aria-live="polite" className="text-small text-neutral-text">
                        {usernameStatus === "hint" && "3-20 lowercase letters, numbers or underscores"}
                        {usernameStatus === "checking" && "Checking…"}
                        {usernameStatus === "available" && <span className="text-green-700">Username available</span>}
                        {usernameStatus === "taken" && <span className="text-primary">Username unavailable, please try another</span>}
                        {usernameStatus === "failed" && "Couldn't check this username right now"}
                    </span>
                </label>

                <label className="flex flex-col gap-1">
                    Display Name (optional)
                    <input
                        name="display_name"
                        maxLength={50}
                        placeholder="Same as username"
                        className={inputStyles}
                    />
                </label>

                <label className="flex flex-col gap-1 max-h-32">
                    Bio (optional)
                    <textarea name="bio" maxLength={300} rows={3} className={inputStyles} />
                </label>

                <label className="flex flex-col gap-1">
                    Profile Picture (optional, up to 2 MB)
                    <input
                        name="avatar"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="w-full cursor-pointer text-small file:mr-4 file:cursor-pointer file:rounded-default file:border file:border-neutral file:px-4 file:py-2"
                    />
                </label>
                <div className="flex flex-col gap-2">
                    <label className="flex cursor-pointer items-center gap-2">
                        <input name="is_public" type="checkbox" className="size-4 accent-primary" />
                        Make my account public
                    </label>
                    <p className="flex text-small">
                        Anyone can follow you without a request and see who you follow and who follows you. You can&apos;t post anonymously. You can change this later.
                    </p>
                </div>

                {error && (
                    <p role="alert" className="text-primary">
                        {error}
                    </p>
                )}

                <button
                    type="submit"
                    disabled={submitting}
                    className="cursor-pointer rounded-default text-white bg-primary py-2 font-bold group-invalid:cursor-not-allowed group-invalid:opacity-50 disabled:cursor-default disabled:opacity-70"
                >
                    {submitting ? "Saving…" : "Continue"}
                </button>
            </form>
        </dialog>
    );
}
