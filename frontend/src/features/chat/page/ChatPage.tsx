import { useParams } from "react-router-dom";

export default function ChatPage() {
  const { conversationId } = useParams();

  return (
    <div>
      <h1>Chat</h1>
      <p>Conversation ID: {conversationId}</p>
    </div>
  );
}