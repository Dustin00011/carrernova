import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { collection, query, where, orderBy, getDocs } from 'firebase/firestore';
import { db } from '../firebase/config';
import { Link } from 'react-router-dom';

function ApplicationTracker() {
  const { currentUser } = useAuth();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('All');

  useEffect(() => {
    fetchApplications();
  }, [currentUser]);

  const fetchApplications = async () => {
    if (!currentUser) return;
    setLoading(true);
    try {
      const q = query(
        collection(db, 'applications'),
        where('userId', '==', currentUser.uid)
      );
      const snap = await getDocs(q);
      const apps = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      // Sort client-side to avoid needing a composite index
      apps.sort((a, b) => b.appliedAt?.seconds - a.appliedAt?.seconds);
      
      setApplications(apps);
    } catch (err) {
      console.error("Error fetching applications:", err);
    } finally {
      setLoading(false);
    }
  };

  const getStatusClass = (status) => {
    switch (status) {
      case 'Applied': return 'bg-primary/20 text-primary border border-primary/30';
      case 'Under Review': return 'bg-orange-500/20 text-orange-400 border border-orange-500/30';
      case 'Accepted': return 'bg-green-500/20 text-green-400 border border-green-500/30';
      case 'Rejected': return 'bg-red-500/20 text-red-400 border border-red-500/30';
      default: return 'bg-secondary/20 text-secondary border border-secondary/30';
    }
  };

  const filteredApps = filterStatus === 'All' ? applications : applications.filter(a => a.status === filterStatus);

  return (
    <div className="flex-1 bg-background text-on-surface">
      <main className="max-w-container-max mx-auto px-gutter py-xl min-h-[calc(100vh-140px)]">
        {/*  Header Section  */}
        <div className="flex items-center gap-sm mb-xl">
          <h1 className="font-headline-lg text-headline-lg text-on-surface">My Applications</h1>
          <span className="bg-primary px-sm py-xs rounded-full font-label-md text-label-md text-white">{applications.length}</span>
        </div>

        {/*  Filter Bar  */}
        <div className="bg-surface border border-outline-variant rounded-xl p-md flex flex-col md:flex-row gap-md items-center mb-xl">
          <div className="relative w-full md:flex-grow">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-secondary">search</span>
            <input className="w-full pl-10 pr-4 py-2 border border-outline-variant rounded-lg bg-surface-container-highest focus:border-primary focus:ring-1 focus:ring-primary outline-none font-body-md text-body-md text-on-surface placeholder-secondary/60" placeholder="Search applications..." type="text" />
          </div>
          <div className="flex gap-md w-full md:w-auto">
            <select 
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="flex-1 md:w-40 px-3 py-2 border border-outline-variant rounded-lg bg-surface-container-highest font-body-md text-body-md text-on-surface focus:border-primary outline-none"
            >
              <option value="All">Status: All</option>
              <option value="Applied">Applied</option>
              <option value="Under Review">Under Review</option>
              <option value="Accepted">Accepted</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>
        </div>

        {/*  Applications List  */}
        <div className="flex flex-col gap-md">
          {loading ? (
             <div className="flex justify-center py-xl"><span className="material-symbols-outlined animate-spin text-[48px] text-primary">autorenew</span></div>
          ) : filteredApps.length > 0 ? (
            filteredApps.map(app => (
              <div key={app.id} className="bg-surface border border-outline-variant rounded-xl p-md flex flex-col md:flex-row md:items-center gap-md hover:border-primary/50 transition-all duration-200">
                <div className="w-12 h-12 rounded-lg bg-surface-container-high flex items-center justify-center overflow-hidden border border-outline-variant">
                  <span className="material-symbols-outlined text-secondary">work</span>
                </div>
                <div className="flex-grow">
                  <h3 className="font-headline-sm text-headline-sm text-on-surface">{app.jobTitle}</h3>
                  <div className="flex flex-wrap items-center gap-sm mt-xs">
                    <span className="font-body-md text-body-md text-secondary">{app.company}</span>
                    <span className="w-1 h-1 rounded-full bg-outline-variant"></span>
                    <span className="font-body-sm text-body-sm text-secondary/70">
                      Applied on {app.appliedAt ? new Date(app.appliedAt.seconds * 1000).toLocaleDateString() : 'Just now'}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-md">
                  {app.matchPercentage && (
                    <span className="px-3 py-1 bg-secondary-container/20 text-secondary-container rounded-full font-label-sm text-label-sm border border-secondary-container/30">
                      {app.matchPercentage}% Match
                    </span>
                  )}
                  <span className={`px-3 py-1 rounded-full font-label-sm text-label-sm ${getStatusClass(app.status)}`}>
                    {app.status}
                  </span>
                  <Link to={`/jobs/${app.jobId}`} className="ml-auto md:ml-0 px-4 py-2 border border-outline text-on-surface font-label-md text-label-md rounded-lg hover:bg-surface-container-highest transition-colors">
                    View Details
                  </Link>
                </div>
              </div>
            ))
          ) : (
            <div className="flex flex-col items-center justify-center py-xxl text-center border-2 border-dashed border-outline-variant rounded-xl bg-surface-container-low mt-xl">
              <div className="w-20 h-20 bg-surface rounded-full flex items-center justify-center mb-md border border-outline-variant">
                <span className="material-symbols-outlined text-secondary text-4xl">work_history</span>
              </div>
              <h2 className="font-headline-md text-headline-md text-on-surface">No applications yet</h2>
              <p className="font-body-md text-body-md text-secondary mt-xs max-w-sm">Start your career journey by exploring thousands of job opportunities curated for you.</p>
              <Link to="/jobs" className="mt-lg px-xl py-2 bg-primary text-on-primary rounded-lg font-label-md text-label-md hover:opacity-90 transition-opacity">Browse Jobs</Link>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default ApplicationTracker;
