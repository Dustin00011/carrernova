import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { collection, getDocs, query, orderBy } from 'firebase/firestore';
import { db } from '../firebase/config';
import { seedJobs } from '../utils/seedJobs';
import { Link } from 'react-router-dom';

function JobListing() {
  const { currentUser } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchJobs();
  }, []);

  const fetchJobs = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, 'jobs'), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      const jobsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setJobs(jobsData);
    } catch (error) {
      console.error("Error fetching jobs:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSeedJobs = async () => {
    await seedJobs();
    fetchJobs();
  };

  return (
    <div className="flex-1 bg-background text-on-surface">
      <main className="flex-grow max-w-container-max mx-auto w-full px-gutter py-xl">
        <div className="flex flex-col lg:flex-row gap-lg">
          {/*  Filter Sidebar  */}
          <aside className="w-full lg:w-64 space-y-lg shrink-0">
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-md">
              <h2 className="font-headline-sm text-headline-sm mb-md flex items-center gap-sm">
                <span className="material-symbols-outlined text-tertiary">filter_list</span>
                Filters
              </h2>
              <div className="space-y-xl">
                {/*  Job Type  */}
                <div className="space-y-sm">
                  <h3 className="font-label-md text-label-md text-secondary">Job Type</h3>
                  <div className="space-y-xs">
                    <label className="flex items-center gap-sm cursor-pointer hover:bg-surface-container-high px-base py-xs rounded transition-colors bg-surface-container-high">
                      <input defaultChecked className="rounded border-outline bg-surface-container text-primary focus:ring-primary focus:ring-offset-surface" type="checkbox" />
                      <span className="font-body-sm text-body-sm">Full-time</span>
                    </label>
                    <label className="flex items-center gap-sm cursor-pointer hover:bg-surface-container-high px-base py-xs rounded transition-colors">
                      <input className="rounded border-outline bg-surface-container text-primary focus:ring-primary focus:ring-offset-surface" type="checkbox" />
                      <span className="font-body-sm text-body-sm">Part-time</span>
                    </label>
                  </div>
                </div>
                {/*  Location  */}
                <div className="space-y-sm">
                  <h3 className="font-label-md text-label-md text-secondary">Location</h3>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-sm top-1/2 -translate-y-1/2 text-secondary text-[18px]">location_on</span>
                    <input className="w-full pl-xl pr-sm py-xs text-body-sm font-body-sm bg-surface-container border border-outline-variant rounded-lg focus:ring-primary focus:border-primary transition-all text-on-surface" placeholder="City or Remote" type="text" />
                  </div>
                </div>
              </div>
              <button className="w-full mt-xl py-md bg-primary text-on-primary font-label-md text-label-md rounded-xl hover:opacity-90 transition-all flex items-center justify-center gap-sm shadow-sm">
                Apply Filters
              </button>
            </div>
            
            {jobs.length === 0 && !loading && (
              <button onClick={handleSeedJobs} className="w-full py-md border border-primary text-primary font-label-md text-label-md rounded-xl hover:bg-primary/10 transition-all">
                Seed Dummy Jobs (Dev)
              </button>
            )}
          </aside>

          {/*  Job Listings Content  */}
          <section className="flex-grow">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-lg gap-md">
              <div>
                <h1 className="font-headline-lg text-headline-lg text-on-surface">Recommended Jobs</h1>
                <p className="font-body-md text-body-md text-secondary">Based on your Resume and Career Interests</p>
              </div>
            </div>

            {/*  Jobs Grid  */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-2 gap-lg">
              {loading ? (
                <div className="col-span-full py-xxl flex justify-center">
                  <span className="material-symbols-outlined animate-spin text-[48px] text-primary">autorenew</span>
                </div>
              ) : jobs.length > 0 ? (
                jobs.map((job, index) => (
                  <div key={job.id} className={`job-card bg-surface-container-lowest border border-outline-variant p-lg rounded-xl transition-all group flex flex-col h-full animate-fade-in-up delay-${(index % 3) * 100}`}>
                    <div className="flex justify-between items-start mb-md">
                      <div className="bg-surface-container-high w-14 h-14 rounded-xl flex items-center justify-center overflow-hidden border border-outline-variant">
                        <img alt="Company Logo" className="w-10 h-10 object-contain" src={job.logoUrl} />
                      </div>
                      <span className="bg-green-500/20 text-green-400 px-md py-xs rounded-full font-label-md text-label-md flex items-center gap-xs border border-green-500/30">
                        <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>stars</span>
                        Match
                      </span>
                    </div>
                    <h3 className="font-headline-sm text-headline-sm text-on-surface group-hover:text-primary transition-colors">{job.title}</h3>
                    <p className="font-body-md text-body-md text-secondary mt-xs">{job.company}</p>
                    <div className="mt-md flex flex-wrap gap-sm">
                      <span className="font-label-sm text-label-sm text-on-surface-variant flex items-center gap-xs">
                        <span className="material-symbols-outlined text-[18px]">location_on</span> {job.location}
                      </span>
                      <span className="font-label-sm text-label-sm text-on-surface-variant flex items-center gap-xs">
                        <span className="material-symbols-outlined text-[18px]">payments</span> {job.salary}
                      </span>
                    </div>
                    <p className="mt-md font-body-sm text-body-sm text-secondary line-clamp-2">{job.description}</p>
                    <div className="mt-auto pt-lg flex gap-md">
                      <Link to={`/jobs/${job.id}`} className="flex-grow py-sm bg-primary text-on-primary font-label-md text-label-md rounded-lg hover:opacity-90 transition-all flex items-center justify-center">View Details</Link>
                      <button className="px-sm py-sm border border-outline-variant rounded-lg text-secondary hover:bg-surface-container-high transition-all">
                        <span className="material-symbols-outlined">bookmark</span>
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="col-span-full py-xxl text-center text-secondary">
                  No jobs found. Click "Seed Dummy Jobs" to generate mock data.
                </div>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

export default JobListing;
