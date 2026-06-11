# CareerNova 🚀

**Smart Resume Analyzer & Job Matcher**

CareerNova is a next-generation career guidance platform designed to streamline the job search experience for students and the hiring process for recruiters. By leveraging AI, CareerNova analyzes student resumes in real-time, provides actionable feedback, and intelligently matches candidates to job postings.

---

## 🌟 Key Features

### For Students
- **Smart Resume Parsing:** Upload your PDF resume and have it parsed locally using `pdfjs-dist`.
- **AI Feedback:** Receive instant actionable feedback, a "Smart Score", and priority areas for improvement powered by Google Gemini AI.
- **Application Tracking:** Apply for jobs and track your application status (Applied, Accepted, Rejected) directly from your dashboard.

### For Recruiters
- **Job Postings:** Create, manage, and monitor job listings.
- **AI Fit Scoring:** See a Gemini AI-calculated Match Percentage for every applicant based on their resume vs. the job description.
- **Smart Resume Viewer:** View beautifully formatted plain-text versions of student resumes directly in the app without requiring external storage buckets.

### For Admins
- **Content Moderation:** Approve or reject pending job listings.
- **Analytics:** Monitor total users, active jobs, and platform metrics from a dedicated dashboard.

---

## 🛠️ Tech Stack

CareerNova is built on a modern, serverless architecture:

- **Frontend:** React.js, Vite, Tailwind CSS
- **State Management:** React Context API
- **Backend & Database:** Firebase (Firestore NoSQL)
- **Authentication:** Firebase Auth (Email/Password)
- **AI Integration:** Google Gemini AI API (`gemini-2.5-flash`) via the `@google/genai` client SDK.

---

## 🚀 Live Demo

**[Insert Vercel Link Here]**

*(Once deployed, replace the text above with your actual Vercel project URL)*

---

## 💻 Local Setup Instructions

Follow these steps to run the project locally on your machine.

### 1. Clone the repository
```bash
git clone https://github.com/Dustin00011/CareerNova.git
cd CareerNova
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Environment Variables
Create a `.env` file in the root directory and add your Firebase and Gemini credentials. Since this is a Vite project, all variables must be prefixed with `VITE_`.

```env
VITE_FIREBASE_API_KEY="your-firebase-api-key"
VITE_FIREBASE_AUTH_DOMAIN="your-project.firebaseapp.com"
VITE_FIREBASE_PROJECT_ID="your-project-id"
VITE_FIREBASE_STORAGE_BUCKET="your-project.appspot.com"
VITE_FIREBASE_MESSAGING_SENDER_ID="your-sender-id"
VITE_FIREBASE_APP_ID="your-app-id"
VITE_FIREBASE_MEASUREMENT_ID="your-measurement-id"

VITE_GEMINI_API_KEY="your-gemini-api-key"
```

### 4. Start the Development Server
```bash
npm run dev
```
The application will be running at `http://localhost:5173`.

---

## 🚢 Deployment

This project is optimized for deployment on **Vercel** or **Firebase Hosting**. 

A `vercel.json` file is already included in the repository to ensure React Router paths don't return 404 errors on refresh. To deploy:
1. Push your code to GitHub.
2. Import the repository into your Vercel dashboard.
3. Add the exact same environment variables from your `.env` file into the Vercel Environment Variables settings.
4. Deploy!

---
*README continuously updated as CareerNova evolves.*
