import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase/config';
import { collection, query, where, getDocs, updateDoc, doc, addDoc, serverTimestamp, deleteDoc } from 'firebase/firestore';
import CountUp from '../components/CountUp';

function AdminPanel() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ totalUsers: 0, activeJobs: 0, pendingApprovals: 0, totalApplications: 0 });
  const [pendingJobs, setPendingJobs] = useState([]);
  const [activeJobs, setActiveJobs] = useState([]);
  const [recentUsers, setRecentUsers] = useState([]);

  const fetchData = async () => {
    try {
      const usersSnap = await getDocs(collection(db, 'users'));
      const usersList = usersSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      setRecentUsers(usersList.slice(0, 5));

      const jobsSnap = await getDocs(collection(db, 'jobs'));
      const jobsList = jobsSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      
      const pending = jobsList.filter(j => j.status === 'pending_approval');
      const active = jobsList.filter(j => !j.status || j.status === 'approved' || j.status === 'Active');
      
      const appsSnap = await getDocs(collection(db, 'applications'));
      const totalApps = appsSnap.size;
      
      setPendingJobs(pending);
      setActiveJobs(active);
      
      setStats({
        totalUsers: usersList.length,
        activeJobs: active.length,
        pendingApprovals: pending.length,
        totalApplications: totalApps
      });
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleApprove = async (jobId) => {
    try {
      await updateDoc(doc(db, 'jobs', jobId), { status: 'approved' });
      const job = pendingJobs.find(j => j.id === jobId);
      if (job && job.recruiterId) {
        await addDoc(collection(db, 'notifications'), {
          userId: job.recruiterId,
          title: 'Job Approved',
          message: `Your job posting for ${job.title} has been approved and is now live!`,
          read: false,
          link: '/dashboard/recruiter',
          createdAt: serverTimestamp()
        });
      }
      fetchData();
    } catch (error) {
      console.error(error);
      alert("Failed to approve job");
    }
  };

  const handleReject = async (jobId) => {
    try {
      await updateDoc(doc(db, 'jobs', jobId), { status: 'rejected' });
      const job = pendingJobs.find(j => j.id === jobId);
      if (job && job.recruiterId) {
        await addDoc(collection(db, 'notifications'), {
          userId: job.recruiterId,
          title: 'Job Rejected',
          message: `Your job posting for ${job.title} was not approved.`,
          read: false,
          link: '/dashboard/recruiter',
          createdAt: serverTimestamp()
        });
      }
      fetchData();
    } catch (error) {
      console.error(error);
      alert("Failed to reject job");
    }
  };

  const handleDeleteJob = async (jobId) => {
    if (!window.confirm("Are you sure you want to delete this active job?")) return;
    try {
      await deleteDoc(doc(db, 'jobs', jobId));
      fetchData();
    } catch (error) {
      console.error(error);
      alert("Failed to delete job");
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm("Are you sure you want to suspend/delete this user? (This removes them from the database)")) return;
    try {
      await deleteDoc(doc(db, 'users', userId));
      fetchData();
    } catch (error) {
      console.error(error);
      alert("Failed to delete user");
    }
  };

  return (
    <div className="flex-1 bg-background relative flex flex-col items-center">
      <main className="w-full max-w-7xl mx-auto p-6 lg:p-8 space-y-6">
        {/* Welcome Section */}
        <section className="mb-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-4 gap-4">
            <div>
              <h1 className="text-3xl font-bold text-on-surface">Welcome back, {user?.displayName || 'Admin'}! 👋</h1>
              <p className="font-body-md text-on-surface-variant mt-1">Here is what's happening with the platform today.</p>
            </div>
            <div className="text-right flex flex-col items-end gap-2">
              <span className="font-label-sm px-2 py-1 bg-emerald-500/10 rounded text-emerald-500 border border-emerald-500/20 flex items-center gap-1">
                System Online <span className="material-symbols-outlined text-[14px]">check_circle</span>
              </span>
              <p className="text-sm text-secondary">{new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
            </div>
          </div>
          <hr className="border-outline-variant" />
        </section>

        {/* Stats Row */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 animate-fade-in-up">
          <div className="bg-surface p-6 rounded-xl border border-outline-variant border-l-4 border-l-blue-500 hover:shadow-lg hover:-translate-y-1 transition-all">
            <div className="flex justify-between items-start mb-4">
              <h3 className="font-label-md text-secondary uppercase tracking-wider">Total Users</h3>
              <span className="material-symbols-outlined p-2 bg-blue-500/10 text-blue-500 rounded-lg">person</span>
            </div>
            <p className="text-4xl font-bold text-on-surface"><CountUp end={stats.totalUsers} /></p>
          </div>
          <div className="bg-surface p-6 rounded-xl border border-outline-variant border-l-4 border-l-emerald-500 hover:shadow-lg hover:-translate-y-1 transition-all">
            <div className="flex justify-between items-start mb-4">
              <h3 className="font-label-md text-secondary uppercase tracking-wider">Active Jobs</h3>
              <span className="material-symbols-outlined p-2 bg-emerald-500/10 text-emerald-500 rounded-lg">work</span>
            </div>
            <p className="text-4xl font-bold text-on-surface"><CountUp end={stats.activeJobs} /></p>
          </div>
          <div className="bg-surface p-6 rounded-xl border border-outline-variant border-l-4 border-l-orange-500 hover:shadow-lg hover:-translate-y-1 transition-all">
            <div className="flex justify-between items-start mb-4">
              <h3 className="font-label-md text-secondary uppercase tracking-wider">Pending Approvals</h3>
              <span className="material-symbols-outlined p-2 bg-orange-500/10 text-orange-500 rounded-lg">pending_actions</span>
            </div>
            <p className="text-4xl font-bold text-on-surface"><CountUp end={stats.pendingApprovals} /></p>
          </div>
          <div className="bg-surface p-6 rounded-xl border border-outline-variant border-l-4 border-l-purple-500 hover:shadow-lg hover:-translate-y-1 transition-all">
            <div className="flex justify-between items-start mb-4">
              <h3 className="font-label-md text-secondary uppercase tracking-wider">Total Applications</h3>
              <span className="material-symbols-outlined p-2 bg-purple-500/10 text-purple-500 rounded-lg">description</span>
            </div>
            <p className="text-4xl font-bold text-on-surface"><CountUp end={stats.totalApplications} /></p>
          </div>
        </section>

        {/* Pending Job Approvals Section */}
        <section className="bg-surface rounded-xl border border-outline-variant overflow-hidden animate-fade-in-up delay-100">
          <div className="p-6 border-b border-outline-variant flex justify-between items-center">
            <h2 className="font-headline-sm text-headline-sm">Pending Job Approvals</h2>
            <button className="text-primary hover:underline text-sm font-medium">View All &rarr;</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface-container text-secondary">
                <tr>
                  <th className="px-6 py-4 font-semibold">Job Title</th>
                  <th className="px-6 py-4 font-semibold">Company</th>
                  <th className="px-6 py-4 font-semibold">Posted By</th>
                  <th className="px-6 py-4 font-semibold">Date</th>
                  <th className="px-6 py-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {pendingJobs.map(job => (
                  <tr key={job.id} className="hover:bg-surface-container-high transition-colors">
                    <td className="px-6 py-4 font-medium text-on-surface">{job.title}</td>
                    <td className="px-6 py-4 text-on-surface-variant">{job.company}</td>
                    <td className="px-6 py-4 text-on-surface-variant">{job.recruiterId ? 'Recruiter' : 'Unknown'}</td>
                    <td className="px-6 py-4 text-on-surface-variant">
                      {job.createdAt?.toDate().toLocaleDateString() || 'Recently'}
                    </td>
                    <td className="px-6 py-4 text-right space-x-2">
                      <button onClick={() => handleApprove(job.id)} className="px-3 py-1.5 bg-emerald-500 text-white rounded hover:bg-emerald-600 transition-colors font-medium">Approve</button>
                      <button onClick={() => handleReject(job.id)} className="px-3 py-1.5 bg-red-500 text-white rounded hover:bg-red-600 transition-colors font-medium">Reject</button>
                    </td>
                  </tr>
                ))}
                {pendingJobs.length === 0 && (
                  <tr>
                    <td colSpan="5" className="px-6 py-12 text-center text-secondary">
                      <div className="flex flex-col items-center gap-2">
                        <span className="material-symbols-outlined text-4xl opacity-50">task_alt</span>
                        <p>No pending jobs to approve.</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Active Jobs Section */}
        <section className="bg-surface rounded-xl border border-outline-variant overflow-hidden animate-fade-in-up delay-150">
          <div className="p-6 border-b border-outline-variant flex justify-between items-center">
            <h2 className="font-headline-sm text-headline-sm">Active Jobs</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface-container text-secondary">
                <tr>
                  <th className="px-6 py-4 font-semibold">Job Title</th>
                  <th className="px-6 py-4 font-semibold">Company</th>
                  <th className="px-6 py-4 font-semibold">Posted By</th>
                  <th className="px-6 py-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {activeJobs.map(job => (
                  <tr key={job.id} className="hover:bg-surface-container-high transition-colors">
                    <td className="px-6 py-4 font-medium text-on-surface">{job.title}</td>
                    <td className="px-6 py-4 text-on-surface-variant">{job.company}</td>
                    <td className="px-6 py-4 text-on-surface-variant">{job.recruiterId ? 'Recruiter' : 'Unknown'}</td>
                    <td className="px-6 py-4 text-right">
                      <button onClick={() => handleDeleteJob(job.id)} className="px-3 py-1.5 bg-red-500/10 text-red-500 rounded hover:bg-red-500 hover:text-white transition-colors font-medium border border-red-500/20 hover:border-red-500">
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
                {activeJobs.length === 0 && (
                  <tr>
                    <td colSpan="4" className="px-6 py-12 text-center text-secondary">
                      <p>No active jobs found.</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Recent Users Section */}
        <section className="bg-surface rounded-xl border border-outline-variant overflow-hidden animate-fade-in-up delay-200">
          <div className="p-6 border-b border-outline-variant flex justify-between items-center">
            <h2 className="font-headline-sm text-headline-sm">Recent Users</h2>
            <button className="text-primary hover:underline text-sm font-medium">View All &rarr;</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface-container text-secondary">
                <tr>
                  <th className="px-6 py-4 font-semibold">User</th>
                  <th className="px-6 py-4 font-semibold">Email</th>
                  <th className="px-6 py-4 font-semibold">Role</th>
                  <th className="px-6 py-4 font-semibold">Status</th>
                  <th className="px-6 py-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {recentUsers.map(u => (
                  <tr key={u.id} className="hover:bg-surface-container-high transition-colors">
                    <td className="px-6 py-4 font-medium text-on-surface flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold">
                        {(u.displayName || 'U').charAt(0).toUpperCase()}
                      </div>
                      {u.displayName || 'Unknown'}
                    </td>
                    <td className="px-6 py-4 text-on-surface-variant">{u.email}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${
                        u.role === 'student' ? 'bg-blue-500/10 text-blue-500' :
                        u.role === 'recruiter' ? 'bg-purple-500/10 text-purple-500' :
                        'bg-red-500/10 text-red-500'
                      }`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="flex items-center gap-1.5 text-emerald-500 text-xs font-semibold">
                        <span className="w-2 h-2 rounded-full bg-emerald-500"></span>Active
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button onClick={() => handleDeleteUser(u.id)} className="px-3 py-1.5 text-red-500 hover:bg-red-500/10 rounded transition-colors font-medium">
                        Suspend
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="p-4 border-t border-outline-variant bg-surface-container-lowest text-center">
            <button className="px-6 py-2 border border-outline-variant rounded-lg text-sm font-medium hover:bg-surface-container transition-colors">
              View All Users
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}

export default AdminPanel;
