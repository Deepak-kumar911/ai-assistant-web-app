import React, { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { googleAuthApi, getMeApi } from "../api/authApi";
import { instagramCallbackApi } from "../api/integration/instagramIntegrationApi";
import { setToken, setRefreshToken } from "../utils/helperFunction";
import { useDispatch } from "react-redux";
import { setSession } from "../stateManagement/slices/authSlice";
import { toast } from "react-toastify";
import { LoadingState } from "../components/ui";

const OAuthCallback = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [error, setError] = useState(null);
  const [isInstagramFlow, setIsInstagramFlow] = useState(false);

  useEffect(() => {
    let code = searchParams.get("code");
    if (!code) {
      setError("No authorization code provided in callback");
      return;
    }

    // Sanitize code by stripping Meta hash suffixes (e.g. #_ or #)
    code = code.replace(/#_.*$/, "").replace(/#.*$/, "");

    // Parse state parameter if present
    const stateParam = searchParams.get("state");
    let parsedState = null;
    if (stateParam) {
      try {
        parsedState = JSON.parse(stateParam);
      } catch (e) {
        try {
          parsedState = JSON.parse(decodeURIComponent(stateParam));
        } catch (e2) {
          console.warn("Could not parse OAuth state parameter:", stateParam);
        }
      }
    }

    // Detect if this callback belongs to Instagram Integration vs Google User Authentication
    const scopeParam = searchParams.get("scope") || "";
    const isInstagram = Boolean(
      parsedState?.platform === "instagram" ||
      parsedState?.action === "reconnect" ||
      parsedState?.action === "connect" ||
      parsedState?.platformId ||
      searchParams.has("ig_user_id") ||
      scopeParam.includes("instagram") ||
      scopeParam.includes("business")
    );

    setIsInstagramFlow(isInstagram);

    // Preserve Instagram / popup integration if opened in window popup
    if (window.opener) {
      try {
        window.opener.postMessage(
          {
            code,
            platform: isInstagram ? "instagram" : "google",
            state: parsedState,
            searchParams: searchParams.toString(),
          },
          window.location.origin
        );
        window.close();
        return;
      } catch (e) {
        console.warn("Could not post message to window.opener:", e);
      }
    }

    // Flow 1: Full-page Instagram Integration Callback
    if (isInstagram) {
      const processInstagramCallback = async () => {
        try {
          const res = await instagramCallbackApi({
            code,
            agentId: parsedState?.agentId || parsedState?.aiAgentId,
            platformId: parsedState?.platformId,
          });

          if (res?.data?.success) {
            toast.success("Instagram account connected successfully!");
            const targetPlatformId = parsedState?.platformId || res?.data?.data?._id;
            if (targetPlatformId) {
              navigate(`/ai-agent/integration/${targetPlatformId}/instagram/overview`, { replace: true });
            } else {
              navigate("/ai-agent", { replace: true });
            }
          } else {
            throw new Error(res?.data?.message || "Failed to complete Instagram connection");
          }
        } catch (err) {
          console.error("[INSTAGRAM OAUTH CALLBACK ERROR]", err);
          const msg =
            err?.response?.data?.message ||
            err?.response?.data?.error?.message ||
            err?.message ||
            "Instagram connection failed";
          setError(msg);
          toast.error(msg);
        }
      };

      processInstagramCallback();
      return;
    }

    // Flow 2: Full-page Google OAuth redirect flow
    const processGoogleAuth = async () => {
      try {
        const redirectUri = `${window.location.origin}/oauth/callback`;
        const res = await googleAuthApi({ code, redirectUri });

        if (res?.data?.accessToken) {
          setToken(res.data.accessToken);
          if (res?.data?.refreshToken) {
            setRefreshToken(res.data.refreshToken);
          }
          dispatch(setSession(res.data));
          toast.success("Signed in with Google!");
          navigate("/dashboard", { replace: true });
        } else {
          // Token delivered via httpOnly cookie; bootstrap session with getMe
          const meRes = await getMeApi();
          if (meRes?.data?.user) {
            dispatch(setSession(meRes.data));
            toast.success("Signed in with Google!");
            navigate("/dashboard", { replace: true });
          } else {
            throw new Error("Failed to initialize session");
          }
        }
      } catch (err) {
        console.error("[GOOGLE OAUTH CALLBACK ERROR]", err);
        const msg = err?.response?.data?.message || "Google authentication failed";
        setError(msg);
        toast.error(msg);
      }
    };

    processGoogleAuth();
  }, [searchParams, navigate, dispatch]);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[#080C14] text-[#F8FAFC] px-4">
      {error ? (
        <div className="p-6 rounded-2xl bg-[#0F172A] border border-red-500/30 text-center max-w-md shadow-2xl">
          <p className="text-red-400 font-semibold mb-2">Authentication Error</p>
          <p className="text-sm text-[#94A3B8] mb-4">{error}</p>
          <button
            type="button"
            onClick={() => navigate(isInstagramFlow ? "/ai-agent" : "/sign-in")}
            className="px-4 py-2 bg-[#06B6D4] text-black font-semibold rounded-xl text-sm hover:bg-[#22D3EE] transition-all"
          >
            {isInstagramFlow ? "Return to Integrations" : "Return to Sign In"}
          </button>
        </div>
      ) : (
        <div className="text-center">
          <LoadingState text={isInstagramFlow ? "Connecting Instagram account..." : "Authenticating..."} />
        </div>
      )}
    </div>
  );
};

export default OAuthCallback;
