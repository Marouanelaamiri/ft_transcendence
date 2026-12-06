import LegalPageLayout from "./LegalPageLayout";

export default function TermsOfService() {
  return (
    <LegalPageLayout title="Terms of Service">
      <section>
        <h2 className="mb-3 text-xl font-semibold text-white">
          1. Acceptance of Terms
        </h2>
        <p>
          By accessing or using DocFlow, you agree to these Terms of Service. If
          you do not agree with these terms, you should not use the platform.
        </p>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-semibold text-white">
          2. About DocFlow
        </h2>
        <p>
          DocFlow is a collaborative application that provides user accounts,
          workspaces, document editing, messaging, notifications, and
          AI-assisted writing features.
        </p>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-semibold text-white">
          3. User Accounts
        </h2>
        <p>When creating an account, you agree to:</p>
        <ul className="mt-3 list-disc space-y-2 pl-6">
          <li>Provide accurate account information.</li>
          <li>Keep your login credentials confidential.</li>
          <li>
            Protect your account and report suspected unauthorized access.
          </li>
          <li>Use only accounts that you are authorized to access.</li>
        </ul>
        <p className="mt-3">
          You are responsible for activities performed through your account,
          subject to applicable law.
        </p>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-semibold text-white">
          4. Acceptable Use
        </h2>
        <p>You agree not to:</p>
        <ul className="mt-3 list-disc space-y-2 pl-6">
          <li>Use DocFlow for unlawful or fraudulent activities.</li>
          <li>Access accounts, workspaces, or documents without permission.</li>
          <li>Attempt to bypass security or access controls.</li>
          <li>Upload malicious software or harmful content.</li>
          <li>Harass, threaten, or abuse other users.</li>
          <li>Disrupt the platform or interfere with other users' access.</li>
          <li>Share content that infringes another person's rights.</li>
        </ul>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-semibold text-white">
          5. User Content and Collaboration
        </h2>
        <p>
          You retain responsibility for the documents, messages, images, and
          other content that you submit to DocFlow.
        </p>
        <p className="mt-3">
          You must have the necessary rights and permissions to upload and share
          that content.
        </p>
        <p className="mt-3">
          You grant DocFlow permission to store, process, transmit, and display
          your content as necessary to provide the features you use, including
          collaboration and AI features when you choose to use them.
        </p>
        <p className="mt-3">
          Content shared with a workspace may be accessible to other members
          according to their assigned roles and permissions. Consider this
          before sharing documents.
        </p>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-semibold text-white">
          6. Workspace Permissions
        </h2>
        <p>
          Workspace members may have different roles, such as administrator,
          editor, or viewer. These roles determine which workspace resources and
          actions they can access.
        </p>
        <p className="mt-3">
          Workspace administrators are responsible for managing invitations,
          membership, and permissions within their workspaces.
        </p>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-semibold text-white">
          7. AI-Assisted Features
        </h2>
        <p>
          AI-generated content may be incomplete, inaccurate, or unsuitable for
          your intended use.
        </p>
        <p className="mt-3">
          You are responsible for reviewing and verifying AI-generated content
          before using, publishing, or sharing it.
        </p>
        <p className="mt-3">
          Do not use AI features to submit information that you are not
          authorized to share with the configured external AI providers.
        </p>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-semibold text-white">
          8. Third-Party Services
        </h2>
        <p>
          Some features depend on external services, such as email delivery and
          AI providers. Their availability and use are subject to their own
          terms and policies.
        </p>
        <p className="mt-3">
          DocFlow does not control the operation or policies of external
          providers.
        </p>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-semibold text-white">
          9. Suspension and Account Termination
        </h2>
        <p>
          Access may be restricted or suspended when an account violates these
          terms, creates security risks, or disrupts the platform.
        </p>
        <p className="mt-3">
          You may request account deletion through the available account
          settings. Some shared content or administrative records may remain as
          described in the Privacy Policy.
        </p>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-semibold text-white">
          10. Availability and Disclaimer
        </h2>
        <p>
          DocFlow is provided on an as-available basis. Features may change,
          become temporarily unavailable, or be discontinued.
        </p>
        <p className="mt-3">
          To the extent permitted by applicable law, the platform is provided
          without guarantees that it will always be uninterrupted, error-free,
          or suitable for every purpose.
        </p>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-semibold text-white">
          11. Changes to These Terms
        </h2>
        <p>
          These Terms of Service may be updated as the platform evolves. The
          updated version will be published on this page, together with its
          updated date.
        </p>
        <p className="mt-3">
          Continued use of DocFlow after changes take effect constitutes
          acceptance where permitted by applicable law.
        </p>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-semibold text-white">12. Contact</h2>
        <p>
          For questions about these Terms, contact the person or organization
          responsible for providing your DocFlow deployment.
        </p>
      </section>
    </LegalPageLayout>
  );
}
