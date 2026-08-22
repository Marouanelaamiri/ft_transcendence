import { useEffect } from 'react';
import { io } from 'socket.io-client';

export default function App() {
  useEffect(() => {
    // 1. Establish the persistent TCP connection to NestJS
    const socket = io('http://localhost:3000');

    socket.on('connect', () => {
      console.log('Connected to NestJS Gateway! Client ID:', socket.id);
      
      // 2. Fire the 'pingServer' event and wait for the backend's return string
      socket.emit('pingServer', { text: 'Hello from Vite!' }, (response) => {
        console.log('Server replied:', response);
      });
    });

    // Cleanup the connection if the component unmounts
    return () => {
      socket.disconnect();
    };
  }, []);

  return <h1>Check your browser Developer Console!</h1>;
}