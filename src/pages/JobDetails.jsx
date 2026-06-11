import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { doc, getDoc, collection, query, where, orderBy, limit, getDocs, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/config';
import { scoreResumeFit } from '../utils/gemini';

function JobDetails() {
  const { id } = useParams();
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  const [job, setJob] = useState(null);
  const [similarJobs, setSimilarJobs] = useState([]);
  const [latestResume, setLatestResume] = useState(null);
  const [fitScore, setFitScore] = useState(null);
  const [scoreError, setScoreError] = useState(false);
  
  const [loading, setLoading] = useState(true);
  const [scoring, setScoring] = useState(false);
  const [applying, setApplying] = useState(false);
  const [applied, setApplied] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchJobAndResume();
  }, [id, currentUser]);

  const fetchJobAndResume = async () => {
    setLoading(true);
    try {
      // 1. Fetch Job
      const jobDoc = await getDoc(doc(db, 'jobs', id));
      if (!jobDoc.exists()) {
        setError('Job not found.');
        setLoading(false);
        return;
      }
      const jobData = { id: jobDoc.id, ...jobDoc.data() };
      setJob(jobData);

      // 2. Fetch similar jobs
      const qSimilar = query(collection(db, 'jobs'), limit(4));
      const similarSnap = await getDocs(qSimilar);
      const fetchedSimilar = [];
      similarSnap.forEach(d => {
        if (d.id !== jobDoc.id && fetchedSimilar.length < 3) {
          fetchedSimilar.push({ id: d.id, ...d.data() });
        }
      });
      setSimilarJobs(fetchedSimilar);

      // 3. Fetch latest resume
      if (currentUser) {
        const resumeQuery = query(
          collection(db, 'resumes'),
          where('userId', '==', currentUser.uid)
        );
        const resumeSnap = await getDocs(resumeQuery);
        if (!resumeSnap.empty) {
          // Sort client-side to avoid needing a composite index
          const allResumes = resumeSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          allResumes.sort((a, b) => b.createdAt?.seconds - a.createdAt?.seconds);
          
          const resumeData = allResumes[0];
          setLatestResume(resumeData);
          // Removed automatic scoring here
        }
        
        // Check if already applied
        const appQuery = query(
          collection(db, 'applications'),
          where('userId', '==', currentUser.uid),
          where('jobId', '==', id)
        );
        const appSnap = await getDocs(appQuery);
        if (!appSnap.empty) {
          setApplied(true);
        }
      }
    } catch (err) {
      console.error(err);
      setError('Failed to load job details. ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const scoreFit = async (resumeAnalysis, jobDesc) => {
    setScoring(true);
    setScoreError(false);
    try {
      const scoreResult = await scoreResumeFit(resumeAnalysis, jobDesc);
      setFitScore(scoreResult);
    } catch (err) {
      console.error("Fit scoring failed:", err);
      setScoreError(err.message || "Unknown error");
    } finally {
      setScoring(false);
    }
  };

  const handleApply = async () => {
    if (!currentUser) {
      navigate('/login');
      return;
    }
    if (!latestResume) {
      alert("Please analyze a resume first in the Resume Analyzer!");
      navigate('/resume');
      return;
    }

    setApplying(true);
    try {
      await addDoc(collection(db, 'applications'), {
        userId: currentUser.uid,
        studentName: currentUser.displayName || currentUser.email,
        jobId: job.id,
        jobTitle: job.title,
        company: job.company,
        recruiterId: job.recruiterId,
        resumeId: latestResume.id,
        status: 'Applied',
        matchPercentage: fitScore?.matchPercentage || null,
        appliedAt: serverTimestamp()
      });
      setApplied(true);
    } catch (err) {
      console.error("Apply error:", err);
      alert("Failed to submit application.");
    } finally {
      setApplying(false);
    }
  };

  if (loading) {
    return <div className="flex-1 bg-background text-on-surface flex items-center justify-center p-xxl"><span className="material-symbols-outlined animate-spin text-[48px] text-primary">autorenew</span></div>;
  }

  if (error || !job) {
    return <div className="flex-1 bg-background text-error p-xl text-center">{error}</div>;
  }

  return (
    <div className="flex-1 bg-background text-on-surface">
      <main className="max-w-7xl mx-auto px-6 py-12">
        <Link to="/jobs" className="flex items-center gap-xs text-primary font-medium mb-6 hover:underline">
          <span className="material-symbols-outlined text-[18px]">arrow_back</span> Back to Jobs
        </Link>
        
        {/* HEADER SECTION */}
        <div className="bg-surface-bright rounded-2xl p-8 border border-outline-variant mb-8 animate-fade-in-up">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-6">
            <div className="flex items-center gap-6">
              <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center p-2 shrink-0 border border-primary/20 shadow-inner">
                {job.logoUrl ? (
                  <img src={job.logoUrl} alt="Logo" className="w-16 h-16 object-contain" />
                ) : (
                  <span className="material-symbols-outlined text-[40px] text-primary">business</span>
                )}
              </div>
              <div>
                <h1 className="text-3xl font-bold text-on-surface mb-3">{job.title}</h1>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="flex items-center gap-1.5 text-secondary font-medium bg-surface-container-high px-3 py-1 rounded-full text-sm">
                    <span className="material-symbols-outlined text-[16px]">business</span> {job.company}
                  </span>
                  <span className="flex items-center gap-1.5 text-secondary font-medium bg-surface-container-high px-3 py-1 rounded-full text-sm">
                    <span className="material-symbols-outlined text-[16px]">location_on</span> {job.location}
                  </span>
                  <span className="flex items-center gap-1.5 text-secondary font-medium bg-surface-container-high px-3 py-1 rounded-full text-sm">
                    <span className="material-symbols-outlined text-[16px]">work</span> {job.type}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex flex-col items-end gap-4 w-full md:w-auto">
              <span className="text-sm text-secondary font-medium">
                Posted {job.createdAt ? job.createdAt.toDate().toLocaleDateString() : 'Recently'}
              </span>
              <div className="flex w-full md:w-auto gap-3">
                <button className="flex-1 md:flex-none px-6 py-2.5 border border-outline-variant text-on-surface hover:bg-surface-container font-medium rounded-xl flex items-center justify-center gap-2 transition-all">
                  <span className="material-symbols-outlined text-[20px]">bookmark_border</span> Save Job
                </button>
                {applied ? (
                  <button disabled className="flex-1 md:flex-none px-8 py-2.5 bg-green-500/20 text-green-500 font-bold rounded-xl flex items-center justify-center gap-2 cursor-not-allowed">
                    <span className="material-symbols-outlined text-[20px]">check_circle</span> Applied
                  </button>
                ) : (
                  <button onClick={handleApply} disabled={applying} className="flex-1 md:flex-none px-8 py-2.5 bg-[#3B82F6] hover:bg-[#2563EB] text-white font-bold rounded-xl shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2">
                    {applying ? 'Submitting...' : 'Apply Now'}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Match Score Banner */}
          {fitScore && (
            <div className="mt-4 bg-[#06B6D4] rounded-xl p-4 flex items-center gap-4 text-white shadow-lg animate-fade-in-up">
              <span className="material-symbols-outlined text-[28px] bg-white/20 p-2 rounded-full">target</span>
              <div>
                <p className="text-lg font-bold">🎯 Your Resume Matches {fitScore.matchPercentage}% of this role</p>
                <p className="text-sm opacity-90">{fitScore.fitSummary}</p>
              </div>
            </div>
          )}
        </div>

        {/* MAIN CONTENT AREA */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-16 animate-fade-in-up delay-100">
          
          {/* LEFT COLUMN (70%) */}
          <div className="lg:col-span-8 space-y-8">
            <section className="bg-surface-bright p-8 rounded-2xl border border-outline-variant shadow-sm hover:shadow-md transition-shadow">
              <h2 className="text-2xl font-bold text-on-surface mb-6 flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">info</span> About the Role
              </h2>
              <div className="prose prose-on-surface max-w-none text-on-surface-variant leading-relaxed">
                {job.description.split('\n').map((p, i) => <p key={i} className="mb-4">{p}</p>)}
              </div>
              
              <h3 className="text-xl font-bold text-on-surface mt-8 mb-4">Requirements</h3>
              <ul className="space-y-3">
                {(job.requirements || [
                  "3+ years of relevant industry experience.",
                  "Strong problem-solving and communication skills.",
                  "Ability to work independently and collaboratively in a fast-paced environment.",
                  "Bachelor's degree or equivalent practical experience."
                ]).map((req, i) => (
                  <li key={i} className="flex items-start gap-3 text-on-surface-variant">
                    <span className="mt-1 text-green-500 shrink-0">✅</span>
                    <span>{req}</span>
                  </li>
                ))}
              </ul>

              <h3 className="text-xl font-bold text-on-surface mt-8 mb-4">Nice to Have</h3>
              <ul className="space-y-3">
                {(job.niceToHave || [
                  "Experience with agile development methodologies.",
                  "Contributions to open source projects.",
                  "Familiarity with cloud platforms like AWS or Google Cloud."
                ]).map((nice, i) => (
                  <li key={i} className="flex items-start gap-3 text-on-surface-variant">
                    <span className="mt-1 text-yellow-500 shrink-0">⭐</span>
                    <span>{nice}</span>
                  </li>
                ))}
              </ul>

              <hr className="my-8 border-outline-variant" />
              
              <h2 className="text-2xl font-bold text-on-surface mb-4 flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">corporate_fare</span> About {job.company}
              </h2>
              <p className="text-on-surface-variant leading-relaxed">
                {job.companyDescription || `${job.company} is an innovative company located in ${job.location}. We pride ourselves on creating a dynamic, inclusive, and forward-thinking work environment. Our team is passionate about building products that make a real impact.`}
              </p>
            </section>
          </div>

          {/* RIGHT COLUMN (30%) */}
          <aside className="lg:col-span-4 space-y-6">
            
            <div className="bg-surface-bright p-6 rounded-2xl border border-outline-variant shadow-sm hover:shadow-md transition-shadow">
              <h3 className="text-sm font-bold text-secondary uppercase tracking-wider mb-6">Job Details</h3>
              <div className="space-y-5">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
                    <span className="material-symbols-outlined text-[20px]">payments</span>
                  </div>
                  <div>
                    <p className="text-sm text-secondary mb-0.5">Salary Range</p>
                    <p className="font-bold text-on-surface">{job.salary || "Not Specified"}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
                    <span className="material-symbols-outlined text-[20px]">location_on</span>
                  </div>
                  <div>
                    <p className="text-sm text-secondary mb-0.5">Location</p>
                    <p className="font-bold text-on-surface">{job.location}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
                    <span className="material-symbols-outlined text-[20px]">schedule</span>
                  </div>
                  <div>
                    <p className="text-sm text-secondary mb-0.5">Job Type</p>
                    <p className="font-bold text-on-surface">{job.type}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
                    <span className="material-symbols-outlined text-[20px]">calendar_today</span>
                  </div>
                  <div>
                    <p className="text-sm text-secondary mb-0.5">Deadline</p>
                    <p className="font-bold text-on-surface">{job.deadline || "30 Days"}</p>
                  </div>
                </div>
              </div>
            </div>

            {job.tags && job.tags.length > 0 && (
              <div className="bg-surface-bright p-6 rounded-2xl border border-outline-variant shadow-sm hover:shadow-md transition-shadow">
                <h3 className="text-sm font-bold text-secondary uppercase tracking-wider mb-4">Required Skills</h3>
                <div className="flex flex-wrap gap-2">
                  {job.tags.map(tag => (
                    <span key={tag} className="bg-[#3B82F6]/10 text-[#3B82F6] px-3 py-1.5 rounded-full text-sm font-medium border border-[#3B82F6]/20">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-surface-bright p-6 rounded-2xl border border-outline-variant shadow-sm hover:shadow-md transition-shadow overflow-hidden">
              <h3 className="text-sm font-bold text-secondary uppercase tracking-wider mb-4 flex justify-between items-center">
                AI Fit Score <span className="material-symbols-outlined text-tertiary">psychology</span>
              </h3>
              
              {scoring ? (
                <div className="flex flex-col items-center justify-center py-6 gap-3">
                  <span className="material-symbols-outlined animate-spin text-4xl text-[#06B6D4]">autorenew</span>
                  <p className="text-sm text-secondary font-medium">Analyzing with Gemini AI...</p>
                </div>
              ) : scoreError ? (
                <div className="text-center py-4">
                  <p className="text-sm text-error mb-3">{typeof scoreError === 'string' ? scoreError : 'Failed to analyze'}</p>
                  <button onClick={() => scoreFit(latestResume.analysis, job.description)} className="px-4 py-2 bg-error text-white text-sm font-bold rounded-lg hover:opacity-90">Retry</button>
                </div>
              ) : fitScore ? (
                <div className="animate-fade-in-up">
                  {/* Circular Score */}
                  <div className="relative flex items-center justify-center mb-6">
                    <svg className="w-32 h-32 transform -rotate-90">
                      <circle className="text-surface-container-high" cx="64" cy="64" fill="transparent" r="58" stroke="currentColor" strokeWidth="8"></circle>
                      <circle 
                        className="text-[#06B6D4] transition-all duration-1000 ease-out drop-shadow-[0_0_8px_rgba(6,182,212,0.5)]" 
                        cx="64" cy="64" fill="transparent" r="58" stroke="currentColor" 
                        strokeDasharray="364.4" 
                        strokeDashoffset={364.4 - (364.4 * fitScore.matchPercentage) / 100} 
                        strokeWidth="8"
                      ></circle>
                    </svg>
                    <span className="absolute text-3xl font-bold text-[#06B6D4]">
                      {fitScore.matchPercentage}%
                    </span>
                  </div>

                  <div className="space-y-4">
                    {fitScore.matchedSkills && fitScore.matchedSkills.length > 0 && (
                      <div>
                        <p className="text-xs font-bold text-green-500 uppercase mb-2 flex items-center gap-1"><span className="material-symbols-outlined text-[16px]">check_circle</span> Matched Skills</p>
                        <div className="flex flex-wrap gap-1.5">
                          {fitScore.matchedSkills.map((s,i) => <span key={i} className="text-xs bg-green-500/10 text-green-600 px-2 py-1 rounded">{s}</span>)}
                        </div>
                      </div>
                    )}
                    {fitScore.missingSkills && fitScore.missingSkills.length > 0 && (
                      <div>
                        <p className="text-xs font-bold text-red-500 uppercase mb-2 flex items-center gap-1"><span className="material-symbols-outlined text-[16px]">cancel</span> Missing Skills</p>
                        <div className="flex flex-wrap gap-1.5">
                          {fitScore.missingSkills.map((s,i) => <span key={i} className="text-xs bg-red-500/10 text-red-600 px-2 py-1 rounded">{s}</span>)}
                        </div>
                      </div>
                    )}
                    {fitScore.improvementSuggestions && fitScore.improvementSuggestions.length > 0 && (
                      <div className="bg-surface-container p-3 rounded-lg border border-outline-variant/50">
                        <p className="text-xs font-bold text-on-surface mb-2 flex items-center gap-1"><span className="material-symbols-outlined text-[16px]">lightbulb</span> Suggestions</p>
                        <ul className="list-disc pl-4 space-y-1">
                          {fitScore.improvementSuggestions.map((s,i) => <li key={i} className="text-xs text-secondary">{s}</li>)}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="text-center py-4">
                  <p className="text-sm text-secondary mb-4">See how well your resume matches this role before applying.</p>
                  <button 
                    onClick={() => {
                      if (!latestResume) {
                        alert("Please upload and analyze a resume in the Resume Analyzer first.");
                        navigate('/resume');
                      } else {
                        scoreFit(latestResume.analysis, job.description);
                      }
                    }} 
                    className="w-full py-3 bg-[#06B6D4] hover:bg-[#0891b2] text-white font-bold rounded-xl shadow-lg hover:shadow-[#06B6D4]/30 transition-all flex items-center justify-center gap-2"
                  >
                    <span className="material-symbols-outlined text-[20px]">magic_button</span>
                    Check AI Fit Score
                  </button>
                </div>
              )}
            </div>

          </aside>
        </div>

        {/* BOTTOM SECTION: SIMILAR JOBS */}
        {similarJobs.length > 0 && (
          <div className="border-t border-outline-variant pt-12 animate-fade-in-up delay-200">
            <h2 className="text-2xl font-bold text-on-surface mb-6">Similar Jobs You Might Like</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {similarJobs.map(simJob => (
                <div key={simJob.id} className="bg-surface-bright rounded-2xl p-6 border border-outline-variant hover:-translate-y-1 hover:border-primary/50 transition-all cursor-pointer group flex flex-col" onClick={() => {
                  setJob(null);
                  setFitScore(null);
                  navigate(`/job/${simJob.id}`);
                }}>
                  <div className="flex gap-4 items-start mb-4">
                    <div className="w-12 h-12 rounded-xl bg-surface-container flex items-center justify-center shrink-0 border border-outline-variant overflow-hidden p-1">
                      {simJob.logoUrl ? <img src={simJob.logoUrl} className="w-full h-full object-contain" /> : <span className="material-symbols-outlined text-primary">business</span>}
                    </div>
                    <div>
                      <h3 className="font-bold text-on-surface group-hover:text-primary transition-colors line-clamp-1">{simJob.title}</h3>
                      <p className="text-sm text-secondary line-clamp-1">{simJob.company} • {simJob.location}</p>
                    </div>
                  </div>
                  <div className="mt-auto pt-4 flex items-center justify-between border-t border-outline-variant/50">
                    <span className="text-sm font-bold text-on-surface">{simJob.salary || 'Competitive'}</span>
                    <button className="text-primary text-sm font-bold hover:underline">View Job &rarr;</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      </main>
    </div>
  );
}

export default JobDetails;
