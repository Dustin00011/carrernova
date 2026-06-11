import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { extractTextFromPDF } from '../utils/pdfExtractor';
import { analyzeResume } from '../utils/gemini';
import { storage, db } from '../firebase/config';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { collection, addDoc, serverTimestamp, query, where, getDocs } from 'firebase/firestore';
import CountUp from '../components/CountUp';

function ResumeAnalyzer() {
  const { currentUser } = useAuth();
  const [file, setFile] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [statusText, setStatusText] = useState("");
  const [analysisResult, setAnalysisResult] = useState(null);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const fetchLatestResume = async () => {
      if (!currentUser) return;
      try {
        const resumesQuery = query(
          collection(db, 'resumes'),
          where("userId", "==", currentUser.uid)
        );
        const resumeSnap = await getDocs(resumesQuery);
        if (!resumeSnap.empty) {
          let fetchedResumes = resumeSnap.docs.map(d => ({ id: d.id, ...d.data() }));
          // Sort descending by createdAt
          fetchedResumes.sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
          const latest = fetchedResumes[0];
          
          if (latest.analysis) {
            setAnalysisResult(latest.analysis);
            setFile({ name: latest.fileName || "Previously Analyzed Resume" });
          }
        }
      } catch (err) {
        console.error("Error fetching latest resume:", err);
      }
    };
    
    if (!analysisResult && !isAnalyzing) {
      fetchLatestResume();
    }
  }, [currentUser]);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFile = e.target.files[0];
      if (selectedFile.type !== 'application/pdf') {
        setError('Please upload a PDF file.');
        return;
      }
      setFile(selectedFile);
      setError(null);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile.type !== 'application/pdf') {
        setError('Please upload a PDF file.');
        return;
      }
      setFile(droppedFile);
      setError(null);
    }
  };

  const handleAnalyze = async () => {
    if (!file) {
      setError("Please select a file first.");
      return;
    }
    
    setIsAnalyzing(true);
    setStatusText("Extracting PDF text...");
    setError(null);
    
    try {
      // 1. Extract text from PDF locally
      const extractedText = await extractTextFromPDF(file);
      
      setStatusText("Uploading original file...");
      // 2. Upload to Firebase Storage
      let downloadURL = "";
      if (currentUser) {
        try {
          const uploadTask = async () => {
            const storageRef = ref(storage, `resumes/${currentUser.uid}/${Date.now()}_${file.name}`);
            await uploadBytes(storageRef, file);
            return await getDownloadURL(storageRef);
          };
          downloadURL = await Promise.race([
            uploadTask(),
            new Promise((_, reject) => setTimeout(() => reject(new Error("Firebase Storage upload timed out. Ensure your bucket CORS and Rules are configured.")), 5000))
          ]);
        } catch (uploadError) {
          console.warn("Skipping PDF upload to storage due to error:", uploadError);
          // Proceed anyway because we already have the extractedText for AI!
        }
      }

      setStatusText("Analyzing with Gemini AI...");
      // 3. Analyze with Gemini
      const result = await analyzeResume(extractedText);
      setAnalysisResult(result);

      setStatusText("Saving results...");
      // 4. Save to Firestore
      if (currentUser) {
        await addDoc(collection(db, 'resumes'), {
          userId: currentUser.uid,
          resumeUrl: downloadURL,
          fileName: file.name,
          analysis: result,
          rawText: extractedText,
          createdAt: serverTimestamp()
        });
      }

    } catch (err) {
      console.error(err);
      setError(err.message || "Failed to analyze resume. Please try again.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="flex-1 bg-background">
      <main className="max-w-container-max mx-auto px-gutter py-xxl">
        
        {/* Hero & Upload Section */}
        <section className="mb-xxl text-center max-w-3xl mx-auto">
          <h1 className="font-display-lg text-display-lg mb-md text-on-surface">Unlock Your Career Potential</h1>
          <p className="font-body-lg text-body-lg text-secondary mb-xl">Upload your resume and let our AI-powered analyzer provide actionable insights to land your dream job.</p>
          
          {/* Drag and Drop Area */}
          <div 
            className={`relative group cursor-pointer border-2 border-dashed ${file ? 'border-primary bg-primary/5' : 'border-outline-variant bg-surface-container-low'} rounded-xl p-xxl transition-all hover:border-primary hover:bg-surface-variant/30`} 
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <input 
              ref={fileInputRef}
              className="hidden" 
              accept=".pdf" 
              type="file" 
              onChange={handleFileChange}
            />
            <div className="flex flex-col items-center gap-md pointer-events-none">
              <div className="w-16 h-16 bg-primary/20 rounded-full flex items-center justify-center text-primary">
                <span className="material-symbols-outlined text-4xl" style={{ fontVariationSettings: "'FILL' 0" }}>
                  {file ? 'task' : 'upload_file'}
                </span>
              </div>
              <div>
                <p className="font-headline-sm text-headline-sm text-on-surface">
                  {file ? file.name : 'Drag & drop your resume here'}
                </p>
                <p className="font-body-sm text-body-sm text-secondary mt-xs">Supports PDF (Max 5MB)</p>
              </div>
            </div>
          </div>
          
          {error && (
            <div className="mt-md p-md bg-error/10 border border-error text-error rounded-lg">
              {error}
            </div>
          )}

          <div className="mt-xl flex justify-center">
            <button 
              onClick={(e) => { e.stopPropagation(); handleAnalyze(); }}
              disabled={!file || isAnalyzing}
              className="bg-primary text-on-primary px-xl py-md rounded-xl font-label-md text-label-md shadow-sm hover:brightness-110 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-sm"
            >
              {isAnalyzing ? (
                <>
                  <span className="material-symbols-outlined animate-spin">autorenew</span>
                  {statusText}
                </>
              ) : (
                'Analyze Resume'
              )}
            </button>
          </div>
        </section>

        {/* Analysis Results Mockup (Bento Grid Style) */}
        {analysisResult && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg animate-fade-in-up">
            {/* Smart Score Card */}
            <div className="lg:col-span-4 bg-surface-container-low border border-outline-variant rounded-xl p-xl flex flex-col items-center justify-center text-center">
              <h3 className="font-label-md text-label-md text-secondary uppercase tracking-widest mb-lg">Smart Score</h3>
              <div className="relative w-48 h-48 flex items-center justify-center mb-lg">
                <svg className="w-full h-full transform -rotate-90">
                  <circle cx="96" cy="96" fill="transparent" r="88" stroke="#334155" strokeWidth="12"></circle>
                  <circle className="transition-all duration-1000 ease-out" cx="96" cy="96" fill="transparent" r="88" stroke="#3B82F6" strokeDasharray="552.92" strokeDashoffset={552.92 - (552.92 * analysisResult.score) / 100} strokeLinecap="round" strokeWidth="12"></circle>
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-display-lg text-display-lg text-on-surface">
                    <CountUp end={analysisResult.score} />
                  </span>
                  <span className="font-label-sm text-label-sm text-secondary">out of 100</span>
                </div>
              </div>
              <p className="font-body-md text-body-md text-secondary">Your resume is ATS-ready and highlights key qualifications.</p>
            </div>
            
            {/* Key Strengths */}
            <div className="lg:col-span-8 bg-surface-container-low border border-outline-variant rounded-xl p-xl">
              <div className="flex items-center gap-sm mb-xl">
                <span className="material-symbols-outlined text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>verified</span>
                <h3 className="font-headline-sm text-headline-sm">Key Strengths</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-lg">
                {analysisResult.strengths?.map((strength, index) => (
                  <div key={index} className="flex gap-md">
                    <div className="shrink-0 w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center">
                      <span className="material-symbols-outlined text-md">check</span>
                    </div>
                    <div>
                      <h4 className="font-label-md text-label-md text-on-surface">{strength.title}</h4>
                      <p className="font-body-sm text-body-sm text-secondary">{strength.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Areas for Improvement */}
            <div className="lg:col-span-12 bg-surface-container-low border border-outline-variant rounded-xl p-xl">
              <div className="flex items-center gap-sm mb-xl">
                <span className="material-symbols-outlined text-tertiary" style={{ fontVariationSettings: "'FILL' 1" }}>lightbulb</span>
                <h3 className="font-headline-sm text-headline-sm">Areas for Improvement</h3>
              </div>
              <div className="space-y-lg">
                {analysisResult.improvements?.map((imp, index) => (
                  <div key={index} className={`p-lg bg-surface/30 rounded-xl border-l-4 ${imp.priority?.includes('High') ? 'border-error' : 'border-tertiary'}`}>
                    <div className="flex justify-between items-start mb-sm">
                      <h4 className="font-label-md text-label-md text-on-surface">{imp.title}</h4>
                      <span className={`px-sm py-xs rounded text-[10px] font-bold uppercase ${imp.priority?.includes('High') ? 'bg-error/20 text-error' : 'bg-tertiary/20 text-tertiary'}`}>
                        {imp.priority}
                      </span>
                    </div>
                    <p className="font-body-md text-body-md text-secondary">{imp.description}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Keywords Cloud */}
            <div className="lg:col-span-7 bg-surface-container-low border border-outline-variant rounded-xl p-xl">
              <h3 className="font-headline-sm text-headline-sm mb-xl">Keyword Analysis</h3>
              <div className="flex flex-wrap gap-sm">
                {analysisResult.keywords?.map((keyword, index) => (
                  <span key={index} className="bg-primary/20 text-primary px-md py-sm rounded-full font-label-sm text-label-sm">
                    {keyword}
                  </span>
                ))}
              </div>
            </div>

            {/* Next Steps */}
            <div className="lg:col-span-5 bg-primary text-on-primary rounded-xl p-xl flex flex-col justify-between">
              <div>
                <h3 className="font-headline-sm text-headline-sm mb-md">Ready to Apply?</h3>
                <p className="font-body-md text-body-md opacity-90 mb-xl text-white">Your profile is updated. View jobs that match your newly analyzed skills.</p>
              </div>
              <div className="space-y-md">
                <button className="w-full bg-white text-primary px-xl py-md rounded-xl font-label-md text-label-md shadow-sm hover:bg-slate-100 transition-all flex items-center justify-center gap-sm">
                  View Matched Jobs
                  <span className="material-symbols-outlined">arrow_forward</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default ResumeAnalyzer;
