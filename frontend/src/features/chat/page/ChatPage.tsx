import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getMessages, sendMessage } from '../services/chatService';
import MessageInput from '../components/MessageInput';

interface Message {
  id: string;
  content: string;
  senderId: string;
  createdAt: string;
}

export default function ChatPage() {
  const { conversationId } = useParams();

  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!conversationId) {
      setError('Conversation not found');
      setLoading(false);
      return;
    }

    let active = true;

    setLoading(true);
    setError('');

    getMessages(conversationId)
      .then((data: Message[]) => {
        if (active) setMessages(data);
      })
      .catch(() => {
        if (active) setError('Failed to load messages');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [conversationId]);

  async function handleSendMessage(content: string) {
    if (!conversationId) {
      throw new Error('Conversation not found');
    }

    const newMessage: Message = await sendMessage(conversationId, content);

    setMessages((current) => [...current, newMessage]);
  }

  return (
    <div>
      <h1>Chat</h1>

      {loading && <p>Loading messages...</p>}

      {error && <p>{error}</p>}

      {!loading && !error && messages.length === 0 && <p>No messages yet</p>}

      {messages.map((message) => (
        <div key={message.id}>
          <p>{message.content}</p>
        </div>
      ))}
      <MessageInput onSend={handleSendMessage} />
    </div>
  );
}
