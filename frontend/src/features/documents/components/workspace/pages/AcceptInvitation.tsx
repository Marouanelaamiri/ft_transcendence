import { useState } from 'react';
import { useParams } from 'react-router-dom'

export default function AcceptInvitation() {
    const { token } = useParams();
    const [message, setMessage] = useState('');

    async function handleAcceptInvitation() {
        if (!token)
            return;
        const response = await fetch(
            `http://localhost:3000/workspace/invitations/${token}/accept`,
            {
                method: 'POST',
            },
        );

        const data = await response.json();
        console.log("accept invitation response:", data);
        if (response.ok) {
            setMessage("invitation accepted successfully");
        } else {
            setMessage(data.message || "failed to accept invitaion");
        }
    }

    return (
        <div>
            <h1 style={{ color: 'white' }}>accept invitation</h1>
            <button onClick={handleAcceptInvitation}>accept</button>
            {message && (
                <p style={{ coloe: 'white' }}> {message}</p>
            )}
        </div>
    );
}