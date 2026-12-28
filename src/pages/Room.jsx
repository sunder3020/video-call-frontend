import { useEffect, useRef, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ZegoUIKitPrebuilt } from '@zegocloud/zego-uikit-prebuilt';
import { toast } from 'sonner';

export default function Room() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const containerRef = useRef(null);
  const zpRef = useRef(null);
  const historyIdRef = useRef(null);

  const [needsPassword, setNeedsPassword] = useState(false);
  const [roomPassword, setRoomPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isHost, setIsHost] = useState(false);
  const [roomTitle, setRoomTitle] = useState('');

  const handleLeaveCleanup = useCallback(async () => {
    const token = localStorage.getItem('token');
    if (historyIdRef.current && token) {
      await fetch(`${import.meta.env.VITE_API_URL}/api/video/leave`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ historyId: historyIdRef.current }),
      });
    }
    navigate('/dashboard');
  }, [navigate]);

  const joinMeeting = useCallback(async (passwordAttempt = '') => {
    const token = localStorage.getItem('token');
    if (!token) {
      // Smart Invite Redirect
      navigate(`/?redirect=/room/${roomId}`);
      return;
    }

    setErrorMsg('');

    const res = await fetch(`${import.meta.env.VITE_API_URL}/api/video/token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ roomCode: roomId, password: passwordAttempt }),
    });

    const data = await res.json();

    if (!res.ok) {
      if (data.requiresPassword) {
        setNeedsPassword(true);
        if (passwordAttempt) setErrorMsg(data.error);
        return;
      }
      toast.error(data.error || 'Unable to join room');
      navigate('/dashboard');
      return;
    }

    setNeedsPassword(false);
    setIsHost(data.isHost);
    setRoomTitle(data.roomTitle);
    historyIdRef.current = data.historyId;

    const kitToken = ZegoUIKitPrebuilt.generateKitTokenForProduction(
      data.appId,
      data.token,
      roomId,
      data.zegoUserId,
      data.userName
    );

    const zp = ZegoUIKitPrebuilt.create(kitToken);
    zpRef.current = zp;

    zp.joinRoom({
      container: containerRef.current,
      scenario: { mode: ZegoUIKitPrebuilt.VideoConference },
      sharedLinks: [{ name: 'Copy Invite Link', url: `${window.location.origin}/room/${roomId}` }],
      // Host Controls inside ZEGOCLOUD User List
      showRemoveUserButton: data.isHost,
      showTurnOffRemoteMicrophoneButton: data.isHost,
      showTurnOffRemoteCameraButton: data.isHost,
      // Jab host "End Meeting for All" command bheje
      onInRoomCommandReceived: (fromUser, command) => {
        if (command === 'END_MEETING_FOR_ALL') {
          toast.warning('The host has ended the meeting for everyone.');
          zp.destroy();
          handleLeaveCleanup();
        }
      },
      onLeaveRoom: () => {
        handleLeaveCleanup();
      },
    });
  }, [roomId, navigate, handleLeaveCleanup]);

  useEffect(() => {
    joinMeeting();
    return () => {
      if (zpRef.current) {
        zpRef.current.destroy();
      }
    };
  }, [joinMeeting]);

  const handleEndForAll = async () => {
    if (!window.confirm('End this meeting for all participants?')) return;

    const token = localStorage.getItem('token');
    await fetch(`${import.meta.env.VITE_API_URL}/api/rooms/${roomId}/end`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });

    // Room ke sabhi active users ko signal bhejein
    if (zpRef.current) {
      zpRef.current.sendInRoomCommand('END_MEETING_FOR_ALL', []);
      zpRef.current.destroy();
    }
    handleLeaveCleanup();
  };

  // Password Screen UI
  if (needsPassword) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            joinMeeting(roomPassword);
          }}
          className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4"
        >
          <h2 className="text-xl font-bold">Protected Room</h2>
          <p className="text-sm text-slate-400">Enter the meeting password to join.</p>
          {errorMsg && <p className="text-red-400 text-sm bg-red-500/10 p-2 rounded">{errorMsg}</p>}
          <input
            type="password"
            placeholder="Room Password"
            required
            value={roomPassword}
            onChange={(e) => setRoomPassword(e.target.value)}
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2.5"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="w-1/2 bg-slate-800 hover:bg-slate-700 py-2 rounded-lg"
            >
              Cancel
            </button>
            <button type="submit" className="w-1/2 bg-indigo-600 hover:bg-indigo-500 py-2 rounded-lg font-medium">
              Join Room
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="w-screen h-screen bg-slate-950 flex flex-col">
      {/* Custom Host Control Header */}
      <div className="h-12 bg-slate-900 border-b border-slate-800 px-4 flex items-center justify-between text-white">
        <div className="flex items-center gap-3">
          <span className="font-semibold text-sm">{roomTitle || `Room: ${roomId}`}</span>
          {isHost && (
            <span className="text-xs bg-indigo-600/30 text-indigo-300 border border-indigo-500/40 px-2 py-0.5 rounded-full">
              Host
            </span>
          )}
        </div>

        {isHost && (
          <button
            onClick={handleEndForAll}
            className="bg-red-600 hover:bg-red-500 text-xs font-medium px-3 py-1.5 rounded-lg transition"
          >
            End Meeting for All
          </button>
        )}
      </div>

      {/* ZEGOCLOUD Video Container */}
      <div ref={containerRef} className="flex-1 w-full" />
    </div>
  );
}
