import { useState, type FormEvent } from "react";

interface MessageInputProps {
  onSend: (content: string) => Promise<void>;
}

export default function MessageInput({ onSend }: MessageInputProps) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const content = text.trim();

    if (!content || content.length > 2000 || sending) return;

    setSending(true);
    setError("");

    try {
      await onSend(content);
      setText("");
    } catch {
      setError("Failed to send message");
    } finally {
      setSending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <input
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder="Type a message..."
        maxLength={2000}
      />

      <button type="submit" disabled={sending || !text.trim()}>
        {sending ? "Sending..." : "Send"}
      </button>

      {error && <p>{error}</p>}
    </form>
  );
}