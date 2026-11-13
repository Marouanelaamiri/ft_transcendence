import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { API_BASE_URL } from "../config/api";
import { useAuth } from "../../../context/AuthContext";

import "./AcceptInvitation.css";

type InvitationPreview = {
  workspaceName: string;
  role: "ADMIN" | "EDITOR" | "VIEWER";
  expiresAt: string;
};

type AcceptStatus =
  | "idle"
  | "loading"
  | "declining"
  | "success"
  | "declined"
  | "unauthorized"
  | "error";

type AcceptResponse = {
  message?: string | string[];
  membership?: {
    workspaceId: string;
  };
};

function getErrorMessage(data: AcceptResponse, fallback: string) {
  if (Array.isArray(data.message)) {
    return data.message.join(", ");
  }

  return typeof data.message === "string" ? data.message : fallback;
}

export default function AcceptInvitation() {
  const { token } = useParams();
  const [preview, setPreview] = useState<InvitationPreview | null>(null);
  const [previewLoading, setPreviewLoading] = useState(true);
  const [previewError, setPreviewError] = useState("");

  const [status, setStatus] = useState<AcceptStatus>("idle");
  const [message, setMessage] = useState("");
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);

  const navigate = useNavigate();
  const { isAuthenticated, accessToken, user, logout } = useAuth();
  const loginPath = token
    ? `/login?next=${encodeURIComponent(
        `/workspace/invitations/${token}/accept`,
      )}`
    : "/login";

  const [isRecipient, setIsRecipient] = useState<boolean | null>(null);
  const [recipientCheckError, setRecipientCheckError] = useState<string | null>(
    null,
  );

  // am gonna load invitation details without accepting it
  useEffect(() => {
    if (!token) {
      setPreviewLoading(false);
      setPreviewError("Invalid invitation token.");
      return;
    }

    const controller = new AbortController();

    async function loadInvitation() {
      setPreviewLoading(true);
      setPreviewError("");
      setPreview(null);

      try {
        const response = await fetch(
          `${API_BASE_URL}/workspace/invitations/${token}/preview`,
          { signal: controller.signal },
        );
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(
            getErrorMessage(data, "Failed to load invitation details."),
          );
        }

        if (
          typeof data.workspaceName !== "string" ||
          typeof data.role !== "string" ||
          typeof data.expiresAt !== "string"
        ) {
          throw new Error("Invalid invitation data.");
        }
        if (!controller.signal.aborted) {
          setPreview(data as InvitationPreview);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setPreviewError(
            error instanceof Error ? error.message : "Something went wrong.",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setPreviewLoading(false);
        }
      }
    }
    void loadInvitation();

    return () => {
      controller.abort();
    };
  }, [token]);

  useEffect(() => {
    if (!token || !isAuthenticated || !accessToken) {
      setIsRecipient(null);
      return;
    }
    let active = true;
    setIsRecipient(null);
    setRecipientCheckError(null);

    async function checkRecipient() {
      try {
        const response = await fetch(
          `${API_BASE_URL}/workspace/invitations/${token}/eligibility`,
          {
            method: "GET",
            headers: {
              authorization: `Bearer ${accessToken}`,
            },
          },
        );

        if (response.status == 403){
            if (active){
                setIsRecipient(false);
                setRecipientCheckError("");
            }
            return;
        }

        if (!response.ok) {
          throw new Error("Failed to verify invitation recipient");
        }

        const data = await response.json();

        if (typeof data.isRecipient !== "boolean") {
          throw new Error("Invalid response from response");
        }
        if (active) {
          setIsRecipient(data.isRecipient);
        }
      } catch (error) {
        if (active) {
          setRecipientCheckError(
            error instanceof Error ? error.message : "Verification failed",
          );
        }
      }
    }
    void checkRecipient();
    return () => {
      active = false;
    };
  }, [token, isAuthenticated, accessToken]);

  async function handleAcceptInvitation() {
    if (
      !token ||
      !isAuthenticated ||
      !accessToken ||
      status === "loading" ||
      status === "success"
    )
      return;

    setStatus("loading");
    setMessage("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/workspace/invitations/${token}/accept`,
        {
          method: "POST",
          headers: {
            authorization: `Bearer ${accessToken}`,
          },
        },
      );

      const data: AcceptResponse = await response.json().catch(() => ({}));

      if (!response.ok) {
        if (response.status === 403) {
          setStatus("unauthorized");
          setMessage(
            "This invitation was sent to a different email address. Please sign in with the invited account.",
          );
          return;
        }
        throw new Error(
          Array.isArray(data.message)
            ? data.message.join(", ")
            : typeof data.message === "string"
              ? data.message
              : `Failed to accept invitation`,
        );
      }

      setWorkspaceId(data.membership?.workspaceId || null);
      setStatus("success");
      setMessage("Invitation accepted successfully!");
    } catch (error) {
      setStatus("error");
      setMessage(
        error instanceof Error ? error.message : "Something went wrong.",
      );
    }
  }

  async function handleDeclineInvitation() {
    if (
      !token ||
      !isAuthenticated ||
      !accessToken ||
      status === "loading" ||
      status === "declining" ||
      status === "declined"
    )
      return;

    setStatus("declining");
    setMessage("");
    try {
      const response = await fetch(
        `${API_BASE_URL}/workspace/invitations/${token}/decline`,
        {
          method: "POST",
          headers: {
            authorization: `Bearer ${accessToken}`,
          },
        },
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        if (response.status === 403) {
          setStatus("unauthorized");
          setMessage(
            "This invitation was sent to a different email address. Please sign in with the invited account.",
          );
          return;
        }
        throw new Error(
          typeof data.message === "string"
            ? data.message
            : `Failed to decline invitation`,
        );
      }

      setStatus("declined");
      setMessage("Invitation declined successfully.");
    } catch (error) {
      setStatus("error");
      setMessage(
        error instanceof Error ? error.message : "Something went wrong.",
      );
    }
  }
  return (
    <main className="df-accept-page">
      <section className="df-accept-card">
        <div className="df-accept-icon" aria-hidden="true">
          ✉
        </div>

        {status === "success" ? (
          <>
            <h1>You're part of the team!</h1>
            <p className="df-accept-description">
              You have joined {preview?.workspaceName ?? "the workspace"}.
            </p>

            <p className="df-accept-success" role="status">
              {message}
            </p>

            <Link
              className="df-accept-primary"
              to={workspaceId ? `/workspace/${workspaceId}` : "/workspace"}
            >
              Go to Workspace →
            </Link>
          </>
        ) : status === "declined" ? (
          <>
            <h1>Invitation Declined</h1>
            <p className="df-accept-description">
              You have declined the invitation to join{" "}
              <strong>{preview?.workspaceName ?? "the workspace"}</strong>.
            </p>
            <p className="df-accept-success" role="status">
              {message}
            </p>

            <Link className="df-accept-primary" to="/workspace">
              Go to Workspace →
            </Link>
          </>
        ) : (
          <>
            <h1>You're invited!</h1>

            <p className="df-accept-description">
              You've been invited to collaborate in a DocFlow workspace.
            </p>

            {previewLoading && (
              <p role="status" className="df-accept-muted">
                Loading invitation...
              </p>
            )}

            {previewError && (
              <p style={{ color: "#FF777C" }} role="alert">
                {previewError}
              </p>
            )}

            {preview && !previewLoading && (
              <>
                <div className="df-accept-details">
                  <div className="df-accept-detail-row">
                    <span>Workspace</span>
                    <strong>{preview.workspaceName}</strong>
                  </div>

                  <div className="df-accept-detail-row">
                    <span>Your role</span>
                    <strong className="df-accept-role">{preview.role}</strong>
                  </div>

                  <div className="df-accept-detail-row">
                    <span>Expires</span>
                    <strong>
                      {new Date(preview.expiresAt).toLocaleString()}
                    </strong>
                  </div>
                </div>

                {!isAuthenticated || !accessToken ? (
                  <>
                    <p className="df-accept-description">
                      Sign in with the invited account to response.
                    </p>

                    <Link className="df-accept-primary" to={loginPath}>
                      Sign In to continue
                    </Link>
                  </>
                ) : (
                  <>
                    <p className="df-accept-description">
                      Signed in as <strong>{user?.email}</strong>
                    </p>
                    {status === "unauthorized" || isRecipient === false ? (
                      <>
                        <p className="df-accept-error" role="alert">
                          This invitation was sent to a different email address.
                          Please sign in with the invited account.
                        </p>

                        <button
                          type="button"
                          className="df-accept-primary"
                          onClick={() => {
                            logout();
                            navigate(loginPath);
                          }}
                        >
                          Use another email
                        </button>
                      </>
                    ) : isRecipient === null ? (
                     <p className="df-accept-muted" role="status">
                        {recipientCheckError || "Checking invitation access..."}
                    </p>
                    ) : (
                      <>
                        <button
                          className="df-accept-primary"
                          type="button"
                          onClick={() => void handleAcceptInvitation()}
                          disabled={
                            status === "loading" || status === "declining"
                          }
                        >
                          {status === "loading"
                            ? "Accepting..."
                            : "Accept Invitation"}
                        </button>

                        <button
                          type="button"
                          className="df-accept-decline"
                          onClick={() => void handleDeclineInvitation()}
                          disabled={
                            status === "loading" || status === "declining"
                          }
                        >
                          {status === "declining"
                            ? "Declining..."
                            : "Decline Invitation"}
                        </button>

                        <button
                          type="button"
                          className="df-accept-decline"
                          onClick={() => {
                            logout();
                            navigate(loginPath);
                          }}
                        >
                          Sign in with another account
                        </button>
                      </>
                    )}
                  </>
                )}
                {status === "error" && (
                  <p className="df-accept-error" role="alert">
                    {message}
                  </p>
                )}
              </>
            )}
          </>
        )}
      </section>
    </main>
  );
}
