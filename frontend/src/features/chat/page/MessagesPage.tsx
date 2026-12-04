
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
    <div className="mx-auto flex h-[calc(100dvh-9rem)] min-h-[320px] w-full overflow-hidden rounded-2xl border border-[#26303D] bg-[#111820] text-[#F2F3F7]">

      {/* LEFT SIDE — Conversations */}
      <div
        className={`
          h-full min-h-0 w-full shrink-0
          lg:block lg:w-[32%] lg:min-w-[240px]
          lg:max-w-[360px] lg:border-r
          lg:border-[#26303D]
          ${conversationId ? 'hidden' : 'block'}
        `}
      >
        <ConversationList
          selectedId={conversationId}
        />
      </div>

      {/* RIGHT SIDE — Active Chat */}
      <main
        className={`
          h-full min-h-0 min-w-0 flex-1
          flex-col bg-[#0D1117]
          ${conversationId ? 'flex' : 'hidden lg:flex'}
        `}
      >

        {conversationId ? (
          <Outlet key={conversationId} />
        ) : (
          <div className="flex h-full flex-col items-center justify-center p-6 text-center">

            <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-3xl border border-[#493777] bg-[#201B33]">

              <MessagesSquare
                size={44}
                className="text-[#A88AFF]"
              />

            </div>

            <h2 className="text-2xl font-bold">
              DocFlow Messages
            </h2>

            <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#ABB7C9]">
              Select a conversation or search for a friend
              to start messaging.
            </p>

          </div>
        )}

      </main>

    </div>
  );
}
