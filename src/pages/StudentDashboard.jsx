import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase/config';
import { doc, getDoc, collection, query, where, orderBy, limit, getDocs, onSnapshot } from 'firebase/firestore';
import CountUp from '../components/CountUp';

function StudentDashboard() {
  const { currentUser } = useAuth();
  const [profileName, setProfileName] = useState('');
  const [userData, setUserData] = useState(null);
  
  // Real data state
  const [resumeScore, setResumeScore] = useState(0);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [scoreLoading, setScoreLoading] = useState(true);
  const [scoreError, setScoreError] = useState(null);

  const [activities, setActivities] = useState([]);
  const [activityLoading, setActivityLoading] = useState(true);
  const [activityError, setActivityError] = useState(null);

  useEffect(() => {
    const fetchUserData = async () => {
      if (!currentUser) return;
      try {
        const docRef = doc(db, 'users', currentUser.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          setUserData(data);
          if (data.displayName) {
            setProfileName(data.displayName);
          }
        }
      } catch (err) {
        console.error("Error fetching user data:", err);
      }
    };
    fetchUserData();
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser) return;

    setScoreLoading(true);
    setActivityLoading(true);
    setScoreError(null);
    setActivityError(null);

    const resumesQuery = query(collection(db, 'resumes'), where("userId", "==", currentUser.uid));
    const appsQuery = query(collection(db, 'applications'), where("userId", "==", currentUser.uid));

    let currentResumes = [];
    let currentApps = [];

    const updateActivities = () => {
      let combinedActivity = [];
      currentResumes.forEach(resume => {
        combinedActivity.push({
          id: `res_${resume.id}`,
          type: 'resume',
          text: `📄 Resume uploaded on ${resume.createdAt?.toDate().toLocaleDateString() || 'Recently'}`,
          timestamp: resume.createdAt?.toMillis() || Date.now()
        });
      });
      currentApps.forEach(app => {
        combinedActivity.push({
          id: `app_${app.id}`,
          type: 'application',
          text: `✅ Applied to ${app.jobTitle} on ${app.appliedAt?.toDate().toLocaleDateString() || 'Recently'}`,
          timestamp: app.appliedAt?.toMillis() || Date.now()
        });
      });
      combinedActivity.sort((a, b) => b.timestamp - a.timestamp);
      setActivities(combinedActivity);
      setActivityLoading(false);
    };

    const unsubResumes = onSnapshot(resumesQuery, (snap) => {
      let fetchedResumes = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      fetchedResumes.sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
      
      if (fetchedResumes.length > 0) {
        setResumeScore(fetchedResumes[0].analysis?.score || 0);
        setLastUpdated(fetchedResumes[0].createdAt?.toDate() || new Date());
      } else {
        setResumeScore(0);
        setLastUpdated(null);
      }
      setScoreLoading(false);
      
      currentResumes = fetchedResumes.slice(0, 5);
      updateActivities();
    }, (err) => {
      console.error(err);
      if (err.message.includes('index')) setScoreError("Firestore Index required.");
      else setScoreError("Failed to fetch resume score.");
      setScoreLoading(false);
    });

    const unsubApps = onSnapshot(appsQuery, (snap) => {
      let fetchedApps = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      fetchedApps.sort((a, b) => (b.appliedAt?.toMillis() || 0) - (a.appliedAt?.toMillis() || 0));
      currentApps = fetchedApps.slice(0, 5);
      updateActivities();
    }, (err) => {
      console.error(err);
      setActivityError("Failed to fetch applications.");
      setActivityLoading(false);
    });

    return () => {
      unsubResumes();
      unsubApps();
    };
  }, [currentUser]);

  const userName = profileName?.split(' ')[0] || currentUser?.displayName?.split(' ')[0] || currentUser?.email?.split('@')[0] || 'Student';

  const calculateProgress = () => {
    let completed = 0;
    const checks = { basicInfo: false, experience: false, portfolio: false, profilePic: false };

    if ((userData?.displayName || currentUser?.displayName) && userData?.location) {
      completed += 25;
      checks.basicInfo = true;
    }
    if (userData?.experience?.length > 0) {
      completed += 25;
      checks.experience = true;
    }
    if (userData?.githubURL || userData?.github || userData?.portfolioURL) {
      completed += 25;
      checks.portfolio = true;
    }
    if (userData?.photoURL || currentUser?.photoURL) {
      completed += 25;
      checks.profilePic = true;
    }
    return { completed, checks };
  };

  const { completed, checks } = calculateProgress();

  return (
    <div className="flex-1 bg-background">
      <main className="max-w-container-max mx-auto px-gutter py-xl">
        {/* Welcome Header */}
        <div className="mb-xl">
          <h1 className="font-headline-lg text-headline-lg mb-xs">Welcome back, {userName}!</h1>
          <p className="font-body-md text-body-md text-secondary">Here's a summary of your career progress today.</p>
        </div>

        {/* Dashboard Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-lg">
          
          {/* Left Column: Score & Completion */}
          <div className="md:col-span-4 space-y-lg">
            
            {/* Resume Score Card */}
            <div className={`bg-surface border border-outline-variant rounded-xl p-xl transition-standard group animate-fade-in-up relative overflow-hidden ${
              resumeScore >= 80 ? 'shadow-[0_0_15px_rgba(34,197,94,0.3)]' : 
              resumeScore >= 50 ? 'shadow-[0_0_15px_rgba(234,179,8,0.3)]' : 
              resumeScore > 0 ? 'shadow-[0_0_15px_rgba(239,68,68,0.3)]' : ''
            }`}>
              <div className="flex justify-between items-start mb-md relative z-10">
                <div>
                  <h2 className="font-headline-sm text-headline-sm">Resume Score</h2>
                  <p className="font-body-sm text-body-sm text-secondary">Powered by Gemini AI</p>
                </div>
                <span className={`material-symbols-outlined transition-transform ${
                  resumeScore >= 80 ? 'text-green-500' : 
                  resumeScore >= 50 ? 'text-yellow-500' : 
                  resumeScore > 0 ? 'text-red-500' : 'text-secondary'
                }`} style={{ fontVariationSettings: "'FILL' 1" }}>analytics</span>
              </div>
              
              <div className="mt-xl flex flex-col items-center relative z-10">
                {scoreLoading ? (
                  <div className="w-32 h-32 flex items-center justify-center">
                    <span className="material-symbols-outlined animate-spin text-4xl text-secondary">autorenew</span>
                  </div>
                ) : scoreError ? (
                  <div className="w-full p-4 bg-error/10 text-error rounded-lg text-center font-body-sm">
                    {scoreError}
                  </div>
                ) : (
                  <>
                    <div className="relative flex items-center justify-center mb-sm">
                      <svg className="w-32 h-32 transform -rotate-90">
                        <circle className="text-surface-container-high" cx="64" cy="64" fill="transparent" r="58" stroke="currentColor" strokeWidth="8"></circle>
                        <circle 
                          className={`transition-all duration-1000 ease-out ${
                            resumeScore >= 80 ? 'text-green-500' : 
                            resumeScore >= 50 ? 'text-yellow-500' : 
                            'text-red-500'
                          }`} 
                          cx="64" cy="64" fill="transparent" r="58" stroke="currentColor" 
                          strokeDasharray="364.4" 
                          strokeDashoffset={364.4 - (364.4 * resumeScore) / 100} 
                          strokeWidth="8"
                        ></circle>
                      </svg>
                      <span className="absolute font-display-lg text-display-lg font-bold">
                        {resumeScore > 0 ? <CountUp end={resumeScore} /> : '0'}
                      </span>
                    </div>
                    {lastUpdated && (
                      <p className="text-xs text-secondary mb-2">Last updated {lastUpdated.toLocaleDateString()}</p>
                    )}
                    <p className="font-label-md text-label-md text-on-surface text-center px-lg mb-md">
                      {resumeScore >= 80 ? 'Excellent! Your resume is ATS-ready. ✅' :
                       resumeScore >= 50 ? 'Good start, but room for improvement. ⚠️' :
                       resumeScore > 0 ? 'Needs significant updates to pass ATS. ❌' :
                       'No Resume Yet. Upload one to get a score!'}
                    </p>
                  </>
                )}
                
                <a href="/resume" className="mt-2 w-full bg-primary text-on-primary py-md rounded-lg font-label-md hover:opacity-90 transition-opacity text-center flex items-center justify-center gap-2">
                  {resumeScore > 0 ? 'Improve Resume' : 'Upload Resume'}
                  <span className="material-symbols-outlined text-sm">arrow_forward</span>
                </a>
              </div>
            </div>

            {/* Profile Completion */}
            <div className="bg-surface border border-outline-variant rounded-xl p-md hover:border-primary/50 transition-standard animate-fade-in-up delay-100">
              <div className="flex items-center justify-between mb-sm">
                <h3 className="font-label-md text-label-md">Profile Completion</h3>
                <span className="font-label-sm text-label-sm text-tertiary font-bold">{completed}%</span>
              </div>
              <div className="w-full bg-surface-container-high h-2 rounded-full overflow-hidden">
                <div className="bg-tertiary h-full transition-all duration-500" style={{ width: `${completed}%` }}></div>
              </div>
              <ul className="mt-md space-y-sm">
                <li className={`flex items-center gap-sm font-body-sm text-body-sm ${checks.basicInfo ? 'text-on-surface' : 'text-secondary'}`}>
                  <span className={`material-symbols-outlined text-[18px] ${checks.basicInfo ? 'text-tertiary' : 'text-secondary'}`} style={{ fontVariationSettings: checks.basicInfo ? "'FILL' 1" : "'FILL' 0" }}>
                    {checks.basicInfo ? 'check_circle' : 'radio_button_unchecked'}
                  </span>
                  Basic Information
                </li>
                <li className={`flex items-center gap-sm font-body-sm text-body-sm ${checks.experience ? 'text-on-surface' : 'text-secondary'}`}>
                  <span className={`material-symbols-outlined text-[18px] ${checks.experience ? 'text-tertiary' : 'text-secondary'}`} style={{ fontVariationSettings: checks.experience ? "'FILL' 1" : "'FILL' 0" }}>
                    {checks.experience ? 'check_circle' : 'radio_button_unchecked'}
                  </span>
                  Experience
                </li>
                <li className={`flex items-center gap-sm font-body-sm text-body-sm ${checks.portfolio ? 'text-on-surface' : 'text-secondary'}`}>
                  <span className={`material-symbols-outlined text-[18px] ${checks.portfolio ? 'text-tertiary' : 'text-secondary'}`} style={{ fontVariationSettings: checks.portfolio ? "'FILL' 1" : "'FILL' 0" }}>
                    {checks.portfolio ? 'check_circle' : 'radio_button_unchecked'}
                  </span>
                  Link Portfolio or Github
                </li>
                <li className={`flex items-center gap-sm font-body-sm text-body-sm ${checks.profilePic ? 'text-on-surface' : 'text-secondary'}`}>
                  <span className={`material-symbols-outlined text-[18px] ${checks.profilePic ? 'text-tertiary' : 'text-secondary'}`} style={{ fontVariationSettings: checks.profilePic ? "'FILL' 1" : "'FILL' 0" }}>
                    {checks.profilePic ? 'check_circle' : 'radio_button_unchecked'}
                  </span>
                  Profile Picture
                </li>
              </ul>
            </div>
          </div>

          {/* Right Column: Recommended Jobs & Recent Activity */}
          <div className="md:col-span-8 flex flex-col gap-xxl">
            
            {/* Recommended Jobs */}
            <div className="animate-fade-in-up delay-100">
              <div className="flex items-center justify-between mb-md">
                <h2 className="font-headline-sm text-headline-sm">Recommended Job Matches</h2>
                <a className="font-label-md text-label-md text-primary hover:underline" href="/jobs">View All Matches</a>
              </div>
              <div className="space-y-md">
                {/* Static Job Cards for visual */}
                <div className="bg-surface border border-outline-variant rounded-xl p-lg hover:border-primary hover:-translate-y-1 hover:shadow-lg transition-standard cursor-pointer group">
                  <div className="flex gap-lg">
                    <div className="w-16 h-16 rounded-lg bg-surface-container-high flex items-center justify-center shrink-0">
                      <img className="w-10 h-10 rounded" alt="Company logo" src="https://lh3.googleusercontent.com/aida-public/AB6AXuAhYZYvlm_TAvkQ2PstdNNiO6XXpCSVfjcdpBi85fzJ78fwKXaM5pQYTYOoznfo3wBpQmAetH0KoqLhLd4neLU2GxrauXWpbtET9pCSRKsXJ3q4qVwejePjzqIXiBkD5ySV-dK7T9CQbDT2MOQvAKnRYjTo-8fNDpoY_Gs1O9V_D4zoMyptLpcH_9ZQWwc_lsim_SauUQLSVjYwnRx7Ct8iXoLB3yOJkgE7AKp2qataLXXn3oJk2ZSYh6gExGuWOhX24bO3Bq4V_cE" />
                    </div>
                    <div className="flex-grow">
                      <div className="flex justify-between items-start">
                        <div>
                          <h3 className="font-headline-sm text-headline-sm group-hover:text-primary transition-colors">Junior Product Designer</h3>
                          <p className="font-body-md text-body-md text-secondary">InnovateTech • San Francisco, CA</p>
                        </div>
                        <span className="px-md py-1 bg-surface-container-high rounded-full font-label-sm text-label-sm text-on-surface-variant">92% Match</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Activity Section */}
            <div className="animate-fade-in-up delay-200">
              <h2 className="font-headline-sm text-headline-sm mb-md">Recent Activity</h2>
              <div className="border border-outline-variant rounded-xl overflow-hidden bg-surface hover:border-primary/50 transition-standard">
                
                {activityLoading ? (
                  <div className="p-xl flex justify-center items-center">
                    <div className="flex flex-col items-center gap-sm">
                      <span className="material-symbols-outlined animate-spin text-primary text-3xl">refresh</span>
                      <p className="text-secondary text-sm">Loading activity...</p>
                    </div>
                  </div>
                ) : activityError ? (
                  <div className="p-xl text-center text-error bg-error/10">
                    <p>{activityError}</p>
                  </div>
                ) : activities.length === 0 ? (
                  <div className="p-xl text-center text-secondary">
                    <p>No data yet. Upload a resume or apply to jobs to see activity.</p>
                  </div>
                ) : (
                  activities.map((activity) => (
                    <div key={activity.id} className="p-md flex items-center justify-between border-b border-outline-variant last:border-b-0">
                      <div className="flex items-center gap-md">
                        <div className="bg-surface-container-low p-sm rounded-full flex items-center justify-center">
                          <span className="material-symbols-outlined text-primary text-[20px]">
                            {activity.type === 'resume' ? 'description' : 'task_alt'}
                          </span>
                        </div>
                        <p className="font-body-md text-body-md">{activity.text}</p>
                      </div>
                    </div>
                  ))
                )}
                
              </div>
            </div>

          </div>
        </div>
      </main>
    </div>
  );
}

export default StudentDashboard;
