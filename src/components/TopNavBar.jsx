import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { auth, db } from '../firebase/config';
import { signOut } from 'firebase/auth';
import { collection, query, where, orderBy, limit, onSnapshot, doc, updateDoc, getDoc } from 'firebase/firestore';

export default function TopNavBar() {
  const { currentUser, userRole } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const notifRef = useRef(null);

  useEffect(() => {
    const fetchUser = async () => {
      if (currentUser) {
        try {
          const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
          if (userDoc.exists() && userDoc.data().displayName) {
            setDisplayName(userDoc.data().displayName);
          } else if (currentUser.displayName) {
            setDisplayName(currentUser.displayName);
          } else {
            setDisplayName(currentUser.email?.split('@')[0] || 'User');
          }
        } catch (err) {
          console.error('Error fetching user', err);
          setDisplayName(currentUser.email?.split('@')[0] || 'User');
        }
      }
    };
    fetchUser();
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    const q = query(
      collection(db, 'notifications'),
      where('userId', '==', currentUser.uid),
      orderBy('createdAt', 'desc'),
      limit(10)
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const notifs = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      setNotifications(notifs);
    });
    return () => unsubscribe();
  }, [currentUser]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate('/');
    } catch (error) {
      console.error('Failed to log out', error);
    }
  };

  const markAsRead = async (id, e) => {
    if (e && e.stopPropagation) e.stopPropagation();
    try {
      await updateDoc(doc(db, 'notifications', id), { read: true });
    } catch (err) {
      console.error(err);
    }
  };

  const navLinkClass = (path) => {
    const isActive = location.pathname.startsWith(path) && path !== '/';
    const isHome = location.pathname === '/' && path === '/';
    if (isActive || isHome) {
      return "text-primary font-bold border-b-2 border-primary pb-1 font-body-md text-body-md";
    }
    return "text-secondary hover:text-primary transition-colors font-body-md text-body-md";
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <header className="bg-surface/90 backdrop-blur-md w-full top-0 sticky z-50 border-b border-outline-variant transition-colors duration-300">
      <div className="flex justify-between items-center h-16 px-gutter max-w-container-max mx-auto">
        <Link to="/" className="flex items-center gap-sm">
          <img alt="CareerNova Logo" className="h-8 w-8 object-contain" src="/logo.svg" />
          <span className="font-headline-md text-headline-md font-bold text-primary">CareerNova</span>
        </Link>
        <nav className="hidden md:flex items-center gap-xl">
          {currentUser ? (
            <>
              {userRole === 'admin' && (
                <Link className={navLinkClass('/admin')} to="/admin">Admin Panel</Link>
              )}
              {userRole === 'recruiter' ? (
                <Link className={navLinkClass('/dashboard/recruiter')} to="/dashboard/recruiter">Recruiter Dashboard</Link>
              ) : (
                <Link className={navLinkClass('/dashboard/student')} to="/dashboard/student">Dashboard</Link>
              )}
              <Link className={navLinkClass('/profile')} to="/profile">Profile</Link>
              <Link className={navLinkClass('/resume')} to="/resume">Resume Analyzer</Link>
              <Link className={navLinkClass('/jobs')} to="/jobs">Job Matcher</Link>
              <Link className={navLinkClass('/applications')} to="/applications">Applications</Link>
            </>
          ) : (
            <>
              <Link className={navLinkClass('/')} to="/">Home</Link>
              <Link className={navLinkClass('/resume')} to="/resume">Resume Analyzer</Link>
              <Link className={navLinkClass('/jobs')} to="/jobs">Jobs</Link>
            </>
          )}
        </nav>
        <div className="flex items-center gap-md relative">
          {currentUser ? (
            <>
              <div className="relative" ref={notifRef}>
                <button 
                  onClick={() => setShowNotifications(!showNotifications)}
                  className="p-2 text-secondary hover:text-primary transition-colors relative flex items-center justify-center rounded-full hover:bg-surface-container"
                >
                  <span className="material-symbols-outlined">notifications</span>
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 bg-error text-white text-[10px] font-bold w-4 h-4 flex items-center justify-center rounded-full">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {showNotifications && (
                  <div className="absolute right-0 mt-2 w-80 bg-surface-container-highest/95 backdrop-blur-xl border border-outline-variant rounded-xl shadow-2xl z-50 overflow-hidden flex flex-col max-h-96 animate-fade-in-up" style={{ animationDuration: '0.2s', transformOrigin: 'top right' }}>
                    <div className="p-3 border-b border-outline-variant flex justify-between items-center bg-surface-container">
                      <h3 className="font-bold text-on-surface">Notifications</h3>
                      {unreadCount > 0 && (
                        <button 
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            Promise.all(notifications.map(n => !n.read ? markAsRead(n.id) : Promise.resolve()));
                          }}
                          className="text-xs text-primary hover:underline"
                        >
                          Mark all as read
                        </button>
                      )}
                    </div>
                    <div className="overflow-y-auto flex-1">
                      {notifications.length === 0 ? (
                        <div className="p-4 text-center text-secondary text-sm">No notifications yet.</div>
                      ) : (
                        notifications.map(notif => (
                          <div 
                            key={notif.id} 
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              if (!notif.read) markAsRead(notif.id);
                              if (notif.link) {
                                navigate(notif.link);
                                setShowNotifications(false);
                              }
                            }}
                            className={`p-4 border-b border-outline-variant/50 cursor-pointer transition-colors ${notif.read ? 'bg-surface opacity-75' : 'bg-surface-container-high hover:bg-surface-container-highest'}`}
                          >
                            <div className="flex justify-between items-start mb-1">
                              <h4 className={`text-sm ${notif.read ? 'font-medium text-secondary' : 'font-bold text-on-surface'}`}>{notif.title}</h4>
                              {!notif.read && <span className="w-2 h-2 bg-primary rounded-full mt-1.5"></span>}
                            </div>
                            <p className="text-xs text-on-surface-variant line-clamp-2">{notif.message}</p>
                            <p className="text-[10px] text-secondary mt-2">
                              {notif.createdAt?.toDate().toLocaleDateString() || 'Just now'}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <span className="hidden lg:inline text-secondary text-sm font-medium">{displayName}</span>
              <button onClick={handleLogout} className="hidden md:block text-error font-label-md hover:underline">Logout</button>
            </>
          ) : (
            <>
              <Link to="/login" className="hidden sm:block text-secondary font-label-md text-label-md hover:text-primary transition-standard">Sign In</Link>
              <Link to="/signup" className="hidden sm:flex bg-primary text-white px-lg py-sm rounded-lg font-label-md text-label-md hover:opacity-90 transition-standard items-center justify-center">Sign Up</Link>
            </>
          )}

          {/* Hamburger Mobile Menu Toggle */}
          <button 
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="md:hidden p-2 text-secondary hover:text-primary transition-colors flex items-center justify-center rounded-md"
          >
            <span className="material-symbols-outlined">{isMobileMenuOpen ? 'close' : 'menu'}</span>
          </button>
        </div>
      </div>

      {/* Mobile Hamburger Menu Dropdown */}
      {isMobileMenuOpen && (
        <div className="md:hidden absolute top-16 left-0 w-full bg-surface-container border-b border-outline-variant shadow-lg animate-fade-in-up" style={{ animationDuration: '0.2s', transformOrigin: 'top' }}>
          <nav className="flex flex-col p-4 space-y-4">
            {currentUser ? (
              <>
                {userRole === 'admin' && (
                  <Link onClick={() => setIsMobileMenuOpen(false)} className={navLinkClass('/admin')} to="/admin">Admin Panel</Link>
                )}
                {userRole === 'recruiter' ? (
                  <Link onClick={() => setIsMobileMenuOpen(false)} className={navLinkClass('/dashboard/recruiter')} to="/dashboard/recruiter">Recruiter Dashboard</Link>
                ) : (
                  <Link onClick={() => setIsMobileMenuOpen(false)} className={navLinkClass('/dashboard/student')} to="/dashboard/student">Dashboard</Link>
                )}
                <Link onClick={() => setIsMobileMenuOpen(false)} className={navLinkClass('/profile')} to="/profile">Profile</Link>
                <Link onClick={() => setIsMobileMenuOpen(false)} className={navLinkClass('/resume')} to="/resume">Resume Analyzer</Link>
                <Link onClick={() => setIsMobileMenuOpen(false)} className={navLinkClass('/jobs')} to="/jobs">Job Matcher</Link>
                <Link onClick={() => setIsMobileMenuOpen(false)} className={navLinkClass('/applications')} to="/applications">Applications</Link>
                <hr className="border-outline-variant my-2" />
                <button onClick={() => { handleLogout(); setIsMobileMenuOpen(false); }} className="text-left text-error font-label-md hover:underline py-2">Logout</button>
              </>
            ) : (
              <>
                <Link onClick={() => setIsMobileMenuOpen(false)} className={navLinkClass('/')} to="/">Home</Link>
                <Link onClick={() => setIsMobileMenuOpen(false)} className={navLinkClass('/resume')} to="/resume">Resume Analyzer</Link>
                <Link onClick={() => setIsMobileMenuOpen(false)} className={navLinkClass('/jobs')} to="/jobs">Jobs</Link>
                <hr className="border-outline-variant my-2" />
                <Link onClick={() => setIsMobileMenuOpen(false)} to="/login" className="text-secondary font-label-md text-label-md">Sign In</Link>
                <Link onClick={() => setIsMobileMenuOpen(false)} to="/signup" className="text-primary font-bold font-label-md text-label-md">Sign Up</Link>
              </>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
