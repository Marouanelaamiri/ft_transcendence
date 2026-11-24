// import { useState } from "react";
/// [start] iaskour
import { useState, useEffect } from "react";
import { useOutletContext, useLocation} from "react-router";
/// [end]
import { UserRound, ShieldCheck, ActivityIcon } from "lucide-react";
import ProfileForm from "../components/ProfileForm";
import SecuritySettings from "../components/SecuritySettings";
import ActivityForm from "../components/ActivityForm";

type SettingsTab = "profile" | "security" | "activity";

export default function ProfileSettings() {
  const [activeTab, setActiveTab] = useState<SettingsTab>("profile");

  /// [start]  iaskour
  const { setPageName, setSectionName } = useOutletContext<{
    setPageName: (name: string) => void;
    setSectionName: (section: string) => void;
  }>();

  useEffect(() => {
    setPageName("Account Settings");
    setSectionName(activeTab);
  }, [activeTab, setPageName, setSectionName]);

  useEffect(() => {
    return () => {
      setPageName("");
      setSectionName("");
    };
  }, [setPageName, setSectionName]);

  /// [end]

  return (
    <div className="w-full p-6 sm:p-8">
      <div className="mx-auto w-full max-w-5xl">
        {/* PAGE HEADER */}
        <div>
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
          <button
            type="button"
            onClick={() => setActiveTab("activity")}
            className={`flex items-center gap-2 border-b-2 px-1 pb-4 text-sm font-medium transition ${
              activeTab === "activity"
                ? "border-[#A88AFF] text-[#A88AFF]"
                : "border-transparent text-[#ABB7C9] hover:text-white"
            }`}
          >
            <ActivityIcon size={17} />
            Activity
          </button>
        </div>

        {/* TAB CONTENT */}
        <div className="mt-8">
          {activeTab === "profile" && <ProfileForm />}

          {activeTab === "security" && <SecuritySettings />}

          {activeTab === "activity" && <ActivityForm />}
        </div>
      </div>
    </div>
  );
}
