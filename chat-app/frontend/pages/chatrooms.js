import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { useAuth } from './_app';

export default function ChatRooms() {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const { token, logout } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!token) { router.push('/signin'); return; }
    fetch('/api/chatrooms', { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => res.json())
      .then((data) => { setRooms(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, [token, router]);

  if (loading) return <div>Loading...</div>;

  return (
    <div style={{ maxWidth: 600, margin: '20px auto', padding: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h1>My Chats</h1>
        <div><Link href="/users" style={{ marginRight: 15 }}>Find Users</Link><button onClick={logout} style={{ cursor: 'pointer' }}>Logout</button></div>
      </div>
      {rooms.length === 0 ? <p>No chats yet. <Link href="/users">Find someone to chat with!</Link></p> : (
        <div>{rooms.map((room) => (
          <Link key={room.id} href={`/chat/${room.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
            <div style={{ border: '1px solid #ccc', padding: 15, marginBottom: 10, borderRadius: 5, cursor: 'pointer' }}>
              <div style={{ display: 'flex', alignItems: 'center' }}>
                {room.partner_avatar && <img src={room.partner_avatar} alt={room.partner_name} style={{ width: 50, height: 50, borderRadius: 25, marginRight: 15 }} />}
                <div><h3 style={{ margin: 0 }}>{room.partner_name}</h3></div>
              </div>
            </div>
          </Link>
        ))}</div>
      )}
    </div>
  );
}
