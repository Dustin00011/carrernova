import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { auth, db } from '../firebase/config';
import { signOut } from 'firebase/auth';
import { collection, query, where, orderBy, limit, onSnapshot, doc, updateDoc, getDoc } from 'firebase/firestore';

export default function Sidebar() {
  const { currentUser, userRole } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [userData, setUserData] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const notifRef = React.useRef(null);

  useEffect(() => {
    const fetchUserData = async () => {
      if (currentUser?.uid) {
        try {
          const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
          if (userDoc.exists()) {
            setUserData(userDoc.data());
          }
        } catch (error) {
          console.error("Error fetching user data:", error);
        }
      }
    };
    fetchUserData();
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

  const markAsRead = async (id, e) => {
    if (e && e.stopPropagation) e.stopPropagation();
    try {
      await updateDoc(doc(db, 'notifications', id), { read: true });
    } catch (err) {
      console.error(err);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate('/');
    } catch (error) {
      console.error('Failed to log out', error);
    }
  };

  const navLinkClass = (path) => {
    const isActive = location.pathname.startsWith(path) && path !== '/';
    const base = "flex flex-col md:flex-row items-center md:justify-start gap-xs md:gap-md p-sm md:px-lg md:py-md rounded-lg transition-all duration-200 w-full";
    if (isActive) {
      return `${base} bg-primary/10 text-primary font-bold`;
    }
    return `${base} text-secondary hover:bg-surface-container hover:text-on-surface`;
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  if (!currentUser) return null;

  return (
    <>
      {/* Desktop Sidebar (Left) */}
      <aside className="hidden md:flex flex-col w-64 h-screen bg-surface border-r border-outline-variant sticky top-0 shrink-0 z-40 overflow-y-auto">
        <div className="p-xl border-b border-outline-variant flex items-center gap-sm">
          <img alt="CareerNova Logo" className="h-8 w-8 object-contain" src="/logo.svg" />
          <span className="font-headline-md text-headline-md font-bold text-primary">CareerNova</span>
        </div>
        
        <nav className="flex-1 py-lg px-md space-y-sm">
          {userRole === 'admin' && (
            <Link className={navLinkClass('/admin')} to="/admin">
              <span className="material-symbols-outlined">admin_panel_settings</span>
              <span>Admin Panel</span>
            </Link>
          )}
          {userRole === 'recruiter' ? (
            <Link className={navLinkClass('/dashboard/recruiter')} to="/dashboard/recruiter">
              <span className="material-symbols-outlined">dashboard</span>
              <span>Dashboard</span>
            </Link>
          ) : (
            <Link className={navLinkClass('/dashboard/student')} to="/dashboard/student">
              <span className="material-symbols-outlined">dashboard</span>
              <span>Dashboard</span>
            </Link>
          )}
          <Link className={navLinkClass('/profile')} to="/profile">
            <span className="material-symbols-outlined">person</span>
            <span>Profile</span>
          </Link>
          <Link className={navLinkClass('/resume')} to="/resume">
            <span className="material-symbols-outlined">description</span>
            <span>Resume Analyzer</span>
          </Link>
          <hr className="border-outline-variant my-md" />
          {/* External Links back to TopNavBar pages */}
          <Link className={navLinkClass('/jobs')} to="/jobs">
            <span className="material-symbols-outlined">work</span>
            <span>Jobs</span>
          </Link>
          <Link className={navLinkClass('/applications')} to="/applications">
            <span className="material-symbols-outlined">fact_check</span>
            <span>Applications</span>
          </Link>
        </nav>

        <div className="p-lg border-t border-outline-variant space-y-4">
          <div className="relative" ref={notifRef}>
            <button 
              onClick={() => setShowNotifications(!showNotifications)}
              className="w-full flex items-center justify-between p-2 text-secondary hover:text-primary transition-colors rounded-lg hover:bg-surface-container"
            >
              <div className="flex items-center gap-sm">
                <span className="material-symbols-outlined">notifications</span>
                <span className="font-label-md">Notifications</span>
              </div>
              {unreadCount > 0 && (
                <span className="bg-error text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                  {unreadCount} New
                </span>
              )}
            </button>

            {showNotifications && (
              <div className="absolute bottom-full left-0 mb-2 w-72 bg-surface-container-highest/95 backdrop-blur-xl border border-outline-variant rounded-xl shadow-2xl z-50 overflow-hidden flex flex-col max-h-96 animate-fade-in-up" style={{ animationDuration: '0.2s', transformOrigin: 'bottom left' }}>
                <div className="p-3 border-b border-outline-variant flex justify-between items-center bg-surface-container">
                  <h3 className="font-bold text-on-surface text-sm">Notifications</h3>
                  {unreadCount > 0 && (
                    <button 
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        Promise.all(notifications.map(n => !n.read ? markAsRead(n.id) : Promise.resolve()));
                      }}
                      className="text-[10px] text-primary hover:underline"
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
                        className={`p-3 border-b border-outline-variant/50 cursor-pointer transition-colors ${notif.read ? 'bg-surface opacity-75' : 'bg-surface-container-high hover:bg-surface-container-highest'}`}
                      >
                        <div className="flex justify-between items-start mb-1">
                          <h4 className={`text-xs ${notif.read ? 'font-medium text-secondary' : 'font-bold text-on-surface'}`}>{notif.title}</h4>
                          {!notif.read && <span className="w-2 h-2 bg-primary rounded-full mt-1 shrink-0"></span>}
                        </div>
                        <p className="text-[10px] text-on-surface-variant line-clamp-2">{notif.message}</p>
                        <p className="text-[9px] text-secondary mt-1">
                          {notif.createdAt?.toDate().toLocaleDateString() || 'Just now'}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-md overflow-hidden">
            {userData?.photoURL ? (
              <img 
                src={userData.photoURL} 
                alt="Profile" 
                className="w-10 h-10 rounded-full object-cover shrink-0 border border-outline-variant"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-[#3B82F6] flex items-center justify-center shrink-0">
                <span className="text-white font-bold text-lg">
                  {userData?.displayName ? userData.displayName.charAt(0).toUpperCase() : (currentUser?.displayName ? currentUser.displayName.charAt(0).toUpperCase() : 'U')}
                </span>
              </div>
            )}
            <div className="truncate">
              <p className="font-label-md text-label-md text-on-surface truncate">{userData?.displayName || currentUser?.displayName || 'User'}</p>
            </div>
          </div>
          <button onClick={handleLogout} className="w-full flex items-center justify-center gap-sm text-error hover:bg-error/10 py-sm rounded-lg transition-colors font-label-md">
            <span className="material-symbols-outlined">logout</span>
            Logout
          </button>
        </div>
      </aside>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 w-full bg-surface border-t border-outline-variant z-50 flex justify-around items-center px-sm py-xs safe-area-bottom shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)]">
        {userRole === 'admin' && (
          <Link className={navLinkClass('/admin')} to="/admin">
            <span className="material-symbols-outlined text-[24px]">admin_panel_settings</span>
            <span className="text-[10px] mt-1">Admin</span>
          </Link>
        )}
        {userRole === 'recruiter' ? (
          <Link className={navLinkClass('/dashboard/recruiter')} to="/dashboard/recruiter">
            <span className="material-symbols-outlined text-[24px]">dashboard</span>
            <span className="text-[10px] mt-1">Dash</span>
          </Link>
        ) : (
          <Link className={navLinkClass('/dashboard/student')} to="/dashboard/student">
            <span className="material-symbols-outlined text-[24px]">dashboard</span>
            <span className="text-[10px] mt-1">Dash</span>
          </Link>
        )}
        <Link className={navLinkClass('/profile')} to="/profile">
          <span className="material-symbols-outlined text-[24px]">person</span>
          <span className="text-[10px] mt-1">Profile</span>
        </Link>
        <Link className={navLinkClass('/resume')} to="/resume">
          <span className="material-symbols-outlined text-[24px]">description</span>
          <span className="text-[10px] mt-1">Resume</span>
        </Link>
        <Link className={navLinkClass('/jobs')} to="/jobs">
          <span className="material-symbols-outlined text-[24px]">work</span>
          <span className="text-[10px] mt-1">Jobs</span>
        </Link>
      </nav>
      {/* Spacer for mobile bottom nav */}
      <div className="md:hidden h-16 w-full shrink-0"></div>
    </>
  );
}
