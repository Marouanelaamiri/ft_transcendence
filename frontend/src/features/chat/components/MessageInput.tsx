
import { useState, type FormEvent } from 'react';
import { SendHorizontal, LoaderCircle } from 'lucide-react';

interface MessageInputProps {
  onSend: (content: string) => Promise<void>;
}

export default function MessageInput({
  onSend,
}: MessageInputProps) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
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
    } catch {
      setError('Failed to send message');
    } finally {
      setSending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="flex items-center gap-3">
        <div className="flex min-w-0 flex-1 items-center rounded-xl border border-[#334155] bg-[#0D1117] transition-colors focus-within:border-[#A88AFF]">
          <input
            type="text"
            value={text}
            maxLength={2000}
            aria-label="Message"
            placeholder="Type your message..."
            disabled={sending}
            onChange={(event) =>
              setText(event.target.value)
            }
            className="h-12 w-full min-w-0 bg-transparent px-4 text-sm text-[#F2F3F7] outline-none placeholder:text-[#718096] disabled:opacity-60"
          />
        </div>

        <button
          type="submit"
          disabled={sending || !text.trim()}
          aria-label="Send message"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#A88AFF] text-[#0D1117] transition hover:bg-[#C4AEFF] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C4AEFF] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {sending ? (
            <LoaderCircle
              size={21}
              className="animate-spin"
            />
          ) : (
            <SendHorizontal size={21} />
          )}
        </button>
      </div>

      <div className="mt-2 flex items-center justify-between gap-3 px-1">
        {error ? (
          <p role="alert" className="text-xs text-red-400">
            {error}
          </p>
        ) : (
          <p className="text-xs text-[#718096]">
            Press Enter to send
          </p>
        )}

        <span className="shrink-0 text-xs tabular-nums text-[#718096]">
          {text.length}/2000
        </span>
      </div>
    </form>
  );
}
