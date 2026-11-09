import { useEffect, useState } from "react";
import {
  FilePenLine,
  MessageCircle,
  Clock,
  FolderPlus,
  UserPlus,
  UserMinus,
  ShieldCheck,
} from "lucide-react";

import { getActivities, getActiveTime } from "../services/userService";
import { useAuth } from "../../../context/AuthContext";

export default function ActivityForm() {
  const [activities, setActivities] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTime, setActiveTime] = useState(0);

  const { accessToken } = useAuth();

  useEffect(
    function () {
      async function fetchActivities() {
        try {
          const data = await getActivities(accessToken!);
          setActivities(data);
        } catch (error) {
          setError("Failed to fetch activities.");
        } finally {
          setIsLoading(false);
        }
      }

      fetchActivities();
    },
    [accessToken],
  );

  useEffect(
    function () {
      if (!accessToken) return;

      getActiveTime(accessToken)
        .then((data) => setActiveTime(data.activeTime))
        .catch(console.error);
    },
    [accessToken],
  );

  if (isLoading) {
    return <p className="text-[#ABB7C9]">Loading activities...</p>;
  }

  if (error) {
    return <p className="text-white">{error}</p>;
  }

  const hours = Math.floor(activeTime / 3600);
  const minutes = Math.floor((activeTime % 3600) / 60);

  const documentActivities = activities.filter(
    (activity) =>
      activity.type === "DOCUMENT_CREATED" ||
      activity.type === "DOCUMENT_EDITED" ||
      activity.type === "DOCUMENT_RENAMED",
  );

  const weekActivities = documentActivities.filter((activity) => {
    const date = new Date(activity.createdAt);
    const now = new Date();
    const weekAgo = new Date();

    weekAgo.setDate(now.getDate() - 6);

    return date >= weekAgo && date <= now;
  });

  const getActivityInfo = (activity: any) => {
    switch (activity.type) {
      case "DOCUMENT_CREATED":
        return {
          title: "Created a document",
          icon: FilePenLine,
        };

      case "DOCUMENT_EDITED":
        return {
          title: "Edited a document",
          icon: FilePenLine,
        };

      case "DOCUMENT_RENAMED":
        return {
          title: "Renamed a document",
          icon: FilePenLine,
        };

      case "WORKSPACE_CREATED":
        return {
          title: "Created a workspace",
          icon: FolderPlus,
        };

      case "MEMBER_INVITED":
        return {
          title: "Invited a member",
          icon: UserPlus,
        };

      case "MEMBER_REMOVED":
        return {
          title: "Removed a member",
          icon: UserMinus,
        };

      case "MEMBER_ROLE_CHANGED":
        return {
          title: "Changed a member role",
          icon: ShieldCheck,
        };

      default:
        return {
          title: activity.type,
          icon: FilePenLine,
        };
    }
  };

  const getDayLabel = (date: Date) => {
    return date.toLocaleDateString("en-US", {
      day: "numeric",
    });
  };

  const getActivityDate = (date: string) => {
    const activityDate = new Date(date);
    const today = new Date();

    if (activityDate.toDateString() === today.toDateString()) {
      return `Today, ${activityDate.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })}`;
    }

    return activityDate.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const lastSevenDays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - index));

    const count = weekActivities.filter((activity) => {
      return (
        new Date(activity.createdAt).toDateString() === date.toDateString()
      );
    }).length;

    return {
      date,
      count,
    };
  });

  const maxCount = Math.max(...lastSevenDays.map((day) => day.count), 1);

  return (
    <div className="w-full">
      {/* HEADER */}
      <div>
        <h2 className="text-lg font-semibold text-[#F2F3F7]">
          Your week at a glance
        </h2>

        <p className="mt-1 text-sm text-[#ABB7C9]">
          A little perspective on the work you've been doing.
        </p>
      </div>

      {/* STATISTICS */}
      <div className="mt-6 grid grid-cols-1 gap-2 md:grid-cols-2">
        <div className="rounded-lg border border-[#26303D] bg-[#1A2028] p-4">
          <div className="flex items-center gap-2 text-sm text-[#ABB7C9]">
            <FilePenLine size={16} />
            Documents edited
          </div>

          <p className="mt-3 text-2xl font-bold text-[#F2F3F7]">
            {weekActivities.length}
          </p>
        </div>

        <div className="rounded-lg border border-[#26303D] bg-[#1A2028] p-4">
          <div className="flex items-center gap-2 text-sm text-[#ABB7C9]">
            <MessageCircle size={16} />
            Messages sent
          </div>

          <p className="mt-3 text-2xl font-bold text-[#F2F3F7]">—</p>
        </div>
      </div>

      {/* WEEKLY CHART */}
      <div className="mt-6 rounded-lg border border-[#26303D] bg-[#1A2028] p-5">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-[#F2F3F7]">Documents edited</h3>

          <span className="text-xs text-[#ABB7C9]">Last 7 days</span>
        </div>

        <div className="mt-8 flex h-40 items-end justify-around gap-3">
          {lastSevenDays.map((day) => (
            <div
              key={day.date.toISOString()}
              className="flex h-full flex-1 flex-col items-center justify-end"
            >
              <span className="mb-2 text-xs text-[#F2F3F7]">{day.count}</span>

              <div
                className="w-full max-w-9 rounded-t-sm bg-[#A88AFF]/10"
                style={{
                  height: `${Math.max((day.count / maxCount) * 100, 3)}%`,
                }}
              />

              <span className="mt-2 text-xs text-[#ABB7C9]">
                {getDayLabel(day.date)}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* RECENT ACTIVITY */}
      <div className="mt-6">
        <h3 className="text-lg font-semibold text-[#F2F3F7]">
          Recent activity
        </h3>

        <div className="mt-3">
          {activities.length === 0 ? (
            <p className="py-4 text-sm text-[#ABB7C9]">No activity yet.</p>
          ) : (
            activities.slice(0, 6).map((activity) => {
              const info = getActivityInfo(activity);
              const Icon = info.icon;

              return (
                <div
                  key={activity.id}
                  className="flex items-center gap-3 border-b border-[#26303D] py-4"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#1A2028] text-[#A88AFF]">
                    <Icon size={16} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-[#F2F3F7]">
                      {info.title}
                    </p>

                    <p className="mt-1 text-xs text-[#ABB7C9]">
                      {activity.document?.title ||
                        activity.metadata?.workspaceName ||
                        activity.actor?.name ||
                        "Activity"}{" "}
                      · {getActivityDate(activity.createdAt)}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
