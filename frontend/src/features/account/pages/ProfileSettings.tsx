import { useState } from "react";
import { UserRound, ShieldCheck } from "lucide-react";
import ProfileForm from "../components/ProfileForm";
import SecuritySettings from "../components/SecuritySettings";
import DashboardLayout from "../../workspace/components/DashboardLayout";

type SettingsTab = "profile" | "security";

export default function ProfileSettings() {
  const [activeTab, setActiveTab] = useState<SettingsTab>("profile");

  return (
    <DashboardLayout>
      <div className="w-full p-6 sm:p-8">
        <div className="mx-auto w-full max-w-5xl">
          {/* PAGE HEADER */}
          <div>
            <p className="text-sm text-[#ABB7C9]">Account / Settings</p>

            <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#F2F3F7]">
              Account Settings
            </h1>

            <p className="mt-2 text-sm text-[#ABB7C9]">
              Manage your account information and security preferences.
            </p>
          </div>

          {/* SETTINGS TABS */}
          <div className="mt-8 flex gap-6 border-b border-[#26303D]">
            <button
              type="button"
              onClick={() => setActiveTab("profile")}
              className={`flex items-center gap-2 border-b-2 px-1 pb-4 text-sm font-medium transition ${
                activeTab === "profile"
                  ? "border-[#A88AFF] text-[#A88AFF]"
                  : "border-transparent text-[#ABB7C9] hover:text-white"
              }`}
            >
              <UserRound size={17} />
              Profile
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("security")}
              className={`flex items-center gap-2 border-b-2 px-1 pb-4 text-sm font-medium transition ${
                activeTab === "security"
                  ? "border-[#A88AFF] text-[#A88AFF]"
                  : "border-transparent text-[#ABB7C9] hover:text-white"
              }`}
            >
              <ShieldCheck size={17} />
              Security
            </button>
          </div>

          {/* TAB CONTENT */}
          <div className="mt-8">
            {activeTab === "profile" ? <ProfileForm /> : <SecuritySettings />}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
