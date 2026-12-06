type TwoFactorSetupProps = {
  qrCode: string;
  code: string;
  isLoading: boolean;
  onCodeChange: (code: string) => void;
  onVerify: () => void | Promise<void>;
  onCancel: () => void;
};

export default function TwoFactorSetup({
  qrCode,
  code,
  isLoading,
  onCodeChange,
  onVerify,
  onCancel,
}: TwoFactorSetupProps) {
  return (
    <div className="rounded-xl border border-[#26303D] bg-[#192029] p-5">
      <h3 className="text-sm font-semibold text-[#F2F3F7]">
        Set up your authenticator app
      </h3>

      <p className="mt-2 text-sm text-[#ABB7C9]">
        Scan this QR code with Google Authenticator, Microsoft Authenticator, or
        another compatible app.
      </p>

      <img
        src={qrCode}
        alt="Two-factor authentication QR code"
        className="mx-auto mt-5 h-48 w-48 rounded-lg bg-white p-2"
      />

      <div className="mt-5 flex flex-col gap-2">
        <label
          htmlFor="setupTwoFactorCode"
          className="text-sm font-medium text-[#F2F3F7]"
        >
          Verification code
        </label>

        <input
          id="setupTwoFactorCode"
          type="text"
          inputMode="numeric"
          maxLength={6}
          value={code}
          disabled={isLoading}
          onChange={(e) => onCodeChange(e.target.value.replace(/\D/g, ""))}
          placeholder="Enter 6-digit code"
          className="w-full rounded-xl border border-[#26303D] bg-[#11171E] px-4 py-3 text-sm text-[#F2F3F7] outline-none focus:border-[#A88AFF]"
        />

        <div className="mt-5 flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={isLoading}
            className="flex-1 rounded-xl border border-[#26303D] px-5 py-3 text-sm font-semibold text-[#ABB7C9] transition hover:bg-[#26303D] disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={onVerify}
            disabled={code.length !== 6 || isLoading}
            className="flex-1 rounded-xl bg-[linear-gradient(135deg,#8050ff,#5932ff)] px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoading ? "Verifying..." : "Verify and enable"}
          </button>
        </div>
      </div>
    </div>
  );
}
