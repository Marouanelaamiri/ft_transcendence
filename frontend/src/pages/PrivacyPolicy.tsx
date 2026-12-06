import LegalPageLayout, { LegalSection } from "./LegalPageLayout";

// Replace with the actual deployment support email before publishing.
const SUPPORT_EMAIL = "YOUR_EMAIL";

export default function PrivacyPolicy() {
  return (
    <LegalPageLayout title="Privacy Policy">
      <LegalSection number={1} title="Introduction">
        <p>
          DocFlow respects your privacy and is committed to handling your
          personal information responsibly.
        </p>
        <p>
          This Privacy Policy explains how information is collected, used,
          stored, and shared when you use DocFlow and its collaboration
          features.
        </p>
        <p>
          DocFlow is an educational software engineering project. The
          organization or individuals operating a particular deployment are
          responsible for its data processing practices.
        </p>
      </LegalSection>
      <LegalSection number={2} title="Information We Collect">
        <h3>Account Information</h3>
        <ul>
          <li>Full name and email address.</li>
          <li>Profile picture, when provided.</li>
          <li>Password hash and email verification status.</li>
          <li>Account role and account status.</li>
          <li>Authentication and security settings.</li>
        </ul>
        <h3>Workspace and Collaboration Data</h3>
        <ul>
          <li>Workspace names, descriptions, and settings.</li>
          <li>Workspace memberships and assigned permissions.</li>
          <li>Documents and collaborative editing content.</li>
          <li>Workspace invitations and invitation status.</li>
          <li>Messages and shared content.</li>
          <li>Friendship and communication information.</li>
        </ul>
        <h3>Technical and Security Information</h3>
        <ul>
          <li>Authentication sessions and expiration information.</li>
          <li>Relevant account and workspace activity records.</li>
          <li>Administrative actions and security-related records.</li>
          <li>Technical request information processed by the server.</li>
        </ul>
      </LegalSection>
      <LegalSection number={3} title="How We Use Your Information">
        <p>Information is processed to:</p>
        <ul>
          <li>Create and manage user accounts.</li>
          <li>Authenticate users and maintain secure sessions.</li>
          <li>Enable document editing and real-time collaboration.</li>
          <li>Manage workspace memberships and access permissions.</li>
          <li>Deliver verification and invitation emails.</li>
          <li>Provide messaging and communication features.</li>
          <li>Provide AI-assisted features when requested.</li>
          <li>Prevent abuse and unauthorized access.</li>
          <li>Investigate security issues and administrative actions.</li>
        </ul>
      </LegalSection>
      <LegalSection number={4} title="Cookies and Authentication Sessions">
        <p>
          DocFlow uses authentication cookies and server-side session records to
          identify authenticated users and maintain secure access to protected
          resources.
        </p>
        <p>
          These cookies support essential authentication functionality.
          Disabling them may prevent you from signing in or accessing protected
          areas of the platform.
        </p>
        <p>
          Sessions may expire or be revoked when you sign out, when security
          settings change, or when your account is suspended.
        </p>
      </LegalSection>
      <LegalSection number={5} title="Data Security">
        <p>
          DocFlow implements technical measures designed to protect user
          information and restrict unauthorized access.
        </p>
        <ul>
          <li>Argon2 password hashing.</li>
          <li>Authentication and session validation.</li>
          <li>Role-based workspace access control.</li>
          <li>Two-factor authentication.</li>
          <li>Account and session revocation mechanisms.</li>
          <li>Administrative activity records.</li>
          <li>HTTPS protection when correctly configured.</li>
        </ul>
        <p>
          While these measures help protect information, no software system can
          guarantee absolute security.
        </p>
      </LegalSection>
      <LegalSection number={6} title="Information Sharing and Collaboration">
        <p>
          Information shared within a workspace may be accessible to authorized
          members according to their assigned roles and permissions.
        </p>
        <p>
          Profile information may be visible to other users through
          collaboration, user search, friendship, and messaging features.
        </p>
        <p>
          Authorized platform administrators may access information necessary to
          manage accounts, workspaces, platform security, and administrative
          operations.
        </p>
      </LegalSection>
      <LegalSection number={7} title="AI Features and External Services">
        <p>
          When you use AI-assisted features, relevant prompts or document
          content may be transmitted to an external AI provider to process your
          request.
        </p>
        <p>
          External providers may process submitted information according to
          their own privacy policies and service configurations.
        </p>
        <p>
          Email delivery services may also process your email address and
          messages required for account verification, password recovery, and
          workspace invitations.
        </p>
        <p>
          Avoid submitting sensitive or confidential information to external
          services unless you are authorized to do so.
        </p>
      </LegalSection>
      <LegalSection number={8} title="Data Storage and Retention">
        <p>
          Account information, workspace resources, and collaboration data are
          stored using the infrastructure configured by the operator of the
          DocFlow deployment.
        </p>
        <p>
          Information may be retained for as long as necessary to provide
          platform functionality, maintain security, support collaboration, and
          meet applicable obligations.
        </p>
        <p>
          Authentication sessions and invitation tokens have validity periods.
          Expiration does not necessarily mean that the associated database
          records are immediately deleted.
        </p>
      </LegalSection>
      <LegalSection number={9} title="Account Suspension and Deletion">
        <p>
          When an account is suspended, access to the platform may be restricted
          and existing authentication sessions may be revoked.
        </p>
        <p>
          Suspension does not necessarily delete the account or its associated
          information.
        </p>
        <p>
          Account deletion removes account information according to the
          platform's implemented deletion process. Certain shared workspace
          resources or administrative records may remain where necessary and
          lawfully retained.
        </p>
      </LegalSection>
      <LegalSection number={10} title="Your Privacy Choices and Rights">
        <p>
          Depending on applicable law and the available platform functionality,
          you may have the right to:
        </p>
        <ul>
          <li>Access personal information associated with your account.</li>
          <li>Correct inaccurate account information.</li>
          <li>Request deletion of your personal information.</li>
          <li>Request information about how your data is processed.</li>
          <li>Object to or request restrictions on certain processing.</li>
        </ul>
        <p>
          You can manage available account and security settings through your
          profile or contact platform support to exercise applicable privacy
          rights.
        </p>
      </LegalSection>
      <LegalSection number={11} title="Changes to This Privacy Policy">
        <p>
          This Privacy Policy may be updated as DocFlow evolves or as data
          processing practices change.
        </p>
        <p>
          The current version will be published on this page. Material changes
          will be communicated where required.
        </p>
      </LegalSection>
    </LegalPageLayout>
  );
}
