import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

export default function Dashboard() {
  const [title, setTitle] = useState('');
  const [password, setPassword] = useState('');
  const [joinCode, setJoinCode] = useState('');

  const [schedTitle, setSchedTitle] = useState('');
  const [schedDateTime, setSchedDateTime] = useState('');
  const [schedPassword, setSchedPassword] = useState('');
  const [upcoming, setUpcoming] = useState([]);

  const [history, setHistory] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const token = localStorage.getItem('token');

  const fetchData = useCallback(() => {
    if (!token) return navigate('/');

    fetch(`${import.meta.env.VITE_API_URL}/api/history`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => Array.isArray(data) && setHistory(data))
      .catch(() => toast.error('Failed to load call history'));

    fetch(`${import.meta.env.VITE_API_URL}/api/rooms/upcoming`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => Array.isArray(data) && setUpcoming(data))
      .catch(() => toast.error('Failed to load upcoming meetings'));
  }, [token, navigate]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // 1. Create Instant Meeting
  const createInstantRoom = async (e) => {
    e.preventDefault();
    if (password && password.trim().length < 4) {
      return toast.error('Room password must be at least 4 characters.');
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/rooms`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ title: title.trim(), password }),
      });
      const room = await res.json();
      if (!res.ok) return toast.error(room.error || 'Could not create room');

      toast.success('Room created! Joining now...');
      navigate(`/room/${room.room_code}`);
    } catch {
      toast.error('Network error while creating room');
    } finally {
      setSubmitting(false);
    }
  };

  // 2. Schedule Future Meeting
  const scheduleRoom = async (e) => {
    e.preventDefault();
    if (schedTitle.trim().length < 3) {
      return toast.error('Meeting topic must be at least 3 characters.');
    }
    if (!schedDateTime) {
      return toast.error('Please select a date and time.');
    }
    if (new Date(schedDateTime) <= new Date()) {
      return toast.error('Scheduled time must be in the future.');
    }
    if (schedPassword && schedPassword.trim().length < 4) {
      return toast.error('Room password must be at least 4 characters.');
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/rooms`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: schedTitle.trim(),
          password: schedPassword,
          scheduledAt: schedDateTime,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        return toast.error(data.error || 'Failed to schedule meeting');
      }

      toast.success('Meeting scheduled successfully!');
      setSchedTitle('');
      setSchedDateTime('');
      setSchedPassword('');
      fetchData();
    } catch {
      toast.error('Network error while scheduling');
    } finally {
      setSubmitting(false);
    }
  };

  // 3. Join Room Validation
  const handleJoinRoom = (e) => {
    e.preventDefault();
    const cleanCode = joinCode.trim();
    if (cleanCode.length < 4) {
      return toast.error('Please enter a valid room code.');
    }
    navigate(`/room/${cleanCode}`);
  };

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

  const handleCopyInvite = (meeting) => {
    navigator.clipboard.writeText(buildInviteText(meeting));
    toast.success('Invite details copied to clipboard!');
  };

  const handleWhatsAppShare = (meeting) => {
    const shareUrl = new URL('https://whatsapp.com');
    shareUrl.searchParams.set('text', buildInviteText(meeting));
    window.open(shareUrl.toString(), '_blank', 'noopener,noreferrer');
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
              toast.info('Logged out successfully');
              navigate('/');
            }}
            className="text-sm text-slate-400 hover:text-white cursor-pointer"
          >
            Logout
          </button>
        </div>

        {/* Top 3 Action Cards */}
        <div className="grid md:grid-cols-3 gap-6">
          {/* Instant Meeting */}
          <form onSubmit={createInstantRoom} className="bg-slate-900 p-5 rounded-2xl border border-slate-800 space-y-3">
            <h2 className="text-base font-semibold text-indigo-300">Start Instant Meeting</h2>
            <input
              type="text"
              placeholder="Meeting Title (Optional)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3.5 py-2 text-sm"
            />
            <input
              type="password"
              placeholder="Optional Password (min 4 chars)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3.5 py-2 text-sm"
            />
            <button
              disabled={submitting}
              className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 py-2 rounded-lg text-sm font-medium transition cursor-pointer"
            >
              Create & Join Now
            </button>
          </form>

          {/* Schedule Meeting */}
          <form onSubmit={scheduleRoom} noValidate className="bg-slate-900 p-5 rounded-2xl border border-slate-800 space-y-3">
            <h2 className="text-base font-semibold text-amber-300">Schedule a Meeting</h2>
            <input
              type="text"
              placeholder="Meeting Topic *"
              value={schedTitle}
              onChange={(e) => setSchedTitle(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3.5 py-2 text-sm"
            />
            <input
              type="datetime-local"
              value={schedDateTime}
              onChange={(e) => setSchedDateTime(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3.5 py-2 text-sm text-slate-200"
            />
            <input
              type="password"
              placeholder="Optional Password (min 4 chars)"
              value={schedPassword}
              onChange={(e) => setSchedPassword(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3.5 py-2 text-sm"
            />
            <button
              disabled={submitting}
              className="w-full bg-amber-600 hover:bg-amber-500 disabled:opacity-50 py-2 rounded-lg text-sm font-medium transition cursor-pointer"
            >
              Schedule Meeting
            </button>
          </form>

          {/* Join Room */}
          <form onSubmit={handleJoinRoom} className="bg-slate-900 p-5 rounded-2xl border border-slate-800 flex flex-col justify-between space-y-3">
            <div className="space-y-3">
              <h2 className="text-base font-semibold text-emerald-300">Join Existing Room</h2>
              <input
                type="text"
                placeholder="Enter Room Code *"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3.5 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full bg-emerald-600 hover:bg-emerald-500 py-2 rounded-lg text-sm font-medium transition cursor-pointer"
            >
              Join Meeting
            </button>
          </form>
        </div>

        {/* Upcoming Scheduled Meetings */}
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

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => handleWhatsAppShare(meeting)}
                      className="text-xs bg-green-600 hover:bg-green-500 text-white px-3 py-2 rounded-lg font-medium transition cursor-pointer"
                    >
                      WhatsApp Share
                    </button>
                    <button
                      onClick={() => handleCopyInvite(meeting)}
                      className="text-xs bg-slate-700 hover:bg-slate-600 text-white px-3 py-2 rounded-lg font-medium transition cursor-pointer"
                    >
                      Copy Invite
                    </button>
                    <button
                      onClick={() => navigate(`/room/${meeting.room_code}`)}
                      className="text-xs bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg font-medium transition cursor-pointer"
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
                    className="text-xs bg-slate-700 hover:bg-slate-600 px-3 py-1.5 rounded-md cursor-pointer"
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
