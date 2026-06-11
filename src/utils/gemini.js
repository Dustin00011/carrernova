import { GoogleGenAI } from "@google/genai";

export const ai = new GoogleGenAI({
  apiKey: import.meta.env.VITE_GEMINI_API_KEY || "dummy"
});

const extractJson = (text) => {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start !== -1 && end !== -1) {
    return JSON.parse(text.substring(start, end + 1));
  }
  return JSON.parse(text);
};

export const analyzeResume = async (resumeText) => {
  const prompt = `You are an expert technical recruiter and career coach. Analyze the following resume text and provide actionable feedback. Return ONLY a raw JSON object with the following structure, with no markdown formatting or code blocks:
{
  "score": 85,
  "summary": "Brief 2-sentence summary of the candidate's profile.",
  "strengths": [
    { "title": "Key Skill", "description": "Details about this strength" }
  ],
  "improvements": [
    { "title": "Missing Skill", "priority": "High", "description": "How to improve this" }
  ],
  "keywords": ["Skill1", "Skill2"]
}

Resume Text:
${resumeText}`;

  try {
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
    });
    
    return extractJson(response.text);
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    
    if (error.message && (error.message.includes('429') || error.message.includes('quota'))) {
      console.warn("Gemini API Rate Limit Exceeded. Using mock analysis fallback.");
      return {
        score: 82,
        summary: "Looks like we hit the Gemini API rate limit! This is a mock analysis so you can keep building. Wait a minute and try again for a real analysis.",
        strengths: [
          { title: "Mock Strength 1", description: "You have a great foundation in mock development." },
          { title: "Mock Strength 2", description: "Excellent use of placeholder text." }
        ],
        improvements: [
          { title: "Wait a minute", priority: "High", description: "The API rate limit is exceeded, so wait a minute before trying again." }
        ],
        keywords: ["Mock", "Fallback", "Rate Limit"]
      };
    }

    throw new Error("Failed to analyze resume with AI: " + (error.message || "Unknown error"));
  }
};

export const scoreResumeFit = async (resumeAnalysisResult, jobDescription) => {
  const prompt = `You are an expert technical recruiter. Score how well the candidate's resume fits the job description. Return ONLY a raw JSON object with the following structure, with no markdown formatting or code blocks:
{
  "matchPercentage": 85,
  "fitSummary": "A brief 2-sentence explanation of why they fit or don't fit.",
  "matchedSkills": ["Skill 1", "Skill 2"],
  "missingSkills": ["Skill 3", "Skill 4"],
  "improvementSuggestions": ["Suggestion 1", "Suggestion 2"]
}

Candidate's Resume Strengths and Summary (From previous analysis):
${JSON.stringify(resumeAnalysisResult)}

Job Description:
${jobDescription}`;

  try {
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
    });
    
    try {
      return extractJson(response.text);
    } catch (parseError) {
      console.error("Failed to parse Gemini response:", response.text);
      throw new Error("JSON Parse Error: " + parseError.message);
    }
  } catch (error) {
    console.error("Gemini Job Fit Error:", error);
    
    // Check if it's a rate limit error (429) and provide a fallback so development can continue
    if (error.message && (error.message.includes('429') || error.message.includes('quota'))) {
      console.warn("Gemini API Rate Limit Exceeded. Using mock fit score fallback.");
      return {
        matchPercentage: 78,
        fitSummary: "Looks like we hit the Gemini API rate limit! This is a mock score so you can keep building. Wait a minute and try again for a real score.",
        matchedSkills: ["React", "JavaScript", "TailwindCSS"],
        missingSkills: ["Node.js", "Docker"],
        improvementSuggestions: ["Learn backend technologies to become a full-stack developer.", "Add Docker to your skillset."]
      };
    }
    
    throw new Error(error.message || "Failed to score resume fit with AI.");
  }
};
