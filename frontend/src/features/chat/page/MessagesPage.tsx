import { Link } from 'react-router-dom';

export default function MessagesPage() {
  return (
    <div>
      <h1>Messages</h1>

      <p>Your conversations will appear here.</p>

      <Link to="/friends">
        Go to Friends
      </Link>
    </div>
  );
}