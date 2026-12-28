import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function Home() {
  const [roomId, setRoomId] = useState('');
  const [userName, setUserName] = useState('');
  const navigate = useNavigate();

  const handleJoin = (e) => {
    e.preventDefault();
    if (!roomId.trim() || !userName.trim()) return;
    navigate(`/room/${roomId.trim()}?name=${encodeURIComponent(userName.trim())}`);
  };

  const createNewRoom = () => {
    const randomId = Math.random().toString(36).substring(2, 9);
    setRoomId(randomId);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: '10vh', gap: '1rem' }}>
      <h2>Group Video Call</h2>
      <form onSubmit={handleJoin} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', width: '300px' }}>
        <input
          type="text"
          placeholder="आपका नाम (Your Name)"
          value={userName}
          onChange={(e) => setUserName(e.target.value)}
          required
          style={{ padding: '10px' }}
        />
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <input
            type="text"
            placeholder="Room ID"
            value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
            required
            style={{ padding: '10px', flex: 1 }}
          />
          <button type="button" onClick={createNewRoom}>Generate</button>
        </div>
        <button type="submit" style={{ padding: '10px', cursor: 'pointer' }}>
          Join Group Room
        </button>
      </form>
    </div>
  );
}
