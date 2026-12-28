import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

export default function Dashboard() {
  // Instant Meeting States
  const [title, setTitle] = useState('');
  const [password, setPassword] = useState('');
  const [joinCode, setJoinCode] = useState('');

  // Scheduled Meeting States
  const [schedTitle, setSchedTitle] = useState('');
  const [schedDateTime, setSchedDateTime] = useState('');
  const [schedPassword, setSchedPassword] = useState('');
  const [upcoming, setUpcoming] = useState([]);

  const [history, setHistory] = useState([]);
  const [copiedId, setCopiedId] = useState(null);
  const navigate = useNavigate();
  const token = localStorage.getItem('token');

  const fetchData = useCallback(() => {
    if (!token) return navigate('/');

    // Fetch Call History
    fetch(`${import.meta.env.VITE_API_URL}/api/history`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => Array.isArray(data) && setHistory(data));

    // Fetch Upcoming Scheduled Meetings
    fetch(`${import.meta.env.VITE_API_URL}/api/rooms/upcoming`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => Array.isArray(data) && setUpcoming(data));
  }, [token, navigate]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Create Instant Meeting
  const createInstantRoom = async (e) => {
    e.preventDefault();
    const res = await fetch(`${import.meta.env.VITE_API_URL}/api/rooms`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ title, password }),
    });
    const room = await res.json();
    navigate(`/room/${room.room_code}`);
  };

  // Schedule Future Meeting
  const scheduleRoom = async (e) => {
    e.preventDefault();
    if (!schedDateTime) return;

    const res = await fetch(`${import.meta.env.VITE_API_URL}/api/rooms`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        title: schedTitle,
        password: schedPassword,
        scheduledAt: schedDateTime,
      }),
    });

    if (res.ok) {
      setSchedTitle('');
      setSchedDateTime('');
      setSchedPassword('');
      fetchData(); // Refresh upcoming list
    }
  };

  // Format Invite Text
  const buildInviteText = (meeting) => {
    const link = `${window.location.origin}/room/${meeting.room_code}`;
    const timeStr = new Date(meeting.scheduled_at).toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
    return (
      `📅 *Meeting Invite: ${meeting.title}*\n` +
      `🕒 Time: ${timeStr}\n` +
      `🔗 Join Link: ${link}\n` +
      `🔑 Room Code: ${meeting.room_code}` +
      (meeting.password ? `\n🔒 Password: ${meeting.password}` : '')
    );
  };

  // Copy Invite Link & Details
  const handleCopyInvite = (meeting) => {
    navigator.clipboard.writeText(buildInviteText(meeting));
    setCopiedId(meeting.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Share Directly on WhatsApp
  const handleWhatsAppShare = (meeting) => {
    const shareUrl = new URL("https://whatsapp.com");
    shareUrl.searchParams.set("text", buildInviteText(meeting));
    window.open(shareUrl.toString(), "_blank", "noopener,noreferrer");
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white p-6">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex justify-between items-center border-b border-slate-800 pb-4">
          <h1 className="text-xl font-bold text-indigo-400">VideoMeet</h1>
          <button
            onClick={() => {
              localStorage.clear();
              navigate('/');
            }}
            className="text-sm text-slate-400 hover:text-white"
          >
            Logout
          </button>
        </div>

        {/* Top 3 Action Cards */}
        <div className="grid md:grid-cols-3 gap-6">
          {/* 1. Instant Meeting */}
          <form onSubmit={createInstantRoom} className="bg-slate-900 p-5 rounded-2xl border border-slate-800 space-y-3">
            <h2 className="text-base font-semibold text-indigo-300">Start Instant Meeting</h2>
            <input
              type="text"
              placeholder="Meeting Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3.5 py-2 text-sm"
            />
            <input
              type="password"
              placeholder="Optional Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3.5 py-2 text-sm"
            />
            <button className="w-full bg-indigo-600 hover:bg-indigo-500 py-2 rounded-lg text-sm font-medium transition">
              Create & Join Now
            </button>
          </form>

          {/* 2. Schedule Meeting */}
          <form onSubmit={scheduleRoom} className="bg-slate-900 p-5 rounded-2xl border border-slate-800 space-y-3">
            <h2 className="text-base font-semibold text-amber-300">Schedule a Meeting</h2>
            <input
              type="text"
              placeholder="Meeting Topic"
              required
              value={schedTitle}
              onChange={(e) => setSchedTitle(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3.5 py-2 text-sm"
            />
            <input
              type="datetime-local"
              required
              value={schedDateTime}
              onChange={(e) => setSchedDateTime(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3.5 py-2 text-sm text-slate-200"
            />
            <input
              type="password"
              placeholder="Optional Password"
              value={schedPassword}
              onChange={(e) => setSchedPassword(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3.5 py-2 text-sm"
            />
            <button className="w-full bg-amber-600 hover:bg-amber-500 py-2 rounded-lg text-sm font-medium transition">
              Schedule Meeting
            </button>
          </form>

          {/* 3. Join Room */}
          <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 flex flex-col justify-between space-y-3">
            <div className="space-y-3">
              <h2 className="text-base font-semibold text-emerald-300">Join Existing Room</h2>
              <input
                type="text"
                placeholder="Enter Room Code"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3.5 py-2 text-sm"
              />
            </div>
            <button
              onClick={() => joinCode.trim() && navigate(`/room/${joinCode.trim()}`)}
              className="w-full bg-emerald-600 hover:bg-emerald-500 py-2 rounded-lg text-sm font-medium transition"
            >
              Join Meeting
            </button>
          </div>
        </div>

        {/* Upcoming Scheduled Meetings List */}
        <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800">
          <h2 className="text-lg font-semibold mb-4">Upcoming Scheduled Meetings</h2>
          {upcoming.length === 0 ? (
            <p className="text-slate-400 text-sm">No upcoming meetings scheduled.</p>
          ) : (
            <div className="space-y-3">
              {upcoming.map((meeting) => (
                <div
                  key={meeting.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-800/60 border border-slate-700/60 p-4 rounded-xl"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-white">{meeting.title}</p>
                      {meeting.password && (
                        <span className="text-[11px] bg-slate-700 text-slate-300 px-2 py-0.5 rounded">
                          Protected
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-amber-300 mt-1">
                      {new Date(meeting.scheduled_at).toLocaleString('en-IN', {
                        dateStyle: 'full',
                        timeStyle: 'short',
                      })}
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">Code: {meeting.room_code}</p>
                  </div>

                  {/* Share & Start Buttons */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => handleWhatsAppShare(meeting)}
                      className="text-xs bg-green-600 hover:bg-green-500 text-white px-3 py-2 rounded-lg font-medium transition"
                    >
                      WhatsApp Share
                    </button>
                    <button
                      onClick={() => handleCopyInvite(meeting)}
                      className="text-xs bg-slate-700 hover:bg-slate-600 text-white px-3 py-2 rounded-lg font-medium transition"
                    >
                      {copiedId === meeting.id ? 'Copied!' : 'Copy Invite'}
                    </button>
                    <button
                      onClick={() => navigate(`/room/${meeting.room_code}`)}
                      className="text-xs bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg font-medium transition"
                    >
                      Start
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Call History */}
        <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800">
          <h2 className="text-lg font-semibold mb-4">Recent Call History</h2>
          {history.length === 0 ? (
            <p className="text-slate-400 text-sm">No calls yet.</p>
          ) : (
            <div className="space-y-3">
              {history.map((item) => (
                <div key={item.id} className="flex justify-between items-center bg-slate-800/50 p-3 rounded-lg">
                  <div>
                    <p className="font-medium">{item.title}</p>
                    <p className="text-xs text-slate-400">
                      Code: {item.room_code} • Joined: {new Date(item.joined_at).toLocaleString()}
                    </p>
                  </div>
                  <button
                    onClick={() => navigate(`/room/${item.room_code}`)}
                    className="text-xs bg-slate-700 hover:bg-slate-600 px-3 py-1.5 rounded-md"
                  >
                    Rejoin
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
