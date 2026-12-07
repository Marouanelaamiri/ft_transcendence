import LegalPageLayout, { LegalSection } from "./LegalPageLayout";

// Replace with the actual deployment support email before publishing.
const SUPPORT_EMAIL = "YOUR_EMAIL";

export default function TermsOfService() {
  return (
    <LegalPageLayout title="Terms of Service">
      <LegalSection number={1} title="Acceptance of Terms">
        <p>
          By accessing or using DocFlow, you agree to these Terms of Service and
          acknowledge our Privacy Policy. If you do not agree with these terms,
          please discontinue your use of the platform.
        </p>
      </LegalSection>
      <LegalSection number={2} title="About DocFlow">
        <p>
          DocFlow is a collaborative document management and communication
          platform developed as an educational software engineering project.
        </p>
        <p>
          The platform provides shared workspaces, real-time document editing,
          role-based access control, messaging, workspace invitations, document
          export, and AI-assisted writing features.
        </p>
      </LegalSection>
      <LegalSection number={3} title="Account Registration and Security">
        <p>By creating an account, you agree to:</p>
        <ul>
          <li>Provide accurate and valid account information.</li>
          <li>Keep your password and authentication credentials secure.</li>
          <li>Use only accounts that you are authorized to access.</li>
          <li>Report suspected unauthorized access to your account.</li>
          <li>Respect the privacy and security of other users.</li>
        </ul>
        <p>
          You are encouraged to enable two-factor authentication for additional
          account protection.
        </p>
      </LegalSection>
      <LegalSection number={4} title="Acceptable Use">
        <p>Users must not use DocFlow to:</p>
        <ul>
          <li>Engage in unlawful, fraudulent, or abusive activities.</li>
          <li>Access accounts or workspace resources without permission.</li>
          <li>Bypass authentication or authorization mechanisms.</li>
          <li>Upload malware or other harmful software.</li>
          <li>Harass, threaten, impersonate, or exploit other users.</li>
          <li>Distribute spam or unsolicited invitations.</li>
          <li>Disrupt the availability or security of the platform.</li>
          <li>Share content that violates intellectual property rights.</li>
        </ul>
      </LegalSection>
      <LegalSection number={5} title="User Content and Ownership">
        <p>
          DocFlow does not claim ownership of the documents, messages, images,
          or other content that you create or upload.
        </p>
        <p>
          You are responsible for ensuring that you have the necessary rights
          and permissions to use and share your content.
        </p>
        <p>
          By submitting content, you grant DocFlow the limited permission
          necessary to store, process, transmit, and display that content for
          the purpose of providing the platform's functionality.
        </p>
      </LegalSection>
      <LegalSection number={6} title="Workspaces and Collaboration">
        <p>
          DocFlow uses role-based access control to manage workspace
          permissions.
        </p>
        <ul>
          <li>
            Administrators manage workspace settings, invitations, memberships,
            and permissions.
          </li>
          <li>
            Editors may create and modify documents according to their
            permissions.
          </li>
          <li>
            Viewers may access permitted workspace content without editing it.
          </li>
        </ul>
        <p>
          Workspace administrators may modify permissions or remove members.
          Users may consequently lose access to shared content.
        </p>
        <p>
          You should only share confidential information with authorized
          workspace members.
        </p>
      </LegalSection>
      <LegalSection number={7} title="AI-Assisted Features">
        <p>
          DocFlow may provide AI-assisted writing, content generation, and
          document improvement features through external AI services.
        </p>
        <p>
          AI-generated content may contain inaccurate, incomplete, or
          inappropriate information. Users are responsible for reviewing
          generated content before relying on or sharing it.
        </p>
        <p>
          Do not submit confidential, sensitive, or third-party information to
          AI features unless you have permission to do so.
        </p>
      </LegalSection>
      <LegalSection number={8} title="Account and Workspace Suspension">
        <p>
          Platform administrators may suspend accounts or workspaces when
          necessary to address violations of these terms, security threats,
          abuse, or unauthorized activity.
        </p>
        <p>
          Suspended accounts may lose access to the platform, while suspended
          workspaces may become inaccessible to their members.
        </p>
        <p>
          Users who believe a suspension was made in error may contact DocFlow
          support to request a review.
        </p>
      </LegalSection>
      <LegalSection number={9} title="Account Deletion">
        <p>
          Users may request account deletion through the available account
          settings or by contacting platform support.
        </p>
        <p>
          Account deletion may permanently remove personal account information
          and terminate access to associated workspaces. Shared content or
          administrative records may remain where necessary and permitted by
          applicable law, as described in our Privacy Policy.
        </p>
      </LegalSection>
      <LegalSection number={10} title="Third-Party Services">
        <p>
          Certain DocFlow features rely on external services, including email
          delivery and artificial intelligence providers.
        </p>
        <p>
          These services may be subject to their own terms and privacy policies.
          DocFlow does not control their independent operations.
        </p>
      </LegalSection>
      <LegalSection number={11} title="Service Availability and Limitations">
        <p>
          DocFlow is provided on an as-is and as-available basis. As an
          educational project, the platform may experience interruptions,
          technical limitations, or changes in functionality.
        </p>
        <p>
          Users are encouraged to maintain independent copies of important
          documents.
        </p>
        <p>
          To the extent permitted by applicable law, DocFlow makes no guarantees
          of uninterrupted availability or error-free operation. Nothing in
          these terms excludes rights that cannot lawfully be excluded.
        </p>
      </LegalSection>
      <LegalSection number={12} title="Changes to These Terms">
        <p>
          These terms may be updated to reflect changes in platform
          functionality, security practices, or applicable requirements.
        </p>
        <p>
          Updated terms will be published on this page. Where required, users
          will be informed of material changes and asked to provide renewed
          acceptance.
        </p>
      </LegalSection>
    </LegalPageLayout>
  );
}
