import React, { useState } from 'react';
import { sendEmailVerification, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { auth } from '../lib/firebase';

export function DemoLogin() {
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState('');

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setMsg('Signing in...');
    try {
      const { user } = await signInWithEmailAndPassword(auth, String(data.get('email')), String(data.get('password')));
      if (!user.emailVerified) {
        await sendEmailVerification(user);
        await signOut(auth);
        setMsg('Verification email sent. Click its link, then log in again.');
        return;
      }
      setOpen(false);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Login failed.');
    }
  };

  const field = 'w-full border border-gray-300 rounded-lg px-3 py-2 mb-3';
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="text-sm text-white/90 whitespace-nowrap cursor-pointer">
        Demo login
      </button>
      {open && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={submit} className="bg-white text-[#18181B] rounded-xl p-6 w-full max-w-sm">
            <h2 className="text-lg font-bold mb-4">Demo login</h2>
            <input name="email" type="email" placeholder="Email" required className={field} />
            <input name="password" type="password" placeholder="Password" required className={field} />
            {msg && <p className="text-sm mb-3 break-words">{msg}</p>}
            <button className="bg-[#E66A00] text-white rounded-lg px-4 py-2 mr-3 cursor-pointer">Log in</button>
            <button type="button" onClick={() => setOpen(false)} className="cursor-pointer">Close</button>
          </form>
        </div>
      )}
    </>
  );
}