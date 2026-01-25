import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { useAuth } from '../_app';

export default function UserProfile() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const { token } = useAuth();
  const router = useRouter();
  const { id } = router.query;

  useEffect(() => {
    if (!token) { router.push('/signin'); return; }
    if (!id) return;
    fetch(`/api/users/${id}`, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => res.json())
      .then((data) => { setProfile(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, [token, id, router]);

  const startChat = async () => {
    const res = await fetch('/api/chatrooms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ target_user_id: parseInt(id) }),
    });
    const data = await res.json();
    if (res.ok) router.push(`/chat/${data.id}`);
  };

  if (loading) return <div>Loading...</div>;
  if (!profile) return <div>User not found</div>;

  return (
    <div style={{ maxWidth: 600, margin: '20px auto', padding: 20 }}>
      <Link href="/users" style={{ display: 'block', marginBottom: 20 }}>Back to Users</Link>
      <div style={{ textAlign: 'center' }}>
        {profile.avatar_url && <img src={profile.avatar_url} alt={profile.name} style={{ width: 120, height: 120, borderRadius: 60, marginBottom: 15 }} />}
        <h1>{profile.name}</h1>
        <p style={{ color: '#666' }}>{profile.gender === 'male' ? 'Male' : 'Female'}, {profile.age} years old</p>
        {profile.profile && <div style={{ marginTop: 20, textAlign: 'left', padding: 15, background: '#f5f5f5', borderRadius: 5 }}><h3>About</h3><p style={{ whiteSpace: 'pre-wrap' }}>{profile.profile}</p></div>}
        <button onClick={startChat} style={{ marginTop: 30, padding: '15px 40px', fontSize: 18, background: '#0070f3', color: 'white', border: 'none', borderRadius: 5, cursor: 'pointer' }}>Start Chat</button>
      </div>
    </div>
  );
}
