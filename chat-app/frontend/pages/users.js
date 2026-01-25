import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { useAuth } from './_app';

export default function Users() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user, token, logout } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!token) { router.push('/signin'); return; }
    fetch('/api/users', { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => res.json())
      .then((data) => { setUsers(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, [token, router]);

  if (loading) return <div>Loading...</div>;

  return (
    <div style={{ maxWidth: 600, margin: '20px auto', padding: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h1>{user?.gender === 'male' ? 'Female' : 'Male'} Users</h1>
        <div><Link href="/chatrooms" style={{ marginRight: 15 }}>My Chats</Link><button onClick={logout} style={{ cursor: 'pointer' }}>Logout</button></div>
      </div>
      <p style={{ marginBottom: 20 }}>Welcome, {user?.name}!</p>
      {users.length === 0 ? <p>No users found.</p> : (
        <div>{users.map((u) => (
          <div key={u.id} style={{ border: '1px solid #ccc', padding: 15, marginBottom: 10, borderRadius: 5 }}>
            <div style={{ display: 'flex', alignItems: 'center' }}>
              {u.avatar_url && <img src={u.avatar_url} alt={u.name} style={{ width: 50, height: 50, borderRadius: 25, marginRight: 15 }} />}
              <div style={{ flex: 1 }}><h3 style={{ margin: 0 }}>{u.name}</h3><p style={{ margin: '5px 0', color: '#666' }}>{u.age} years old</p></div>
              <Link href={`/users/${u.id}`} style={{ padding: '8px 16px', background: '#0070f3', color: 'white', textDecoration: 'none', borderRadius: 5 }}>View Profile</Link>
            </div>
          </div>
        ))}</div>
      )}
    </div>
  );
}
