import { useState } from 'react';

export default function AcceptInvitation(){
    const [token, setToken] = useState('');
    const [message, setMessage] = useState('');

    async function handleAcceptInvitation (){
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
        if (response.ok){
            setMessage("invitation accepted successfully");
        }else {
            setMessage(data.message || "failed to accept invitaion");
        }
    }

    return (
        <div>
            <h1 style={{ color: 'white' }}>accept invitation</h1>

            <input
                type="text"
                placeholder="invitation token"
                value={token}
                onChange={(event)=> setToken(event.target.value)}
                style={{
                    padding: "8px",
                    marginRight: '10px',
                    width: '350px',
                }}
            />

            <button onClick={handleAcceptInvitation}>accept</button>
            {message &&
                <p style={{ coloe: 'white' }}> {message}</p> 
            }
        </div>
    )
}