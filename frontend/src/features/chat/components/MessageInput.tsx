import { useEffect, useRef, useState, type FormEvent } from 'react';

import { SendHorizontal, LoaderCircle, ShieldAlert } from 'lucide-react';

interface MessageInputProps {
  onSend: (content: string) => Promise<void>;
}

export default function MessageInput({ onSend }: MessageInputProps) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [toxicWarning, setToxicWarning] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const shouldFocusRef = useRef(false);

  const warningTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Restore input focus after sending
  useEffect(() => {
    if (!sending && shouldFocusRef.current) {
      shouldFocusRef.current = false;
      inputRef.current?.focus();
    }
  }, [sending]);

  // Cleanup warning timer
  useEffect(() => {
    return () => {
      if (warningTimerRef.current !== null) {
        clearTimeout(warningTimerRef.current);
      }
    };
  }, []);

  // Display toxic message warning for 3 seconds
  function showToxicWarning() {
    if (warningTimerRef.current !== null) {
      clearTimeout(warningTimerRef.current);
    }

    setToxicWarning(true);

    warningTimerRef.current = setTimeout(() => {
      setToxicWarning(false);
      warningTimerRef.current = null;
    }, 3000);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const content = text.trim();

    if (!content || content.length > 2000 || sending) {
      return;
    }

    setSending(true);
    setError('');

    try {
      await onSend(content);

      setText('');
    } catch (error) {
      if (error instanceof Error && error.message === 'TOXIC_MESSAGE') {
        showToxicWarning();
      } else {
        setError('Failed to send message');
      }
    } finally {
      shouldFocusRef.current = true;
      setSending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      {/* Toxic Message Warning */}

      {toxicWarning && (
        <div
          role="alert"
          className="
            mb-3 flex items-center gap-3
            rounded-lg border border-[#9F3948]
            bg-[#361D25] px-4 py-3
          "
        >
          <ShieldAlert size={24} className="shrink-0 text-[#FF6975]" />

          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#FF8993]">
              Message blocked
            </p>

            <p className="mt-1 text-xs text-[#F3BCC1]">
              Your message contains toxic content. Please keep the conversation
              respectful.
            </p>
          </div>
        </div>
      )}

      {/* Message Input */}

      <div className="flex items-center gap-3">
        <div
          className="
            flex min-w-0 flex-1 items-center
            rounded-xl border border-[#334155]
            bg-[#0D1117] transition-colors
            focus-within:border-[#A88AFF]
          "
        >
          <input
            ref={inputRef}
            type="text"
            value={text}
            maxLength={2000}
            aria-label="Message"
            placeholder="Type your message..."
            disabled={sending}
            onChange={(event) => setText(event.target.value)}
            className="
              h-12 w-full min-w-0
              bg-transparent px-4
              text-sm text-[#F2F3F7]
              outline-none
              placeholder:text-[#718096]
              disabled:opacity-60
            "
          />
        </div>

        {/* Send Button */}

        <button
          type="submit"
          disabled={sending || !text.trim()}
          aria-label="Send message"
          className="
            flex h-12 w-12 shrink-0
            items-center justify-center
            rounded-xl bg-[#A88AFF]
            text-[#0D1117] transition
            hover:bg-[#C4AEFF]
            focus-visible:outline
            focus-visible:outline-2
            focus-visible:outline-offset-2
            focus-visible:outline-[#C4AEFF]
            disabled:cursor-not-allowed
            disabled:opacity-50
          "
        >
          {sending ? (
            <LoaderCircle size={21} className="animate-spin" />
          ) : (
            <SendHorizontal size={21} />
          )}
        </button>
      </div>

      {/* Input Footer */}

      <div className="mt-2 flex items-center justify-between gap-3 px-1">
        {error ? (
          <p role="alert" className="text-xs text-red-400">
            {error}
          </p>
        ) : (
          <p className="text-xs text-[#718096]">Press Enter to send</p>
        )}

        <span className="shrink-0 text-xs tabular-nums text-[#718096]">
          {text.length}/2000
        </span>
      </div>
    </form>
  );
}
