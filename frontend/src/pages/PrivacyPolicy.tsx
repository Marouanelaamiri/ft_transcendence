import LegalPageLayout from "./LegalPageLayout";

export default function PrivacyPolicy() {
  return (
    <LegalPageLayout title="Privacy Policy">
      <section>
        <h2 className="mb-3 text-xl font-semibold text-white">
          1. Introduction
        </h2>
        <p>
          DocFlow is a collaborative platform that allows users to manage
          workspaces, create and edit documents, communicate, and use
          AI-assisted writing features.
        </p>
        <p className="mt-3">
          This Privacy Policy explains what information is handled when you use
          DocFlow, how it is used, and the choices available to you.
        </p>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-semibold text-white">
          2. Information We Collect
        </h2>
        <p>Depending on how you use DocFlow, we may handle the following:</p>
        <ul className="mt-3 list-disc space-y-2 pl-6">
          <li>
            <strong className="text-[#F2F3F7]">Account information:</strong>{" "}
            Your name, email address, password hash, profile picture, and
            two-factor authentication settings.
          </li>
          <li>
            <strong className="text-[#F2F3F7]">Workspace information:</strong>{" "}
            Workspace names, memberships, roles, invitations, and related
            collaboration information.
          </li>
          <li>
            <strong className="text-[#F2F3F7]">User content:</strong> Documents,
            document revisions, messages, and other content that you create or
            submit.
          </li>
          <li>
            <strong className="text-[#F2F3F7]">Activity information:</strong>{" "}
            Records of activities such as document creation, editing, renaming,
            and workspace membership changes.
          </li>
          <li>
            <strong className="text-[#F2F3F7]">
              Authentication information:
            </strong>{" "}
            Session identifiers, session expiry information, and security
            information needed to protect your account.
          </li>
        </ul>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-semibold text-white">
          3. How We Use Information
        </h2>
        <p>Information is used to:</p>
        <ul className="mt-3 list-disc space-y-2 pl-6">
          <li>Create and manage user accounts.</li>
          <li>Authenticate users and protect accounts.</li>
          <li>Provide workspace and document collaboration features.</li>
          <li>
            Send account verification, password reset, and invitation emails.
          </li>
          <li>Display notifications and recent activity.</li>
          <li>Provide AI-assisted writing features when requested.</li>
          <li>Detect misuse and help maintain platform security.</li>
        </ul>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-semibold text-white">
          4. AI Features and External Services
        </h2>
        <p>
          DocFlow provides optional AI-assisted writing features. When you use
          these features, the prompt and any text or document context you choose
          to submit may be sent through OpenRouter to the configured AI model
          provider for processing.
        </p>
        <p className="mt-3">
          AI requests may also pass through the project's moderation service.
          External providers process requests according to their own terms and
          privacy practices.
        </p>
        <p className="mt-3">
          Do not submit confidential, sensitive, or personal information through
          AI features unless you have the right to do so and are comfortable
          with the applicable provider's practices.
        </p>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-semibold text-white">
          5. Sharing of Information
        </h2>
        <p>
          Your information may be visible to other users according to workspace
          membership and assigned permissions. For example, workspace members
          may access documents and content shared with their workspace.
        </p>
        <p className="mt-3">
          Information may also be processed by service providers used to operate
          DocFlow, including email delivery, hosting, storage, infrastructure,
          and AI services.
        </p>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-semibold text-white">
          6. Cookies and Authentication
        </h2>
        <p>
          DocFlow uses an authentication cookie to maintain your login session.
          The current application configures this cookie with HttpOnly, Secure,
          and SameSite protections.
        </p>
        <p className="mt-3">
          Session information is used to authenticate requests and manage access
          to your account.
        </p>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-semibold text-white">
          7. Data Security
        </h2>
        <p>
          DocFlow uses measures such as password hashing, session management,
          authentication controls, and access permissions to help protect
          information.
        </p>
        <p className="mt-3">
          No system can guarantee absolute security. Users should protect their
          login credentials and use two-factor authentication when available.
        </p>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-semibold text-white">
          8. Data Retention and Account Deletion
        </h2>
        <p>
          Information is retained as needed to operate the platform and provide
          its features.
        </p>
        <p className="mt-3">
          You can request account deletion through the account settings when
          that feature is available. Deletion removes the account and associated
          information according to the application's deletion behavior.
        </p>
        <p className="mt-3">
          Some shared content, collaboration records, or administrative audit
          records may remain where necessary for workspace continuity or
          security. Copies already downloaded or held by other users or external
          providers may not be removed.
        </p>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-semibold text-white">
          9. Your Choices
        </h2>
        <p>
          You can manage certain information through your account settings,
          including your profile information, avatar, password, and two-factor
          authentication settings.
        </p>
        <p className="mt-3">
          For questions or privacy requests, contact the person or organization
          responsible for providing your DocFlow deployment.
        </p>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-semibold text-white">
          10. Changes to This Policy
        </h2>
        <p>
          This Privacy Policy may be updated as DocFlow changes. The latest
          version will be published on this page with its updated date.
        </p>
      </section>
    </LegalPageLayout>
  );
}
