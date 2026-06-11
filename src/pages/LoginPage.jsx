import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { auth, db } from '../firebase/config';
import { signInWithEmailAndPassword, signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const navigate = useNavigate();

  const handleRoleRedirect = async (user) => {
    try {
      const docRef = doc(db, 'users', user.uid);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const role = docSnap.data().role;
        if (role === 'student') navigate('/dashboard/student');
        else if (role === 'recruiter') navigate('/dashboard/recruiter');
        else navigate('/admin');
      } else {
        // If no role, assume student
        navigate('/dashboard/student');
      }
    } catch (err) {
      navigate('/dashboard/student');
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      setError('');
      setLoading(true);
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      await handleRoleRedirect(userCredential.user);
    } catch (err) {
      let errorMessage = "Failed to log in. Please try again.";
      if (err.code === 'auth/invalid-credential' || err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password') {
        errorMessage = "Incorrect email or password.";
      } else if (err.code === 'auth/too-many-requests') {
        errorMessage = "Too many failed attempts. Please try again later.";
      } else if (err.code === 'auth/invalid-email') {
        errorMessage = "Please enter a valid email address.";
      } else if (err.code === 'auth/network-request-failed') {
        errorMessage = "Network error. Please check your connection.";
      }
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      setError('');
      setLoading(true);
      const provider = new GoogleAuthProvider();
      const userCredential = await signInWithPopup(auth, provider);
      const user = userCredential.user;
      
      // Ensure user document exists in firestore. If not, create as student
      const docRef = doc(db, 'users', user.uid);
      const docSnap = await getDoc(docRef);
      if (!docSnap.exists()) {
        await setDoc(docRef, {
          userId: user.uid,
          name: user.displayName || 'User',
          email: user.email,
          role: 'student', // Default role for Google logins if they didn't signup through signup page
          profilePic: user.photoURL || ''
        });
      }

      await handleRoleRedirect(user);
    } catch (err) {
      if (err.code !== 'auth/popup-closed-by-user') {
        setError('Google Sign-In failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-background min-h-screen flex items-center justify-center p-gutter transition-colors duration-300 dark text-on-surface">
      <main className="w-full max-w-[440px]">
        <div className="login-card bg-surface-container border border-outline-variant rounded-xl p-xl flex flex-col items-center">
          {/* Top: Brand Logo & Heading */}
          <div className="flex flex-col items-center mb-xl w-full text-center">
            <img alt="CareerNova Logo" className="w-12 h-12 mb-md object-contain" src="/logo.svg" />
            <h1 className="font-headline-md text-headline-md text-on-surface mb-xs">Welcome Back</h1>
            <p className="font-body-sm text-body-sm text-on-surface-variant">Login to your account</p>
          </div>

          {error && <div className="w-full bg-error/10 text-error p-md rounded-lg mb-lg font-body-sm text-center">{error}</div>}

          {/* Login Form */}
          <form className="w-full space-y-md" onSubmit={handleLogin}>
            <div className="flex flex-col space-y-xs">
              <label className="font-label-md text-label-md text-on-surface-variant" htmlFor="email">Email</label>
              <input required value={email} onChange={e => setEmail(e.target.value)} className="w-full h-10 px-md rounded-lg border border-outline-variant bg-slate-900/50 text-on-surface font-body-md focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all duration-200 placeholder-on-surface-variant/50" id="email" placeholder="name@example.com" type="email" />
            </div>

            <div className="flex flex-col space-y-xs">
              <div className="flex justify-between items-center">
                <label className="font-label-md text-label-md text-on-surface-variant" htmlFor="password">Password</label>
                <Link className="font-label-sm text-label-sm text-primary hover:text-secondary transition-colors" to="#">Forgot Password?</Link>
              </div>
              <div className="relative group">
                <input required value={password} onChange={e => setPassword(e.target.value)} className="w-full h-10 px-md pr-10 rounded-lg border border-outline-variant bg-slate-900/50 text-on-surface font-body-md focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all duration-200 placeholder-on-surface-variant/50" id="password" placeholder="Enter your password" type={showPassword ? "text" : "password"} />
                <button className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface transition-colors" onClick={() => setShowPassword(!showPassword)} type="button">
                  <span className="material-symbols-outlined text-[20px]">{showPassword ? 'visibility_off' : 'visibility'}</span>
                </button>
              </div>
            </div>

            <button disabled={loading} className="w-full h-10 bg-primary text-on-primary font-label-md text-label-md rounded-lg hover:brightness-110 active:scale-[0.98] transition-all duration-200 flex items-center justify-center disabled:opacity-50" type="submit">
              {loading ? 'Logging in...' : 'Login'}
            </button>
          </form>

          {/* Divider */}
          <div className="w-full flex items-center py-xl">
            <div className="flex-grow border-t border-outline-variant/30"></div>
            <span className="px-md font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">or</span>
            <div className="flex-grow border-t border-outline-variant/30"></div>
          </div>

          {/* Social Action: Google Login */}
          <button onClick={handleGoogleLogin} disabled={loading} className="w-full h-10 bg-slate-800/50 border border-outline-variant text-on-surface font-label-md text-label-md rounded-lg hover:bg-slate-800 active:scale-[0.98] transition-all duration-200 flex items-center justify-center space-x-sm disabled:opacity-50" type="button">
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"></path>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"></path>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"></path>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.66l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"></path>
            </svg>
            <span>Continue with Google</span>
          </button>

          {/* Footer: Sign Up Link */}
          <div className="mt-xl text-center">
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Don't have an account? <Link className="text-primary font-label-md hover:text-secondary transition-colors" to="/signup">Sign Up</Link>
            </p>
          </div>
        </div>
        
        {/* System Status/Metadata */}
        <div className="mt-lg text-center opacity-40">
          <p className="font-label-sm text-label-sm text-on-surface-variant">© 2026 CareerNova. Standard secure encryption applied.</p>
        </div>
      </main>
    </div>
  );
}
