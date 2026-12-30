import React, { useState } from 'react';
import { createUserWithEmailAndPassword, sendEmailVerification, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { auth } from '../lib/firebase';

// Evaluator account shown on screen. Replace these two values with your demo account.
const DEMO_EMAIL = 'gandhiramakrishnan398+mentor@gmail.com';
const DEMO_PASSWORD = '123456789';

export function DemoLogin() {
  const [open, setOpen] = useState(false);
  const [signup, setSignup] = useState(false);
  const [msg, setMsg] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setMsg(signup ? 'Creating account...' : 'Signing in...');
    try {
      if (signup) {
        const { user } = await createUserWithEmailAndPassword(auth, email, password);
        await sendEmailVerification(user);
        await signOut(auth);
        setSignup(false);
        setMsg('Account created. Click the verification link sent to your email, then log in here.');
        return;
      }
      const { user } = await signInWithEmailAndPassword(auth, email, password);
      if (!user.emailVerified) {
        await sendEmailVerification(user);
        await signOut(auth);
        setMsg('Please verify your email first. A new verification link was sent.');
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
            <h2 className="text-lg font-bold mb-3">{signup ? 'Create account' : 'Log in'}</h2>
            <div className="bg-[#FFF4E8] border border-[#E66A00]/30 rounded-lg p-3 mb-4 text-sm">
              <p className="font-semibold mb-1">Evaluator demo account</p>
              <p className="break-all">Email: <span className="font-mono">{DEMO_EMAIL}</span></p>
              <p>Password: <span className="font-mono">{DEMO_PASSWORD}</span></p>
              <button type="button" className="mt-2 text-[#E66A00] font-semibold cursor-pointer"
                onClick={() => { setSignup(false); setEmail(DEMO_EMAIL); setPassword(DEMO_PASSWORD); }}>
                Fill these in
              </button>
            </div>
            <input type="email" placeholder="Email" required value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
            <input type="password" placeholder="Password (6+ characters)" required minLength={6} value={password}
              onChange={(e) => setPassword(e.target.value)} className={field} />
            {msg && <p className="text-sm mb-3 break-words">{msg}</p>}
            <button className="bg-[#E66A00] text-white rounded-lg px-4 py-2 mr-3 cursor-pointer">{signup ? 'Sign up' : 'Log in'}</button>
            <button type="button" onClick={() => setOpen(false)} className="cursor-pointer">Close</button>
            <p className="text-sm mt-4">
              {signup ? 'Already have an account? ' : 'New here? '}
              <button type="button" className="text-[#E66A00] font-semibold cursor-pointer" onClick={() => { setSignup(!signup); setMsg(''); }}>
                {signup ? 'Log in' : 'Create an account'}
              </button>
            </p>
          </form>
        </div>
      )}
    </>
  );
}