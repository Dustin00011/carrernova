import React from 'react';
import { Link } from 'react-router-dom';

export default function LandingPage() {
  return (
    <div className="bg-background text-on-background min-h-screen">


      <main>
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-surface-container-lowest py-xxl md:py-[120px]">
          <div className="max-w-container-max mx-auto px-gutter relative z-10 grid md:grid-cols-2 gap-xl items-center">
            <div className="space-y-xl animate-fade-in-up">
              <h1 className="font-display-lg text-display-lg md:text-[56px] leading-tight text-on-background max-w-xl">
                Land Your Dream Job or Internship
              </h1>
              <p className="font-body-lg text-body-lg text-secondary max-w-lg">
                Upload your resume, get AI feedback, and match with the best opportunities. CareerNova bridges the gap between potential and professional success.
              </p>
              <div className="flex flex-wrap gap-md">
                <Link to="/signup" className="bg-primary text-white px-xxl py-md rounded-lg font-label-md text-label-md hover:opacity-90 transition-standard shadow-sm flex items-center justify-center">
                  Get Started
                </Link>
                <Link to="/jobs" className="border border-outline-variant bg-surface-container text-on-surface px-xxl py-md rounded-lg font-label-md text-label-md hover:bg-outline-variant transition-standard flex items-center justify-center">
                  Browse Jobs
                </Link>
              </div>
            </div>
            <div className="hidden md:block relative animate-fade-in-up delay-200">
              <div className="aspect-square rounded-full bg-primary/10 absolute -top-12 -right-12 w-full h-full -z-10 animate-pulse"></div>
              <img className="rounded-xl object-cover shadow-xl border border-outline-variant w-full h-[500px]" alt="Hero background" src="https://lh3.googleusercontent.com/aida-public/AB6AXuDu7ivRwJRW_nCBPgDTCXGn3dzzM_R25xGzQUjIwBPqQJ1PLnBQkrNHwVSsJsDe2ODk7ZJSh5r5fEYsik0x35jSi2EYlr65qzEdWpDCQqK5x3u116acgYJUmIIAfIZTYvo5-Ux4ssxjf-CHUuSq-5zAnltOnEKvp_iYT4pAYmsiU_h6SE7zMEOzS2sqAqphLQks0W2Noay3h4HX1FLHyttuVhX6JKR0vIPTzEK1rvgUVw5zDsBEJyBgAxAid28k3T4wpIJBD92j4kk" />
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-xxl bg-background">
          <div className="max-w-container-max mx-auto px-gutter">
            <div className="text-center mb-xxl">
              <h2 className="font-headline-lg text-headline-lg text-on-background mb-md">Everything you need to succeed</h2>
              <div className="h-1 w-20 bg-primary mx-auto rounded-full"></div>
            </div>
            <div className="grid md:grid-cols-3 gap-lg">
              <div className="glass-card p-xl rounded-xl hover:shadow-lg hover:-translate-y-1 transition-standard group animate-fade-in-up">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-lg group-hover:bg-primary group-hover:text-white transition-standard">
                  <span className="material-symbols-outlined text-primary group-hover:text-white">description</span>
                </div>
                <h3 className="font-headline-sm text-headline-sm mb-sm text-on-background">Resume Analysis</h3>
                <p className="font-body-sm text-body-sm text-secondary">Our AI-powered engine analyzes your resume against industry standards and provides actionable feedback to help you stand out.</p>
              </div>
              <div className="glass-card p-xl rounded-xl hover:shadow-lg hover:-translate-y-1 transition-standard group animate-fade-in-up delay-100">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-lg group-hover:bg-primary group-hover:text-white transition-standard">
                  <span className="material-symbols-outlined text-primary group-hover:text-white">target</span>
                </div>
                <h3 className="font-headline-sm text-headline-sm mb-sm text-on-background">Job Matching</h3>
                <p className="font-body-sm text-body-sm text-secondary">Stop searching and start finding. We match your specific skills and aspirations with verified high-quality openings.</p>
              </div>
              <div className="glass-card p-xl rounded-xl hover:shadow-lg hover:-translate-y-1 transition-standard group animate-fade-in-up delay-200">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-lg group-hover:bg-primary group-hover:text-white transition-standard">
                  <span className="material-symbols-outlined text-primary group-hover:text-white">bar_chart</span>
                </div>
                <h3 className="font-headline-sm text-headline-sm mb-sm text-on-background">Application Tracking</h3>
                <p className="font-body-sm text-body-sm text-secondary">Manage your entire career journey from a single dashboard. Track applications, interviews, and follow-ups effortlessly.</p>
              </div>
            </div>
          </div>
        </section>

        {/* Featured Jobs Section */}
        <section className="py-xxl bg-surface-container-low">
          <div className="max-w-container-max mx-auto px-gutter">
            <div className="flex justify-between items-end mb-xxl">
              <div>
                <h2 className="font-headline-lg text-headline-lg text-on-background">Recent Opportunities</h2>
                <p className="text-secondary font-body-sm text-body-sm mt-xs">Curated listings for your career level</p>
              </div>
              <Link to="/jobs" className="text-primary font-label-md text-label-md hover:underline flex items-center gap-xs">
                View all jobs <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </Link>
            </div>
            <div className="grid md:grid-cols-3 gap-lg">
              <div className="bg-surface-container border border-outline-variant p-lg rounded-xl flex flex-col justify-between hover:border-primary hover:-translate-y-1 hover:shadow-lg transition-standard group">
                <div>
                  <div className="flex justify-between items-start mb-md">
                    <div className="bg-surface-dim p-sm rounded-lg group-hover:bg-primary/20 transition-colors">
                      <span className="material-symbols-outlined text-primary">terminal</span>
                    </div>
                    <span className="bg-primary/20 text-primary px-sm py-xs rounded-full text-[10px] font-bold uppercase tracking-wider">New</span>
                  </div>
                  <h4 className="font-headline-sm text-headline-sm text-on-background group-hover:text-primary transition-colors">Software Engineer</h4>
                  <p className="text-secondary font-body-sm text-body-sm mb-sm">TechFlow Systems</p>
                  <div className="flex items-center gap-xs text-secondary font-label-sm text-label-sm mb-xl">
                    <span className="material-symbols-outlined text-[16px]">location_on</span>
                    San Francisco, CA
                  </div>
                </div>
                <Link to="/jobs" className="w-full bg-primary text-white py-sm rounded-lg font-label-md text-label-md hover:opacity-90 transition-standard text-center inline-block">Apply Now</Link>
              </div>
              <div className="bg-surface-container border border-outline-variant p-lg rounded-xl flex flex-col justify-between hover:border-primary hover:-translate-y-1 hover:shadow-lg transition-standard group">
                <div>
                  <div className="flex justify-between items-start mb-md">
                    <div className="bg-surface-dim p-sm rounded-lg group-hover:bg-primary/20 transition-colors">
                      <span className="material-symbols-outlined text-primary">inventory_2</span>
                    </div>
                  </div>
                  <h4 className="font-headline-sm text-headline-sm text-on-background group-hover:text-primary transition-colors">Product Manager</h4>
                  <p className="text-secondary font-body-sm text-body-sm mb-sm">NovaGrowth Inc.</p>
                  <div className="flex items-center gap-xs text-secondary font-label-sm text-label-sm mb-xl">
                    <span className="material-symbols-outlined text-[16px]">location_on</span>
                    New York, NY
                  </div>
                </div>
                <Link to="/jobs" className="w-full bg-primary text-white py-sm rounded-lg font-label-md text-label-md hover:opacity-90 transition-standard text-center inline-block">Apply Now</Link>
              </div>
              <div className="bg-surface-container border border-outline-variant p-lg rounded-xl flex flex-col justify-between hover:border-primary hover:-translate-y-1 hover:shadow-lg transition-standard group">
                <div>
                  <div className="flex justify-between items-start mb-md">
                    <div className="bg-surface-dim p-sm rounded-lg group-hover:bg-primary/20 transition-colors">
                      <span className="material-symbols-outlined text-primary">draw</span>
                    </div>
                  </div>
                  <h4 className="font-headline-sm text-headline-sm text-on-background group-hover:text-primary transition-colors">UX/UI Designer</h4>
                  <p className="text-secondary font-body-sm text-body-sm mb-sm">CreativeSphere</p>
                  <div className="flex items-center gap-xs text-secondary font-label-sm text-label-sm mb-xl">
                    <span className="material-symbols-outlined text-[16px]">location_on</span>
                    Remote
                  </div>
                </div>
                <Link to="/jobs" className="w-full bg-primary text-white py-sm rounded-lg font-label-md text-label-md hover:opacity-90 transition-standard text-center inline-block">Apply Now</Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-surface-container-low w-full py-xl border-t border-outline-variant">
        <div className="flex flex-col md:flex-row justify-between items-center px-gutter max-w-container-max mx-auto gap-lg">
          <div className="flex flex-col items-center md:items-start gap-xs">
            <div className="flex items-center gap-sm">
              <img alt="CareerNova Logo" className="h-6 w-6" src="https://lh3.googleusercontent.com/aida/AP1WRLsmT_HUv8Yp4_p3305S3Duzm6yTXpTT79rXnKCEw12LdTp57AyBoZPSgLzf9UPgn3cQumccagA31_Lyz3anfpStTY2TRbZs2crit4vztiAv54VSJmae6oNcsxDPxDVY-9UxygQEbc-PGO2jExB0zQWpBwnrpBBWuI-EBTXQMgZr0rUzmhZEkSvZyYQ3iifnxSm0A8O342t-fSP_5ScTGpfdlob9icOhR3z_eWt1uvmApaKVtKqWRcJ7Gp0" />
              <span className="font-headline-sm text-headline-sm font-bold text-primary">CareerNova</span>
            </div>
            <p className="font-body-sm text-body-sm text-secondary opacity-80 mt-xs">© 2026 CareerNova. All rights reserved.</p>
          </div>
          <div className="flex flex-wrap justify-center gap-xl">
            <Link to="#" className="font-body-sm text-body-sm text-secondary hover:underline hover:text-primary transition-opacity">Privacy Policy</Link>
            <Link to="#" className="font-body-sm text-body-sm text-secondary hover:underline hover:text-primary transition-opacity">Terms of Service</Link>
            <Link to="#" className="font-body-sm text-body-sm text-secondary hover:underline hover:text-primary transition-opacity">Help Center</Link>
            <Link to="#" className="font-body-sm text-body-sm text-secondary hover:underline hover:text-primary transition-opacity">Contact Us</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
