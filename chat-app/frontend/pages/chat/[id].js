import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { useAuth } from '../_app';

export default function Chat() {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const { token, user } = useAuth();
  const router = useRouter();
  const { id } = router.query;
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);

  const fetchMessages = async () => {
    if (!token || !id) return;
    const res = await fetch(`/api/chatrooms/${id}/messages`, { headers: { Authorization: `Bearer ${token}` } });
    if (res.ok) { const data = await res.json(); setMessages(data); }
    setLoading(false);
  };

  useEffect(() => {
    if (!token) { router.push('/signin'); return; }
    fetchMessages();
    const interval = setInterval(fetchMessages, 3000);
    return () => clearInterval(interval);
  }, [token, id, router]);

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;
    const res = await fetch(`/api/chatrooms/${id}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ message_type: 'text', content: newMessage }),
    });
    if (res.ok) { setNewMessage(''); fetchMessages(); }
  };

  const sendImage = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('image', file);
    const res = await fetch(`/api/chatrooms/${id}/messages`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: formData });
    if (res.ok) fetchMessages();
    e.target.value = '';
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: 15, borderBottom: '1px solid #ccc', background: '#f5f5f5' }}><Link href="/chatrooms">Back to Chats</Link></div>
      <div style={{ flex: 1, overflowY: 'auto', padding: 20 }}>
        {messages.length === 0 ? <p style={{ textAlign: 'center', color: '#666' }}>No messages yet. Say hello!</p> : messages.map((msg) => (
          <div key={msg.id} style={{ display: 'flex', justifyContent: msg.is_mine ? 'flex-end' : 'flex-start', marginBottom: 15 }}>
            <div style={{ maxWidth: '70%', display: 'flex', flexDirection: msg.is_mine ? 'row-reverse' : 'row', alignItems: 'flex-end' }}>
              {!msg.is_mine && msg.sender_avatar && <img src={msg.sender_avatar} alt={msg.sender_name} style={{ width: 32, height: 32, borderRadius: 16, margin: '0 8px' }} />}
              <div>
                {!msg.is_mine && <div style={{ fontSize: 12, color: '#666', marginBottom: 2 }}>{msg.sender_name}</div>}
                <div style={{ padding: '10px 15px', borderRadius: 18, background: msg.is_mine ? '#0070f3' : '#e5e5e5', color: msg.is_mine ? 'white' : 'black' }}>
                  {msg.message_type === 'image' ? <img src={msg.content} alt="Image" style={{ maxWidth: 200, maxHeight: 200, borderRadius: 10 }} /> : <span style={{ whiteSpace: 'pre-wrap' }}>{msg.content}</span>}
                </div>
                <div style={{ fontSize: 10, color: '#999', marginTop: 2, textAlign: msg.is_mine ? 'right' : 'left' }}>{new Date(msg.created_at).toLocaleTimeString()}</div>
              </div>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>
      <form onSubmit={sendMessage} style={{ padding: 15, borderTop: '1px solid #ccc', display: 'flex', gap: 10 }}>
        <input type="file" accept="image/*" ref={fileInputRef} onChange={sendImage} style={{ display: 'none' }} />
        <button type="button" onClick={() => fileInputRef.current.click()} style={{ padding: '10px 15px', cursor: 'pointer' }}>Image</button>
        <input type="text" value={newMessage} onChange={(e) => setNewMessage(e.target.value)} placeholder="Type a message..." style={{ flex: 1, padding: 10, borderRadius: 20, border: '1px solid #ccc' }} />
        <button type="submit" style={{ padding: '10px 20px', background: '#0070f3', color: 'white', border: 'none', borderRadius: 20, cursor: 'pointer' }}>Send</button>
      </form>
    </div>
  );
}
