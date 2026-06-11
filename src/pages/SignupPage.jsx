import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { auth, db } from '../firebase/config';
import { createUserWithEmailAndPassword, signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';

export default function SignupPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState('student');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const navigate = useNavigate();

  const handleSignup = async (e) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      return setError('Passwords do not match');
    }
    try {
      setError('');
      setLoading(true);
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      
      // Save role and data to Firestore
      await setDoc(doc(db, 'users', user.uid), {
        userId: user.uid,
        name: name,
        email: email,
        role: role,
        profilePic: user.photoURL || ''
      });

      // Redirect based on role
      if (role === 'student') navigate('/dashboard/student');
      else if (role === 'recruiter') navigate('/dashboard/recruiter');
      
    } catch (err) {
      let errorMessage = "Failed to create an account. Please try again.";
      if (err.code === 'auth/email-already-in-use') {
        errorMessage = "An account with this email already exists.";
      } else if (err.code === 'auth/invalid-email') {
        errorMessage = "Please enter a valid email address.";
      } else if (err.code === 'auth/weak-password') {
        errorMessage = "Password is too weak. It must be at least 6 characters.";
      } else if (err.code === 'auth/network-request-failed') {
        errorMessage = "Network error. Please check your connection.";
      }
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignup = async () => {
    try {
      setError('');
      setLoading(true);
      const provider = new GoogleAuthProvider();
      const userCredential = await signInWithPopup(auth, provider);
      const user = userCredential.user;

      // Save to Firestore (only if it doesn't exist, but setDoc with merge handles it)
      await setDoc(doc(db, 'users', user.uid), {
        userId: user.uid,
        name: user.displayName || name || 'User',
        email: user.email,
        role: role, // Default to whatever is selected
        profilePic: user.photoURL || ''
      }, { merge: true });

      if (role === 'student') navigate('/dashboard/student');
      else if (role === 'recruiter') navigate('/dashboard/recruiter');

    } catch (err) {
      if (err.code !== 'auth/popup-closed-by-user') {
        setError('Google Sign-In failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-background min-h-screen flex flex-col dark text-on-surface">
      <main className="flex-grow flex items-center justify-center px-gutter py-xxl">
        <div className="w-full max-w-[480px]">
          <div className="bg-surface-container-highest border border-outline rounded-xl p-xl shadow-xl">
            {/* Header */}
            <div className="flex flex-col items-center mb-xl text-center">
              <img alt="CareerNova" className="w-12 h-12 mb-md" src="/logo.svg" />
              <h1 className="font-headline-lg text-headline-lg text-on-surface mb-xs">Create Account</h1>
              <p className="font-body-md text-body-md text-secondary">Start your career journey today</p>
            </div>
            
            {error && <div className="bg-error/10 text-error p-md rounded-lg mb-lg font-body-sm">{error}</div>}

            {/* Form */}
            <form className="space-y-lg" onSubmit={handleSignup}>
              <div className="space-y-xs">
                <label className="font-label-md text-label-md text-on-surface" htmlFor="name">Full Name</label>
                <input required value={name} onChange={e => setName(e.target.value)} className="w-full h-10 px-md border border-outline bg-slate-900/50 rounded-lg font-body-md text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all placeholder:text-slate-500" id="name" placeholder="John Doe" type="text" />
              </div>
              
              <div className="space-y-xs">
                <label className="font-label-md text-label-md text-on-surface" htmlFor="email">Email Address</label>
                <input required value={email} onChange={e => setEmail(e.target.value)} className="w-full h-10 px-md border border-outline bg-slate-900/50 rounded-lg font-body-md text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all placeholder:text-slate-500" id="email" placeholder="name@example.com" type="email" />
              </div>

              <div className="space-y-md">
                <label className="font-label-md text-label-md text-on-surface">I am a...</label>
                <div className="grid grid-cols-2 gap-md">
                  <button onClick={() => setRole('student')} className={`flex flex-col items-center justify-center p-md border-2 rounded-xl text-center transition-all ${role === 'student' ? 'border-primary bg-primary/10 text-on-surface' : 'border-outline bg-slate-900/50 text-secondary'}`} type="button">
                    <span className="text-2xl mb-xs">🎓</span>
                    <span className="font-label-md text-label-md">Student</span>
                  </button>
                  <button onClick={() => setRole('recruiter')} className={`flex flex-col items-center justify-center p-md border-2 rounded-xl text-center transition-all ${role === 'recruiter' ? 'border-primary bg-primary/10 text-on-surface' : 'border-outline bg-slate-900/50 text-secondary'}`} type="button">
                    <span className="text-2xl mb-xs">🏢</span>
                    <span className="font-label-md text-label-md">Recruiter</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-md">
                <div className="space-y-xs">
                  <label className="font-label-md text-label-md text-on-surface" htmlFor="password">Password</label>
                  <div className="relative">
                    <input required minLength="6" value={password} onChange={e => setPassword(e.target.value)} className="w-full h-10 pl-md pr-10 border border-outline bg-slate-900/50 rounded-lg font-body-md text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all placeholder:text-slate-500" id="password" placeholder="••••••••" type={showPassword ? "text" : "password"} />
                    <button className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary hover:text-on-surface" onClick={() => setShowPassword(!showPassword)} type="button">
                      <span className="material-symbols-outlined text-[20px]">{showPassword ? 'visibility_off' : 'visibility'}</span>
                    </button>
                  </div>
                </div>
                <div className="space-y-xs">
                  <label className="font-label-md text-label-md text-on-surface" htmlFor="confirm_password">Confirm Password</label>
                  <div className="relative">
                    <input required minLength="6" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} className="w-full h-10 pl-md pr-10 border border-outline bg-slate-900/50 rounded-lg font-body-md text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all placeholder:text-slate-500" id="confirm_password" placeholder="••••••••" type={showConfirmPassword ? "text" : "password"} />
                    <button className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary hover:text-on-surface" onClick={() => setShowConfirmPassword(!showConfirmPassword)} type="button">
                      <span className="material-symbols-outlined text-[20px]">{showConfirmPassword ? 'visibility_off' : 'visibility'}</span>
                    </button>
                  </div>
                </div>
              </div>

              <button disabled={loading} className="w-full h-12 bg-primary hover:bg-primary/90 text-on-primary font-label-md text-label-md rounded-lg shadow-lg transition-all transform active:scale-[0.98] disabled:opacity-50" type="submit">
                {loading ? 'Creating...' : 'Create Account'}
              </button>

              <div className="relative flex items-center py-sm">
                <div className="flex-grow border-t border-outline"></div>
                <span className="flex-shrink mx-md font-body-sm text-body-sm text-secondary">or</span>
                <div class="flex-grow border-t border-outline"></div>
              </div>

              <button onClick={handleGoogleSignup} disabled={loading} className="w-full h-12 bg-slate-900/50 border border-outline hover:bg-slate-900 text-on-surface font-label-md text-label-md rounded-lg flex items-center justify-center gap-sm transition-all disabled:opacity-50" type="button">
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"></path>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"></path>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"></path>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"></path>
                </svg>
                Continue with Google
              </button>
            </form>

            <div className="mt-xl pt-lg border-t border-outline text-center">
              <p className="font-body-sm text-body-sm text-secondary">
                Already have an account? <Link className="text-primary font-label-md hover:underline" to="/login">Login</Link>
              </p>
            </div>
          </div>
          
          <footer className="mt-xl flex flex-wrap justify-center gap-md font-body-sm text-body-sm text-secondary opacity-60">
            <Link className="hover:text-on-surface transition-colors" to="#">Privacy Policy</Link>
            <Link className="hover:text-on-surface transition-colors" to="#">Terms of Service</Link>
            <Link className="hover:text-on-surface transition-colors" to="#">Help Center</Link>
            <p>© 2026 CareerNova</p>
          </footer>
        </div>
      </main>
    </div>
  );
}
