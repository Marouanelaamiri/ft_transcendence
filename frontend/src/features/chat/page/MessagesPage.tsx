import { useEffect } from 'react';

import { Outlet, useMatch } from 'react-router-dom';

import { MessagesSquare } from 'lucide-react';

import ConversationList from '../components/ConversationList';
import { useChatInbox } from '../context/ChatInboxContext';

export default function MessagesPage() {
  const match = useMatch('/messages/:conversationId');

  const conversationId = match?.params.conversationId;

  const { refreshInbox } = useChatInbox();

  useEffect(() => {
    void refreshInbox();
  }, [refreshInbox]);

  return (
    <div
      className="
        mx-auto flex h-full min-h-0
        w-full min-w-0

        overflow-hidden rounded-2xl
        border border-[#26303D]

        bg-[#111820] text-[#F2F3F7]

        max-[900px]:h-[calc(100dvh-5.5rem)]
        max-[900px]:min-h-[240px]
        max-[900px]:rounded-xl
      "
    >
      {/* LEFT SIDE — Conversations */}
      <div
        className={`
          h-full min-h-0 w-full shrink-0

          lg:block
          lg:w-[32%]
          lg:min-w-[240px]
          lg:max-w-[380px]

          lg:border-r
          lg:border-[#26303D]

          ${conversationId ? 'hidden' : 'block'}
        `}
      >
        <ConversationList selectedId={conversationId} />
      </div>

      {/* RIGHT SIDE — Active Conversation */}
      <section
        aria-label="Active conversation"
        className={`
          h-full min-h-0 min-w-0 flex-1
          flex-col overflow-hidden
          bg-[#0D1117]

          ${conversationId ? 'flex' : 'hidden lg:flex'}
        `}
      >
        {conversationId ? (
          <Outlet key={conversationId} />
        ) : (
          /* Empty Conversation State */
          <div
            className="
            flex h-full min-h-0 flex-1
            flex-col items-center justify-center
            overflow-y-auto p-6 text-center
          "
          >
            {/* Messages Icon */}
            <div
              className="
              relative mb-6 flex h-24 w-24 shrink-0
              items-center justify-center
              rounded-3xl border border-[#493777]
              bg-[#201B33]
            "
            >
              <MessagesSquare
                size={44}
                strokeWidth={1.5}
                className="text-[#A88AFF]"
              />
            </div>

            {/* Title */}
            <h2 className="text-xl font-bold sm:text-2xl">DocFlow Messages</h2>

            {/* Description */}
            <p
              className="
              mt-3 max-w-sm
              text-sm leading-relaxed
              text-[#ABB7C9]
            "
            >
              Select a conversation or search for a friend to start messaging.
            </p>

            {/* Additional Information */}
            <div
              className="
              mt-6 rounded-full
              border border-[#26303D]
              bg-[#151C26] px-4 py-2
            "
            >
              <p className="text-xs text-[#718096]">
                Connect with your friends
              </p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
