import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase/config';
import { collection, query, where, getDocs, addDoc, updateDoc, deleteDoc, doc, getDoc, serverTimestamp } from 'firebase/firestore';

function RecruiterDashboard() {
  const { currentUser } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [isPosting, setIsPosting] = useState(false);
  const [editingJobId, setEditingJobId] = useState(null);
  const [viewingResumeUrl, setViewingResumeUrl] = useState(null);
  const [viewingResumeText, setViewingResumeText] = useState(null);
  const [isFetchingResume, setIsFetchingResume] = useState(false);
  const [newJob, setNewJob] = useState({
    title: '', company: '', location: '', type: 'Full-time', salary: '', description: '', tags: '', requirements: '', niceToHave: ''
  });

  const fetchData = async () => {
    if (!currentUser) return;
    try {
      // Fetch Jobs
      const qJobs = query(collection(db, 'jobs'), where('recruiterId', '==', currentUser.uid));
      const snapJobs = await getDocs(qJobs);
      const jobsList = snapJobs.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setJobs(jobsList);

      // Fetch Applications
      const qApps = query(collection(db, 'applications'), where('recruiterId', '==', currentUser.uid));
      const snapApps = await getDocs(qApps);
      let appsList = snapApps.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      appsList.sort((a, b) => (b.appliedAt?.seconds || 0) - (a.appliedAt?.seconds || 0));

      const uniqueUserIds = [...new Set(appsList.map(app => app.userId).filter(Boolean))];
      const userProfiles = {};
      
      for (const uid of uniqueUserIds) {
        const userDoc = await getDoc(doc(db, 'users', uid));
        if (userDoc.exists()) {
          const data = userDoc.data();
          userProfiles[uid] = { name: data.displayName, email: data.email };
        }
      }

      appsList = appsList.map(app => ({
        ...app,
        fetchedName: userProfiles[app.userId]?.name || app.studentName || 'Student',
        studentEmail: userProfiles[app.userId]?.email || ''
      }));

      setApplications(appsList);

    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchData();
  }, [currentUser]);

  const handleSaveJob = async (e) => {
    e.preventDefault();
    try {
      const jobData = {
        ...newJob,
        tags: typeof newJob.tags === 'string' ? newJob.tags.split(',').map(t => t.trim()) : newJob.tags,
        requirements: typeof newJob.requirements === 'string' ? newJob.requirements.split('\n').map(t => t.trim()).filter(Boolean) : newJob.requirements,
        niceToHave: typeof newJob.niceToHave === 'string' ? newJob.niceToHave.split('\n').map(t => t.trim()).filter(Boolean) : newJob.niceToHave
      };

      if (editingJobId) {
        await updateDoc(doc(db, 'jobs', editingJobId), jobData);
      } else {
        await addDoc(collection(db, 'jobs'), {
          ...jobData,
          recruiterId: currentUser.uid,
          status: 'pending_approval',
          createdAt: serverTimestamp(),
          logoUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB3FJDm0A7Q38EpjewuirU8lbRqBGK0vNlgIQJgfrETCSWOT6-pMZ85-qHIGoxxkU6G0yOPZfv0_DUhT5IF7J4eMqMNpFArEJQTLBc5iZk7jK14RZDB2cKMn97OAbrQdk2GipRWo0w0Qmcl4TiWW0uzaI_5RNq9gvkyo5MoUSZrk8JzndRBzgSuPx8cP9LPqV5yTew-AjSOFIZJ8N29pDmtyz-q-DZYyaGFEm27Va10COu1iV1akxxpNPiCRCoxAXHWX9X6sTPxe8I'
        });
      }
      setIsPosting(false);
      setEditingJobId(null);
      fetchData();
      setNewJob({ title: '', company: '', location: '', type: 'Full-time', salary: '', description: '', tags: '', requirements: '', niceToHave: '' });
    } catch (err) {
      console.error(err);
      alert("Failed to save job");
    }
  };

  const handleEditClick = (job) => {
    setNewJob({
      ...job,
      tags: Array.isArray(job.tags) ? job.tags.join(', ') : job.tags || '',
      requirements: Array.isArray(job.requirements) ? job.requirements.join('\n') : job.requirements || '',
      niceToHave: Array.isArray(job.niceToHave) ? job.niceToHave.join('\n') : job.niceToHave || ''
    });
    setEditingJobId(job.id);
    setIsPosting(true);
  };

  const handleDeleteJob = async (jobId) => {
    if (window.confirm("Are you sure you want to delete this job post?")) {
      try {
        await deleteDoc(doc(db, 'jobs', jobId));
        fetchData();
      } catch (err) {
        console.error("Error deleting job", err);
      }
    }
  };

  const handleUpdateAppStatus = async (appId, newStatus, studentId, studentEmail, studentName, jobTitle) => {
    try {
      await updateDoc(doc(db, 'applications', appId), { status: newStatus });
      
      await addDoc(collection(db, 'notifications'), {
        userId: studentId,
        title: 'Application Update',
        message: `Your application for ${jobTitle} has been ${newStatus.toLowerCase()}.`,
        read: false,
        link: '/applications',
        createdAt: serverTimestamp()
      });

      if (studentEmail) {
        const subject = encodeURIComponent(`Update regarding your application for ${jobTitle}`);
        const body = encodeURIComponent(`Dear ${studentName},\n\nWe wanted to inform you that your application for the ${jobTitle} position has been ${newStatus.toLowerCase()}.\n\nBest regards,\n${currentUser.displayName || 'Recruiter'}`);
        const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${studentEmail}&su=${subject}&body=${body}`;
        window.open(gmailUrl, '_blank');
      }

      fetchData();
    } catch (err) {
      console.error(err);
      alert('Failed to update status');
    }
  };

  const handleViewResume = async (studentId) => {
    setIsFetchingResume(true);
    try {
      const q = query(collection(db, 'resumes'), where('userId', '==', studentId));
      const snap = await getDocs(q);
      if (!snap.empty) {
        const resumes = snap.docs.map(doc => doc.data());
        resumes.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
        const latest = resumes[0];
        if (latest.resumeUrl) {
          setViewingResumeUrl(latest.resumeUrl);
          setViewingResumeText(null);
        } else if (latest.rawText) {
          setViewingResumeText(latest.rawText);
          setViewingResumeUrl(null);
        } else {
          alert('This student analyzed their resume but no data is available.');
        }
      } else {
        alert('No resume found for this student.');
      }
    } catch (err) {
      console.error('Error fetching resume:', err);
      alert('Failed to load resume.');
    } finally {
      setIsFetchingResume(false);
    }
  };

  const getInitials = (name) => {
    if (!name) return '?';
    return name.substring(0, 2).toUpperCase();
  };

  const formatResumeText = (text) => {
    if (!text) return '';
    // Inject newlines before bullet points
    let formatted = text.replace(/•/g, '\n\n• ');
    // Inject newlines around spaced-out ALL CAPS headers (e.g. E D U C A T I O N)
    // Matches 5 or more uppercase letters separated by spaces.
    // The (?=\s|$) lookahead ensures it doesn't accidentally steal the first letter of the next word (like 'B' in B.Tech).
    formatted = formatted.replace(/([A-Z](?:\s+[A-Z]){4,})(?=\s|$)/g, '\n\n----------------------------------------\n$1\n----------------------------------------\n\n');
    // Inject newlines before email addresses
    formatted = formatted.replace(/([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/gi, '\n$1\n');
    // Inject newlines before URLs
    formatted = formatted.replace(/(https?:\/\/[^\s]+|www\.[^\s]+|linkedin\.com[^\s]+|github\.com[^\s]+)/gi, '\n$1\n');
    // Clean up excessive newlines
    formatted = formatted.replace(/\n{3,}/g, '\n\n');
    return formatted.trim();
  };

  return (
    <div className="flex-1 bg-background relative flex flex-col items-center">
      <main className="w-full max-w-7xl mx-auto p-6 lg:p-8 space-y-6 flex flex-col h-full">
        {/* Welcome Section */}
        <section className="mb-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-4 gap-4">
            <div>
              <h1 className="text-3xl font-bold text-on-surface">Welcome back, {currentUser?.displayName || 'Recruiter'}! 👋</h1>
              <p className="font-body-md text-on-surface-variant mt-1">Here is what's happening with your job postings.</p>
            </div>
            <div className="text-right flex flex-col items-end gap-2">
              <button 
                onClick={() => {
                  setNewJob({ title: '', company: '', location: '', type: 'Full-time', salary: '', description: '', tags: '', requirements: '', niceToHave: '' });
                  setEditingJobId(null);
                  setIsPosting(true);
                }}
                className="bg-primary text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-primary-container transition-colors font-medium text-sm"
              >
                <span className="material-symbols-outlined text-[18px]">add</span> Post New Job
              </button>
              <p className="text-sm text-secondary">{new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
            </div>
          </div>
          <hr className="border-outline-variant" />
        </section>

        {/* Stats Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 animate-fade-in-up">
          <div className="bg-surface p-6 rounded-xl border border-outline-variant border-l-4 border-l-blue-500 hover:shadow-lg hover:-translate-y-1 transition-all">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-secondary font-label-md tracking-wider uppercase">Total Job Posts</h3>
              <div className="p-2 bg-blue-500/10 rounded-lg text-blue-500">
                <span className="material-symbols-outlined text-[20px]">work</span>
              </div>
            </div>
            <p className="text-4xl font-bold text-on-surface">{jobs.length}</p>
          </div>
          <div className="bg-surface p-6 rounded-xl border border-outline-variant border-l-4 border-l-purple-500 hover:shadow-lg hover:-translate-y-1 transition-all">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-secondary font-label-md tracking-wider uppercase">Total Applicants</h3>
              <div className="p-2 bg-purple-500/10 rounded-lg text-purple-500">
                <span className="material-symbols-outlined text-[20px]">group</span>
              </div>
            </div>
            <p className="text-4xl font-bold text-on-surface">{applications.length}</p>
          </div>
          <div className="bg-surface p-6 rounded-xl border border-outline-variant border-l-4 border-l-emerald-500 hover:shadow-lg hover:-translate-y-1 transition-all">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-secondary font-label-md tracking-wider uppercase">Approved Jobs</h3>
              <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-500">
                <span className="material-symbols-outlined text-[20px]">check_circle</span>
              </div>
            </div>
            <p className="text-4xl font-bold text-on-surface">{jobs.filter(j => j.status === 'approved').length}</p>
          </div>
          <div className="bg-surface p-6 rounded-xl border border-outline-variant border-l-4 border-l-orange-500 hover:shadow-lg hover:-translate-y-1 transition-all">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-secondary font-label-md tracking-wider uppercase">Pending Reviews</h3>
              <div className="p-2 bg-orange-500/10 rounded-lg text-orange-500">
                <span className="material-symbols-outlined text-[20px]">schedule</span>
              </div>
            </div>
            <p className="text-4xl font-bold text-on-surface">{jobs.filter(j => j.status === 'pending_approval').length}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Recent Job Posts Table */}
          <section className="xl:col-span-2 bg-surface rounded-xl border border-outline-variant flex flex-col overflow-hidden animate-fade-in-up delay-100">
            <div className="p-6 border-b border-outline-variant flex justify-between items-center">
              <h2 className="font-headline-sm text-headline-sm text-on-surface">Your Job Posts</h2>
              <button className="text-primary hover:underline text-sm font-medium">View All &rarr;</button>
            </div>
            <div className="overflow-x-auto flex-1">
              <table className="w-full text-left text-sm">
                <thead className="bg-surface-container text-secondary">
                  <tr>
                    <th className="px-6 py-4 font-semibold">Job Title</th>
                    <th className="px-6 py-4 font-semibold">Type</th>
                    <th className="px-6 py-4 font-semibold">Deadline</th>
                    <th className="px-6 py-4 font-semibold">Status</th>
                    <th className="px-6 py-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {jobs.map(job => (
                    <tr key={job.id} className="hover:bg-surface-container-high transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-medium text-on-surface">{job.title}</div>
                        <div className="text-xs text-secondary mt-0.5">{job.company}</div>
                      </td>
                      <td className="px-6 py-4 text-on-surface-variant">{job.type}</td>
                      <td className="px-6 py-4 text-on-surface-variant">{job.deadline || '30 days from posting'}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${
                          job.status === 'approved' ? 'bg-emerald-500/10 text-emerald-500' : 
                          job.status === 'pending_approval' ? 'bg-yellow-500/10 text-yellow-600' :
                          job.status === 'rejected' ? 'bg-red-500/10 text-red-500' :
                          'bg-blue-500/10 text-blue-500'
                        }`}>
                          {job.status === 'pending_approval' ? 'Pending' : job.status || 'Active'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button onClick={() => handleEditClick(job)} className="text-secondary hover:text-primary transition-colors p-1" title="Edit">
                          <span className="material-symbols-outlined text-[20px]">edit</span>
                        </button>
                        <button onClick={() => handleDeleteJob(job.id)} className="text-secondary hover:text-red-500 transition-colors p-1 ml-1" title="Delete">
                          <span className="material-symbols-outlined text-[20px]">delete</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                  {jobs.length === 0 && (
                    <tr>
                      <td colSpan="5" className="px-6 py-12 text-center text-secondary">
                        <p>No jobs posted yet.</p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="p-4 border-t border-outline-variant bg-surface-container-lowest text-center">
              <button className="px-6 py-2 border border-outline-variant rounded-lg text-sm font-medium hover:bg-surface-container transition-colors">
                View All Jobs
              </button>
            </div>
          </section>

          {/* Recent Applicants Section */}
          <section className="bg-surface rounded-xl border border-outline-variant flex flex-col overflow-hidden animate-fade-in-up delay-200">
            <div className="p-6 border-b border-outline-variant flex justify-between items-center">
              <h2 className="font-headline-sm text-headline-sm text-on-surface">Recent Applicants</h2>
              <button className="text-primary hover:underline text-sm font-medium">View All &rarr;</button>
            </div>
            <div className="flex-1 p-4 space-y-4 overflow-y-auto max-h-[500px]">
              {applications.length === 0 && (
                <p className="text-center text-secondary text-sm mt-8">No applicants yet.</p>
              )}
              {applications.map(app => (
                <div key={app.id} className="flex items-center justify-between p-4 rounded-xl hover:bg-surface-container transition-all border border-transparent hover:border-outline-variant/30 group">
                  <div className="flex items-center gap-3 overflow-hidden">
                    <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold shrink-0">
                      {getInitials(app.fetchedName)}
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-sm text-on-surface truncate pr-2">{app.fetchedName}</p>
                      <p className="text-xs text-secondary truncate pr-2">{app.jobTitle}</p>
                    </div>
                  </div>
                  <div className="text-right flex flex-col items-end gap-2 shrink-0 pl-2">
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => handleViewResume(app.userId)}
                        disabled={isFetchingResume}
                        className="px-2 py-1 bg-secondary/10 text-secondary hover:bg-secondary hover:text-white rounded text-[10px] font-bold transition-colors flex items-center gap-1"
                        title="View Resume"
                      >
                        <span className="material-symbols-outlined text-[14px]">description</span>
                        Resume
                      </button>
                      {(app.status === 'Applied' || app.status === 'pending') && (
                        <>
                          <button 
                            onClick={() => handleUpdateAppStatus(app.id, 'accepted', app.userId, app.studentEmail, app.fetchedName, app.jobTitle)}
                            className="px-2 py-1 bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500 hover:text-white rounded text-[10px] font-bold transition-colors"
                          >
                            Accept
                          </button>
                          <button 
                            onClick={() => handleUpdateAppStatus(app.id, 'rejected', app.userId, app.studentEmail, app.fetchedName, app.jobTitle)}
                            className="px-2 py-1 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white rounded text-[10px] font-bold transition-colors"
                          >
                            Reject
                          </button>
                        </>
                      )}
                      {app.matchPercentage && (
                        <span className="bg-primary/10 text-primary text-[10px] px-2 py-1 rounded-full font-bold whitespace-nowrap">
                          {app.matchPercentage}% Match
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] font-medium text-on-surface-variant capitalize">Status: {app.status}</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="p-4 border-t border-outline-variant bg-surface-container-lowest text-center">
              <button className="px-6 py-2 border border-outline-variant rounded-lg text-sm font-medium hover:bg-surface-container transition-colors">
                View All Applicants
              </button>
            </div>
          </section>
        </div>
      </main>

      {/* Post Job Modal */}
      {isPosting && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-surface border border-outline-variant rounded-xl p-lg w-full max-w-2xl shadow-xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-4">{editingJobId ? 'Edit Job' : 'Post New Job'}</h2>
            <form onSubmit={handleSaveJob} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Job Title</label>
                  <input required type="text" value={newJob.title} onChange={e => setNewJob({...newJob, title: e.target.value})} className="w-full bg-surface-container text-on-surface border border-outline-variant rounded p-2 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Company</label>
                  <input required type="text" value={newJob.company} onChange={e => setNewJob({...newJob, company: e.target.value})} className="w-full bg-surface-container text-on-surface border border-outline-variant rounded p-2 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Location</label>
                  <input required type="text" value={newJob.location} onChange={e => setNewJob({...newJob, location: e.target.value})} className="w-full bg-surface-container text-on-surface border border-outline-variant rounded p-2 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Salary Range</label>
                  <input required type="text" value={newJob.salary} onChange={e => setNewJob({...newJob, salary: e.target.value})} placeholder="e.g. $100k - $120k" className="w-full bg-surface-container text-on-surface border border-outline-variant rounded p-2 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Job Type</label>
                  <select value={newJob.type} onChange={e => setNewJob({...newJob, type: e.target.value})} className="w-full bg-surface-container text-on-surface border border-outline-variant rounded p-2 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all">
                    <option>Full-time</option>
                    <option>Part-time</option>
                    <option>Contract</option>
                    <option>Internship</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Tags (comma separated)</label>
                  <input required type="text" value={newJob.tags} onChange={e => setNewJob({...newJob, tags: e.target.value})} placeholder="React, Node, UX" className="w-full bg-surface-container text-on-surface border border-outline-variant rounded p-2 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <textarea required rows="4" value={newJob.description} onChange={e => setNewJob({...newJob, description: e.target.value})} className="w-full bg-surface-container text-on-surface border border-outline-variant rounded p-2 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all"></textarea>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Requirements (One per line)</label>
                  <textarea rows="4" value={newJob.requirements} onChange={e => setNewJob({...newJob, requirements: e.target.value})} placeholder="e.g. 3+ years React&#10;Excellent communication" className="w-full bg-surface-container text-on-surface border border-outline-variant rounded p-2 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all"></textarea>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Nice to Have (One per line)</label>
                  <textarea rows="4" value={newJob.niceToHave} onChange={e => setNewJob({...newJob, niceToHave: e.target.value})} placeholder="e.g. GraphQL knowledge&#10;Open source contributions" className="w-full bg-surface-container text-on-surface border border-outline-variant rounded p-2 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all"></textarea>
                </div>
              </div>
              <div className="mt-6 flex justify-end gap-2">
                <button type="button" onClick={() => {
                  setIsPosting(false);
                  setEditingJobId(null);
                }} className="px-4 py-2 border rounded hover:bg-surface-container">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-primary text-white rounded hover:bg-primary-container">
                  {editingJobId ? 'Save Changes' : 'Post for Approval'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PDF / Text Viewer Modal */}
      {(viewingResumeUrl || viewingResumeText) && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[100] p-4 backdrop-blur-sm animate-fade-in-up">
          <div className="bg-surface rounded-2xl w-full max-w-5xl h-[90vh] flex flex-col shadow-2xl overflow-hidden border border-outline-variant">
            <div className="flex justify-between items-center p-4 border-b border-outline-variant bg-surface-container">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">description</span>
                Applicant Resume
              </h2>
              <div className="flex gap-2">
                {viewingResumeUrl && (
                  <a 
                    href={viewingResumeUrl} 
                    target="_blank" 
                    rel="noreferrer"
                    className="p-2 hover:bg-surface-container-highest rounded-full transition-colors text-primary flex items-center justify-center"
                    title="Open in new tab"
                  >
                    <span className="material-symbols-outlined">open_in_new</span>
                  </a>
                )}
                <button 
                  onClick={() => {
                    setViewingResumeUrl(null);
                    setViewingResumeText(null);
                  }}
                  className="p-2 hover:bg-error/10 hover:text-error rounded-full transition-colors flex items-center justify-center"
                >
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>
            </div>
            <div className="flex-1 bg-surface-container-lowest relative overflow-auto">
              {viewingResumeUrl ? (
                <iframe 
                  src={`${viewingResumeUrl}#toolbar=0`} 
                  className="w-full h-full border-0"
                  title="Resume PDF Viewer"
                />
              ) : (
                <div className="p-8 max-w-4xl mx-auto">
                  <div className="bg-surface border border-outline-variant rounded-xl p-8 shadow-sm">
                    <pre className="whitespace-pre-wrap font-body-sm text-on-surface-variant font-mono text-sm leading-relaxed">
                      {formatResumeText(viewingResumeText)}
                    </pre>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default RecruiterDashboard;
