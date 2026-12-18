"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

import { toast } from "@/components/ui/toast";
import { IS_LIVE_API, googleLogin } from "@/lib/api";
import { useAppStore } from "@/store/useAppStore";

interface GoogleCredentialResponse {
  credential?: string;
}

interface GoogleAccountsId {
  initialize: (config: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
    auto_select?: boolean;
    cancel_on_tap_outside?: boolean;
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: {
      theme?: "outline" | "filled_blue" | "filled_black";
      size?: "large" | "medium" | "small";
      text?: "signin_with" | "signup_with" | "continue_with" | "signin";
      shape?: "rectangular" | "pill" | "circle" | "square";
      width?: number;
      logo_alignment?: "left" | "center";
    }
  ) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsId;
      };
    };
  }
}

const GOOGLE_CLIENT_ID = (
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? ""
).trim();

const GSI_SCRIPT_ID = "bn911-google-gsi-script";

interface GoogleSignInButtonProps {
  mode: "login" | "register";
  referralCode?: string;
}

export function GoogleSignInButton({
  mode,
  referralCode,
}: GoogleSignInButtonProps) {
  const router = useRouter();
  const setUser = useAppStore((state) => state.setUser);
  const syncBalanceFromServer = useAppStore(
    (state) => state.syncBalanceFromServer
  );

  const gsiContainerRef = React.useRef<HTMLDivElement | null>(null);
  const [gsiReady, setGsiReady] = React.useState(false);
  const [loading, setLoading] = React.useState(false);

  const handleIdToken = React.useCallback(
    async (idToken: string) => {
      setLoading(true);
      try {
        const profile = await googleLogin({
          idToken,
          referralCode: referralCode?.trim().toUpperCase() || undefined,
          isAdultConfirmed: true,
        });
        setUser(profile);
        void syncBalanceFromServer().catch(() => undefined);
        toast({
          title: "Welcome to BN911",
          description: `Signed in with Google as ${profile.displayName}.`,
          variant: "success",
        });
        router.push("/");
      } catch (err) {
        toast({
          title: "Google Sign-In Failed",
          description:
            err instanceof Error
              ? err.message
              : "Unable to complete Google Sign-In. Please try again.",
          variant: "danger",
        });
      } finally {
        setLoading(false);
      }
    },
    [referralCode, router, setUser, syncBalanceFromServer]
  );

  React.useEffect(() => {
    if (!IS_LIVE_API || !GOOGLE_CLIENT_ID) return;

    let cancelled = false;

    const initGsi = () => {
      if (cancelled) return;
      const gsi = window.google?.accounts?.id;
      const container = gsiContainerRef.current;
      if (!gsi || !container) return;

      gsi.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: (response) => {
          if (response.credential) {
            void handleIdToken(response.credential);
          } else {
            toast({
              title: "Google Sign-In Cancelled",
              description: "No credential was returned by Google.",
              variant: "danger",
            });
          }
        },
        auto_select: false,
        cancel_on_tap_outside: true,
      });

      container.innerHTML = "";
      gsi.renderButton(container, {
        theme: "outline",
        size: "large",
        text: mode === "register" ? "signup_with" : "continue_with",
        shape: "pill",
        width: 300,
        logo_alignment: "center",
      });
      setGsiReady(true);
    };

    if (window.google?.accounts?.id) {
      initGsi();
      return () => {
        cancelled = true;
      };
    }

    let script = document.getElementById(
      GSI_SCRIPT_ID
    ) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement("script");
      script.id = GSI_SCRIPT_ID;
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }

    const onLoad = () => initGsi();
    script.addEventListener("load", onLoad);

    return () => {
      cancelled = true;
      script?.removeEventListener("load", onLoad);
    };
  }, [handleIdToken, mode]);

  const handleFallbackClick = async () => {
    if (!IS_LIVE_API) {
      await handleIdToken("mock-google-id-token-preview-1234567890");
      return;
    }

    if (!GOOGLE_CLIENT_ID) {
      toast({
        title: "Google Sign-In Setup Required",
        description:
          "Google OAuth client ID is not configured yet. Please sign in with your phone number and password.",
        variant: "info",
      });
      return;
    }

    toast({
      title: "Loading Google Sign-In",
      description: "Please wait a moment and try again.",
      variant: "info",
    });
  };

  return (
    <div className="flex flex-col items-center justify-center gap-2">
      {IS_LIVE_API && GOOGLE_CLIENT_ID ? (
        <div
          ref={gsiContainerRef}
          className={
            gsiReady && !loading
              ? "flex min-h-[44px] w-full items-center justify-center"
              : "hidden"
          }
        />
      ) : null}

      {!gsiReady || loading ? (
        <button
          type="button"
          onClick={() => void handleFallbackClick()}
          disabled={loading}
          aria-label={
            mode === "register"
              ? "Continue with Google"
              : "Sign in with Google"
          }
          className="flex h-11 w-full max-w-[300px] items-center justify-center gap-2.5 rounded-full border border-white/25 bg-white px-5 text-sm font-bold text-slate-800 shadow-lg transition-transform hover:scale-[1.01] active:scale-[0.98] disabled:opacity-65"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-slate-600" aria-hidden="true" />
              <span>Connecting to Google...</span>
            </>
          ) : (
            <>
              <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M21.8 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.5c-.2 1.2-1 2.3-2.1 3v2.5h3.4c2-1.8 3-4.5 3-7.3z"
                />
                <path
                  fill="#34A853"
                  d="M12 22c2.8 0 5.1-.9 6.8-2.5l-3.4-2.5c-.9.6-2.1 1-3.4 1-2.6 0-4.9-1.8-5.7-4.2H2.8v2.6C4.5 19.8 8 22 12 22z"
                />
                <path
                  fill="#FBBC05"
                  d="M6.3 13.8c-.2-.6-.3-1.2-.3-1.8s.1-1.2.3-1.8V7.6H2.8C2.1 9 1.8 10.5 1.8 12s.3 3 1 4.4l3.5-2.6z"
                />
                <path
                  fill="#EA4335"
                  d="M12 6c1.5 0 2.9.5 3.9 1.5l2.9-2.9C17.1 3 14.8 2 12 2 8 2 4.5 4.2 2.8 7.6l3.5 2.6C7.1 7.8 9.4 6 12 6z"
                />
              </svg>
              <span>
                {mode === "register"
                  ? "Continue with Google"
                  : "Sign in with Google"}
              </span>
            </>
          )}
        </button>
      ) : null}
    </div>
  );
}
