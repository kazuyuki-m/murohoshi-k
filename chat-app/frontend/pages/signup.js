import { useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { useAuth } from './_app';

export default function SignUp() {
  const [form, setForm] = useState({ email: '', password: '', name: '', gender: 'male', age: '', profile: '' });
  const [error, setError] = useState('');
  const { login } = useAuth();
  const router = useRouter();

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const res = await fetch('/api/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, age: parseInt(form.age) }),
    });

    const data = await res.json();
    if (res.ok) {
      const signinRes = await fetch('/api/signin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.email, password: form.password }),
      });
      const signinData = await signinRes.json();
      if (signinRes.ok) {
        login(signinData.token, signinData.user);
        router.push('/users');
      }
    } else {
      setError(data.error || 'Sign up failed');
    }
  };

  return (
    <div style={{ maxWidth: 400, margin: '50px auto', padding: 20 }}>
      <h1>Sign Up</h1>
      {error && <p style={{ color: 'red' }}>{error}</p>}
      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: 15 }}><label>Email:</label><input type="email" name="email" value={form.email} onChange={handleChange} required style={{ width: '100%', padding: 8, marginTop: 5 }} /></div>
        <div style={{ marginBottom: 15 }}><label>Password:</label><input type="password" name="password" value={form.password} onChange={handleChange} required style={{ width: '100%', padding: 8, marginTop: 5 }} /></div>
        <div style={{ marginBottom: 15 }}><label>Name:</label><input type="text" name="name" value={form.name} onChange={handleChange} required style={{ width: '100%', padding: 8, marginTop: 5 }} /></div>
        <div style={{ marginBottom: 15 }}><label>Gender:</label><select name="gender" value={form.gender} onChange={handleChange} style={{ width: '100%', padding: 8, marginTop: 5 }}><option value="male">Male</option><option value="female">Female</option></select></div>
        <div style={{ marginBottom: 15 }}><label>Age:</label><input type="number" name="age" value={form.age} onChange={handleChange} required min="1" style={{ width: '100%', padding: 8, marginTop: 5 }} /></div>
        <div style={{ marginBottom: 15 }}><label>Profile:</label><textarea name="profile" value={form.profile} onChange={handleChange} rows={4} style={{ width: '100%', padding: 8, marginTop: 5 }} /></div>
        <button type="submit" style={{ width: '100%', padding: 10, cursor: 'pointer' }}>Sign Up</button>
      </form>
      <p style={{ marginTop: 20, textAlign: 'center' }}>Already have an account? <Link href="/signin">Sign In</Link></p>
    </div>
  );
}
