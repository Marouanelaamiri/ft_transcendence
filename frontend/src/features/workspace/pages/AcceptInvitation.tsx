import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Mail } from "lucide-react";
import { useAuth } from "../../../context/AuthContext";

import type {
  InvitationAction,
  InvitationPreview,
} from "../types/workspaces.types";

import {
  getInvitationPreview,
  checkInvitationEligibility,
  respondToInvitation,
} from "../services/workspaceServices";

type Status =
  | "idle"
  | "accepting"
  | "declining"
  | "accepted"
  | "declined"
  | "error";

const primaryButton =
  "flex w-full items-center justify-center rounded-lg bg-[#7048FF] p-3 text-sm font-semibold text-white hover:bg-[#8059FF] disabled:opacity-50 cursor-pointer";

const secondaryButton =
  "mt-3 w-full rounded-lg border border-[#354151] p-3 text-sm text-gray-400 hover:bg-[#202936] disabled:opacity-50 cursor-pointer";

const rowStyle = "flex justify-between gap-4 border-b border-[#26303D] py-3";

export default function AcceptInvitation() {
  const { token } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, user, logout } = useAuth();

  const [invitation, setInvitation] = useState<InvitationPreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [accessError, setAccessError] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");
  const [workspaceId, setWorkspaceId] = useState("");

  const loginPath = `/login?next=${encodeURIComponent(
    `/workspace/invitations/${token}/accept`,
  )}`;

  const busy = status === "accepting" || status === "declining";
  const finished = status === "accepted" || status === "declined";

  useEffect(() => {

    // over here am handling if the response 1 t3atlat will be ignored.
    let active = true;

    async function loadInvitation() {
      setLoading(true);
      setInvitation(null);
      setMessage("");

      try {
        if (!token) {
          throw new Error("Invalid invitation link.");
        }

        const data = await getInvitationPreview(token);

        if (active) {
          setInvitation(data);
        }
      } catch (error) {
        if (active) {
          setMessage(
            error instanceof Error
              ? error.message
              : "Failed to load invitation.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadInvitation();

    return () => {
      active = false;
    };
  }, [token]);

  useEffect(() => {
    setAllowed(null);
    setAccessError("");

    if (!token || !isAuthenticated) return;

    let active = true;

    async function checkEligibility() {
      if (!token) return;

      try {
        const result = await checkInvitationEligibility(token);

        if (active) {
          setAllowed(result);
        }
      } catch (error) {
        if (active) {
          setAccessError(
            error instanceof Error ? error.message : "Verification failed.",
          );
        }
      }
    }

    void checkEligibility();

    return () => {
      active = false;
    };
  }, [token, isAuthenticated, user?.id]);

  async function handleAction(action: InvitationAction) {
    if (!token || !isAuthenticated || allowed !== true || busy || finished) {
      return;
    }

    setStatus(action === "accept" ? "accepting" : "declining");
    setMessage("");

    try {
      const data = await respondToInvitation(token, action);

      if (action === "accept") {
        setWorkspaceId(data?.membership?.workspaceId ?? "");
        setStatus("accepted");
        setMessage("Invitation accepted successfully.");
      } else {
        setStatus("declined");
        setMessage("Invitation declined successfully.");
      }
    } catch (error) {
      setStatus("error");

      setMessage(
        error instanceof Error ? error.message : "Something went wrong.",
      );
    }
  }
  function switchAccount() {
    logout();
    navigate(loginPath);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0D1117] p-4 text-white">
      <section className="w-full max-w-[480px] rounded-2xl border border-[#354151] bg-[#151D26] p-6 text-center">
        <div className="mx-auto mb-5 flex size-14 items-center justify-center rounded-2xl bg-[#30265C] text-[#C6B2FF]">
          <Mail size={28} />
        </div>

        {finished ? (
          <>
            <h1 className="mb-3 text-2xl font-bold">
              {status === "accepted"
                ? "You're part of the team!"
                : "Invitation Declined"}
            </h1>

            <p className="mb-6 text-sm text-gray-400">
              {status === "accepted" ? "You joined" : "You declined"}{" "}
              {invitation?.workspaceName ?? "the workspace"}.
            </p>

            <p className="mb-4 text-sm text-green-400" role="status">
              {message}
            </p>

            <Link
              className={primaryButton}
              to={
                workspaceId && status === "accepted"
                  ? `/workspace/${workspaceId}`
                  : "/workspace"
              }
            >
              Go to Workspace
            </Link>
          </>
        ) : (
          <>
            <h1 className="mb-3 text-2xl font-bold">You're invited!</h1>

            <p className="mb-6 text-sm text-gray-400">
              You've been invited to collaborate in a DocFlow workspace.
            </p>

            {loading && (
              <p className="text-sm text-gray-400">Loading invitation...</p>
            )}

            {invitation && !loading && (
              <>
                {/* Invitation details */}
                <div className="mb-6 rounded-lg border border-[#26303D] bg-[#111820] p-4 text-left text-sm">
                  <div className={rowStyle}>
                    <span className="text-gray-400">Workspace</span>
                    <strong className="min-w-0 break-words text-right">
                      {invitation.workspaceName}
                    </strong>
                  </div>

                  <div className={rowStyle}>
                    <span className="text-gray-400">Role</span>
                    <span className="rounded-md bg-[#30265C] px-3 py-1 text-xs text-[#C6B2FF]">
                      {invitation.role}
                    </span>
                  </div>

                  <div className="flex justify-between gap-4 pt-3">
                    <span className="text-gray-400">Expires</span>
                    <strong className="text-right">
                      {new Date(invitation.expiresAt).toLocaleString()}
                    </strong>
                  </div>
                </div>

                {!isAuthenticated ? (
                  <>
                    <p className="mb-4 text-sm text-gray-400">
                      Sign in with the invited account to continue.
                    </p>
                    <Link className={primaryButton} to={loginPath}>
                      Sign In
                    </Link>
                  </>
                ) : allowed === false ? (
                  <>
                    <p className="mb-4 text-sm text-red-400" role="alert">
                     You do not have permission to access this invitation.
                    </p>
                    <button className={primaryButton} onClick={switchAccount}>
                      Use another account
                    </button>
                  </>
                ) : allowed === null ? (
                  <p className="text-sm text-gray-400" role="status">
                    {accessError || "Checking invitation access..."}
                  </p>
                ) : (
                  <>
                    <p className="mb-4 text-sm text-gray-400">
                      Signed in as <strong>{user?.email}</strong>
                    </p>

                    <button
                      className={primaryButton}
                      disabled={busy}
                      onClick={() => void handleAction("accept")}
                    >
                      {status === "accepting"
                        ? "Accepting..."
                        : "Accept Invitation"}
                    </button>

                    <button
                      className={secondaryButton}
                      disabled={busy}
                      onClick={() => void handleAction("decline")}
                    >
                      {status === "declining"
                        ? "Declining..."
                        : "Decline Invitation"}
                    </button>

                    <button
                      className={secondaryButton}
                      onClick={switchAccount}
                      disabled={busy}
                    >
                      Use another account
                    </button>
                  </>
                )}
              </>
            )}

            {message && (
              <p className="mt-4 text-sm text-red-400" role="alert">
                {message}
              </p>
            )}
          </>
        )}
      </section>
    </main>
  );
}
