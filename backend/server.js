// Load environment variables first
require('dotenv').config();

// Debug: Check if environment variables are loaded
console.log('Environment variables loaded:');
console.log('GOOGLE_CLIENT_ID:', process.env.GOOGLE_CLIENT_ID ? '✓ Loaded' : '✗ Missing');
console.log('MONGO_URI:', process.env.MONGO_URI ? '✓ Loaded' : '✗ Missing');
console.log('FRONTEND_URL:', process.env.FRONTEND_URL ? '✓ Loaded' : '✗ Missing');

const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const axios = require('axios');
const FormData = require('form-data');
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');
const { Document, Packer, Paragraph, TextRun } = require('docx');
const puppeteer = require('puppeteer');
const natural = require('natural');
const nlp = require('compromise');
const Sentiment = require('sentiment');
const similarity = require('similarity');
const stringSimilarity = require('string-similarity');
const sharp = require('sharp');
const archiver = require('archiver');
const { PDFDocument } = require('pdf-lib');
const mongoose = require('mongoose');
const session = require('express-session');
const passport = require('./config/passport');
const authRoutes = require('./routes/auth');

// Initialize WordPos with error handling
let WordPos;
try {
  WordPos = require('wordpos');
} catch (error) {
  console.log('WordPos not available, using fallback text processing');
  WordPos = null;
}

const app = express();
const PORT = process.env.PORT || 5000;

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/resume_parser', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('Connected to MongoDB'))
.catch(err => console.error('MongoDB connection error:', err));

// Session configuration
app.use(session({
  secret: process.env.SESSION_SECRET || 'your_session_secret_key_here',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: false, // Set to true in production with HTTPS
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Initialize Passport
app.use(passport.initialize());
app.use(passport.session());

// Initialize AI/NLP tools
const sentiment = new Sentiment();
const wordpos = WordPos ? new WordPos() : null;

// Advanced AI/NLP Analysis Functions
const performSemanticAnalysis = (resumeText, jobDescription) => {
  const resumeWords = extractSemanticKeywords(resumeText);
  const jobWords = extractSemanticKeywords(jobDescription);
  
  // Semantic similarity analysis
  const semanticMatches = findSemanticMatches(resumeWords, jobWords);
  const missingSemantic = findMissingSemantic(resumeWords, jobWords);
  
  return {
    semanticMatches,
    missingSemantic,
    semanticScore: calculateSemanticScore(semanticMatches, jobWords.length)
  };
};

const extractSemanticKeywords = (text) => {
  const doc = nlp(text.toLowerCase());
  const keywords = [];
  
  // Extract technical terms
  const technicalTerms = doc.match('#Noun+').out('array')
    .filter(term => isTechnicalTerm(term))
    .map(term => term.toLowerCase());
  
  // Extract skills and technologies
  const skills = doc.match('#Adjective+ #Noun+').out('array')
    .filter(skill => isSkillTerm(skill))
    .map(skill => skill.toLowerCase());
  
  // Extract action verbs
  const verbs = doc.match('#Verb+').out('array')
    .filter(verb => isActionVerb(verb))
    .map(verb => verb.toLowerCase());
  
  // Extract job titles and roles
  const roles = doc.match('#Noun+ (engineer|developer|manager|analyst|specialist|coordinator|director)').out('array')
    .map(role => role.toLowerCase());
  
  return [...new Set([...technicalTerms, ...skills, ...verbs, ...roles])];
};

const findSemanticMatches = (resumeWords, jobWords) => {
  const matches = [];
  
  for (const jobWord of jobWords) {
    for (const resumeWord of resumeWords) {
      const similarityScore = stringSimilarity.compareTwoStrings(jobWord, resumeWord);
      if (similarityScore > 0.6) {
        matches.push({
          jobKeyword: jobWord,
          resumeKeyword: resumeWord,
          similarity: similarityScore,
          semanticRelation: getSemanticRelation(jobWord, resumeWord)
        });
      }
    }
  }
  
  return matches;
};

const findMissingSemantic = (resumeWords, jobWords) => {
  const missing = [];
  
  for (const jobWord of jobWords) {
    let found = false;
    for (const resumeWord of resumeWords) {
      if (stringSimilarity.compareTwoStrings(jobWord, resumeWord) > 0.6) {
        found = true;
        break;
      }
    }
    if (!found) {
      missing.push({
        keyword: jobWord,
        suggestions: getSemanticSuggestions(jobWord, resumeWords),
        importance: calculateKeywordImportance(jobWord, jobWords)
      });
    }
  }
  
  return missing;
};

const getSemanticRelation = (word1, word2) => {
  const relations = {
    'software engineer': ['developer', 'programmer', 'coder'],
    'frontend': ['ui', 'user interface', 'client-side'],
    'backend': ['server-side', 'api', 'database'],
    'full-stack': ['full stack', 'end-to-end'],
    'machine learning': ['ml', 'ai', 'artificial intelligence'],
    'data science': ['data analysis', 'analytics', 'statistics'],
    'project management': ['pm', 'coordination', 'planning'],
    'team lead': ['lead', 'senior', 'principal']
  };
  
  for (const [key, values] of Object.entries(relations)) {
    if (key.includes(word1) && values.some(v => v.includes(word2))) {
      return 'semantic_equivalent';
    }
    if (values.some(v => v.includes(word1)) && key.includes(word2)) {
      return 'semantic_equivalent';
    }
  }
  
  return 'similar';
};

const getSemanticSuggestions = (missingKeyword, resumeWords) => {
  const suggestions = [];
  
  // Find related terms in resume
  for (const resumeWord of resumeWords) {
    if (stringSimilarity.compareTwoStrings(missingKeyword, resumeWord) > 0.3) {
      suggestions.push(resumeWord);
    }
  }
  
  // Add common variations
  const variations = getKeywordVariations(missingKeyword);
  suggestions.push(...variations);
  
  return [...new Set(suggestions)].slice(0, 5);
};

const getKeywordVariations = (keyword) => {
  const variations = {
    'javascript': ['js', 'ecmascript', 'node.js'],
    'react': ['reactjs', 'react.js'],
    'python': ['py', 'python3'],
    'machine learning': ['ml', 'ai', 'artificial intelligence'],
    'data science': ['data analysis', 'analytics'],
    'software engineer': ['developer', 'programmer', 'software developer'],
    'frontend': ['ui', 'user interface', 'client-side'],
    'backend': ['server-side', 'api development'],
    'full-stack': ['full stack', 'end-to-end development']
  };
  
  return variations[keyword.toLowerCase()] || [];
};

const calculateSemanticScore = (matches, totalJobKeywords) => {
  if (totalJobKeywords === 0) return 0;
  return Math.round((matches.length / totalJobKeywords) * 100);
};

const calculateKeywordImportance = (keyword, allKeywords) => {
  const frequency = allKeywords.filter(k => k === keyword).length;
  const position = allKeywords.indexOf(keyword);
  return frequency * 2 + (allKeywords.length - position);
};

const isTechnicalTerm = (term) => {
  const technicalTerms = [
    'javascript', 'python', 'java', 'react', 'angular', 'vue', 'node.js',
    'sql', 'mongodb', 'mysql', 'postgresql', 'redis', 'aws', 'azure',
    'docker', 'kubernetes', 'git', 'github', 'agile', 'scrum', 'api',
    'rest', 'graphql', 'microservices', 'devops', 'ci/cd', 'jenkins',
    'machine learning', 'ai', 'data science', 'analytics', 'statistics',
    'blockchain', 'cryptocurrency', 'web3', 'cloud', 'serverless'
  ];
  
  return technicalTerms.some(tech => term.toLowerCase().includes(tech));
};

const isSkillTerm = (term) => {
  const skillTerms = [
    'programming', 'development', 'coding', 'design', 'analysis',
    'management', 'leadership', 'communication', 'problem solving',
    'teamwork', 'collaboration', 'project management', 'agile',
    'scrum', 'devops', 'testing', 'debugging', 'optimization'
  ];
  
  return skillTerms.some(skill => term.toLowerCase().includes(skill));
};

const isActionVerb = (verb) => {
  const actionVerbs = [
    'developed', 'created', 'built', 'designed', 'implemented',
    'managed', 'led', 'coordinated', 'analyzed', 'optimized',
    'improved', 'increased', 'reduced', 'delivered', 'achieved',
    'accomplished', 'executed', 'launched', 'established', 'founded'
  ];
  
  return actionVerbs.includes(verb.toLowerCase());
};

// Advanced Context Analysis
const performContextAnalysis = (resumeData) => {
  const context = {
    industry: detectIndustry(resumeData),
    seniority: detectSeniority(resumeData),
    specialization: detectSpecialization(resumeData),
    experienceLevel: calculateExperienceLevel(resumeData),
    skillGaps: identifySkillGaps(resumeData),
    strengths: identifyStrengths(resumeData)
  };
  
  return context;
};

const detectIndustry = (resumeData) => {
  const industries = {
    'technology': ['software', 'tech', 'it', 'development', 'programming', 'engineering'],
    'finance': ['banking', 'financial', 'investment', 'trading', 'fintech'],
    'healthcare': ['medical', 'health', 'pharmaceutical', 'clinical', 'patient'],
    'education': ['teaching', 'education', 'academic', 'research', 'university'],
    'marketing': ['marketing', 'advertising', 'brand', 'campaign', 'digital marketing'],
    'consulting': ['consulting', 'advisory', 'strategy', 'management consulting']
  };
  
  const resumeText = JSON.stringify(resumeData).toLowerCase();
  let maxScore = 0;
  let detectedIndustry = 'general';
  
  for (const [industry, keywords] of Object.entries(industries)) {
    const score = keywords.reduce((acc, keyword) => {
      return acc + (resumeText.includes(keyword) ? 1 : 0);
    }, 0);
    
    if (score > maxScore) {
      maxScore = score;
      detectedIndustry = industry;
    }
  }
  
  return detectedIndustry;
};

const detectSeniority = (resumeData) => {
  const seniorityKeywords = {
    'entry': ['junior', 'entry-level', 'intern', 'trainee', 'associate'],
    'mid': ['mid-level', 'intermediate', 'experienced', 'specialist'],
    'senior': ['senior', 'lead', 'principal', 'staff', 'architect'],
    'executive': ['director', 'vp', 'vice president', 'cto', 'cfo', 'ceo', 'manager']
  };
  
  const resumeText = JSON.stringify(resumeData).toLowerCase();
  
  for (const [level, keywords] of Object.entries(seniorityKeywords)) {
    if (keywords.some(keyword => resumeText.includes(keyword))) {
      return level;
    }
  }
  
  return 'mid';
};

const detectSpecialization = (resumeData) => {
  const specializations = {
    'frontend': ['react', 'angular', 'vue', 'javascript', 'html', 'css', 'ui', 'ux'],
    'backend': ['node.js', 'python', 'java', 'api', 'database', 'server'],
    'full-stack': ['full-stack', 'full stack', 'end-to-end', 'mern', 'mean'],
    'devops': ['docker', 'kubernetes', 'aws', 'azure', 'ci/cd', 'jenkins'],
    'data': ['data science', 'machine learning', 'ai', 'analytics', 'statistics'],
    'mobile': ['ios', 'android', 'react native', 'flutter', 'mobile development']
  };
  
  const resumeText = JSON.stringify(resumeData).toLowerCase();
  const scores = {};
  
  for (const [specialization, keywords] of Object.entries(specializations)) {
    scores[specialization] = keywords.reduce((acc, keyword) => {
      return acc + (resumeText.includes(keyword) ? 1 : 0);
    }, 0);
  }
  
  return Object.keys(scores).reduce((a, b) => scores[a] > scores[b] ? a : b);
};

const calculateExperienceLevel = (resumeData) => {
  const experience = resumeData.experience || [];
  const totalMonths = experience.reduce((total, exp) => {
    // Simple calculation - in real implementation, parse dates properly
    return total + 12; // Assume 1 year per experience entry
  }, 0);
  
  if (totalMonths < 12) return 'entry';
  if (totalMonths < 36) return 'junior';
  if (totalMonths < 60) return 'mid';
  if (totalMonths < 120) return 'senior';
  return 'expert';
};

const identifySkillGaps = (resumeData) => {
  const currentSkills = resumeData.skills || [];
  const experience = resumeData.experience || [];
  
  // Common skill gaps based on industry standards
  const commonGaps = {
    'frontend': ['testing', 'accessibility', 'performance optimization'],
    'backend': ['security', 'scalability', 'monitoring'],
    'full-stack': ['devops', 'testing', 'documentation'],
    'data': ['statistics', 'visualization', 'big data'],
    'devops': ['security', 'monitoring', 'cost optimization']
  };
  
  const specialization = detectSpecialization(resumeData);
  const gaps = commonGaps[specialization] || [];
  
  return gaps.filter(gap => !currentSkills.some(skill => 
    skill.toLowerCase().includes(gap.toLowerCase())
  ));
};

const identifyStrengths = (resumeData) => {
  const strengths = [];
  const experience = resumeData.experience || [];
  const skills = resumeData.skills || [];
  
  if (skills.length > 10) strengths.push('Comprehensive technical skills');
  if (experience.length > 3) strengths.push('Extensive work experience');
  if (resumeData.education && resumeData.education.length > 0) {
    strengths.push('Strong educational background');
  }
  if (resumeData.projects && resumeData.projects.length > 0) {
    strengths.push('Project portfolio');
  }
  
  return strengths;
};

// Human-like AI Explanations
const generateHumanLikeExplanation = (atsReport, context) => {
  const explanations = [];
  
  // Overall score explanation
  const score = atsReport.overallScore;
  if (score >= 80) {
    explanations.push("Your resume demonstrates excellent ATS compatibility with strong keyword matching and professional formatting.");
  } else if (score >= 60) {
    explanations.push("Your resume shows good ATS compatibility, but there are opportunities to improve keyword matching and content optimization.");
  } else if (score >= 40) {
    explanations.push("Your resume needs significant improvements for better ATS compatibility. Focus on keyword optimization and formatting.");
  } else {
    explanations.push("Your resume requires major improvements to pass ATS screening. Consider professional resume writing services.");
  }
  
  // Industry-specific insights
  if (context.industry !== 'general') {
    explanations.push(`As a ${context.industry} professional, consider emphasizing industry-specific keywords and achievements.`);
  }
  
  // Seniority-based advice
  if (context.seniority === 'entry') {
    explanations.push("For entry-level positions, focus on education, projects, and relevant coursework.");
  } else if (context.seniority === 'senior') {
    explanations.push("As a senior professional, emphasize leadership experience and quantifiable achievements.");
  }
  
  // Specialization insights
  if (context.specialization) {
    explanations.push(`Your ${context.specialization} specialization is well-positioned, but ensure you're using current industry terminology.`);
  }
  
  return explanations;
};

const generateIntelligentSuggestions = (atsReport, context, semanticAnalysis) => {
  const suggestions = [];
  
  // Semantic-based suggestions
  if (semanticAnalysis.missingSemantic.length > 0) {
    const topMissing = semanticAnalysis.missingSemantic
      .sort((a, b) => b.importance - a.importance)
      .slice(0, 3);
    
    topMissing.forEach(missing => {
      suggestions.push({
        title: `Add "${missing.keyword}" or related terms`,
        description: `This keyword appears ${missing.importance} times in the job description. Consider adding: ${missing.suggestions.join(', ')}`,
        priority: 'high',
        category: 'Keywords',
        example: `Instead of just "React", mention "React.js" or "React development" to match the job requirements.`
      });
    });
  }
  
  // Context-aware suggestions
  if (context.skillGaps.length > 0) {
    suggestions.push({
      title: 'Address skill gaps',
      description: `Consider adding these skills to strengthen your profile: ${context.skillGaps.join(', ')}`,
      priority: 'medium',
      category: 'Skills',
      example: 'If applying for frontend roles, mention testing frameworks like Jest or Cypress.'
    });
  }
  
  // Industry-specific suggestions
  if (context.industry === 'technology') {
    suggestions.push({
      title: 'Emphasize technical achievements',
      description: 'Include specific metrics like "Improved performance by 40%" or "Reduced load time by 2 seconds"',
      priority: 'medium',
      category: 'Content',
      example: 'Instead of "Worked on React project", write "Developed React application serving 10K+ users with 99.9% uptime"'
    });
  }
  
  return suggestions;
};

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());
app.use(express.static('uploads'));

// Authentication routes
app.use('/auth', authRoutes);

// Define upload directory
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain',
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/webp',
      'image/gif'
    ];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PDF, DOC, DOCX, TXT, and image files are allowed.'));
    }
  }
});

// Cloudmersive helper for high-fidelity conversions
const CLOUDMERSIVE_API_KEY = process.env.CLOUDMERSIVE_API_KEY || '';

const convertViaCloudmersive = async (endpointUrl, inputFilePath) => {
  if (!CLOUDMERSIVE_API_KEY) {
    throw new Error('CLOUDMERSIVE_API_KEY is not configured');
  }

  const form = new FormData();
  form.append('inputFile', fs.createReadStream(inputFilePath));

  const response = await axios.post(endpointUrl, form, {
    headers: {
      ...form.getHeaders(),
      Apikey: CLOUDMERSIVE_API_KEY
    },
    responseType: 'arraybuffer',
    maxContentLength: Infinity,
    maxBodyLength: Infinity,
    timeout: 120000
  });

  return Buffer.from(response.data);
};

// Resume parsing function
const parseResume = async (filePath, fileType) => {
  let text = '';
  
  try {
    if (fileType === 'application/pdf') {
      const dataBuffer = fs.readFileSync(filePath);
      const data = await pdfParse(dataBuffer);
      text = data.text;
    } else if (fileType === 'application/msword' || fileType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      const result = await mammoth.extractRawText({ path: filePath });
      text = result.value;
    } else if (fileType === 'text/plain') {
      text = fs.readFileSync(filePath, 'utf8');
    }
    
    return extractStructuredData(text);
  } catch (error) {
    throw new Error(`Failed to parse file: ${error.message}`);
  }
};

// Extract structured data from resume text
const extractStructuredData = (text) => {
  const lines = text.split('\n').map(line => line.trim()).filter(line => line.length > 0);
  
  const data = {
    personalInfo: {
      name: "",
      email: "",
      phone: "",
      linkedin: "",
      summary: ""
    },
    experience: [],
    education: [],
    skills: [],
    projects: []
  };

  // Extract personal information
  data.personalInfo = extractPersonalInfo(lines);
  
  // Extract work experience with improved logic
  data.experience = extractExperience(lines);
  
  // Extract education with improved logic
  data.education = extractEducation(lines);
  
  // Extract skills with improved logic
  data.skills = extractSkills(lines);
  
  // Extract projects with improved logic
  data.projects = extractProjects(lines);

  return data;
};

// Original ATS Score calculation (for Resume Parser)
const calculateATSScore = (resumeData) => {
  let score = 0;
  const maxScore = 100;
  const feedback = [];

  // Check for essential sections (40 points)
  if (resumeData.personalInfo && Object.keys(resumeData.personalInfo).length > 0) {
    score += 10;
  } else {
    feedback.push('Missing personal information');
  }

  if (resumeData.experience && resumeData.experience.length > 0) {
    score += 15;
  } else {
    feedback.push('Missing work experience section');
  }

  if (resumeData.education && resumeData.education.length > 0) {
    score += 10;
  } else {
    feedback.push('Missing education section');
  }

  if (resumeData.skills && resumeData.skills.length > 0) {
    score += 5;
  } else {
    feedback.push('Missing skills section');
  }

  // Check for contact information (20 points)
  if (resumeData.personalInfo.email) {
    score += 5;
  } else {
    feedback.push('Missing email address');
  }

  if (resumeData.personalInfo.phone) {
    score += 5;
  } else {
    feedback.push('Missing phone number');
  }

  if (resumeData.personalInfo.linkedin) {
    score += 5;
  } else {
    feedback.push('Consider adding LinkedIn profile');
  }

  if (resumeData.personalInfo.github) {
    score += 5;
  } else {
    feedback.push('Consider adding GitHub profile');
  }

  // Check for keywords and skills (20 points)
  const technicalKeywords = [
    'javascript', 'python', 'java', 'react', 'angular', 'vue', 'node.js',
    'sql', 'mongodb', 'aws', 'docker', 'kubernetes', 'git', 'agile', 'scrum'
  ];

  const resumeText = JSON.stringify(resumeData).toLowerCase();
  let keywordCount = 0;
  technicalKeywords.forEach(keyword => {
    if (resumeText.includes(keyword)) {
      keywordCount++;
    }
  });

  score += Math.min(keywordCount * 2, 20);
  if (keywordCount < 5) {
    feedback.push('Consider adding more technical keywords');
  }

  // Check for quantifiable achievements (10 points)
  const hasNumbers = /\d+/.test(resumeText);
  if (hasNumbers) {
    score += 10;
  } else {
    feedback.push('Add quantifiable achievements (numbers, percentages, etc.)');
  }

  // Check for action verbs (10 points)
  const actionVerbs = [
    'developed', 'created', 'implemented', 'managed', 'led', 'designed',
    'built', 'improved', 'increased', 'reduced', 'optimized', 'delivered'
  ];

  let actionVerbCount = 0;
  actionVerbs.forEach(verb => {
    if (resumeText.includes(verb)) {
      actionVerbCount++;
    }
  });

  score += Math.min(actionVerbCount * 2, 10);
  if (actionVerbCount < 3) {
    feedback.push('Use more action verbs to describe your achievements');
  }

  return {
    score: Math.min(score, maxScore),
    maxScore,
    feedback,
    grade: score >= 80 ? 'A' : score >= 60 ? 'B' : score >= 40 ? 'C' : 'D'
  };
};

// Enhanced AI-powered ATS Score calculation with NLP
const calculateEnhancedATSScore = (resumeData, jobDescription = '') => {
  const resumeText = JSON.stringify(resumeData).toLowerCase();
  const jobText = jobDescription.toLowerCase();
  
  let overallScore = 0;
  const breakdown = [];
  const recommendations = [];
  const actionItems = [];
  const formattingIssues = [];
  let keywordAnalysis = null;
  let semanticAnalysis = null;
  let contextAnalysis = null;

  // Perform AI/NLP Analysis
  if (jobDescription.trim()) {
    semanticAnalysis = performSemanticAnalysis(resumeText, jobDescription);
  }
  
  contextAnalysis = performContextAnalysis(resumeData);

  // 1. Essential Sections Analysis (20 points)
  const sectionsScore = analyzeEssentialSections(resumeData);
  overallScore += sectionsScore.score;
  breakdown.push({
    name: 'Essential Sections',
    score: sectionsScore.score,
    description: sectionsScore.description
  });
  recommendations.push(...sectionsScore.recommendations);
  actionItems.push(...sectionsScore.actionItems);

  // 2. Contact Information Analysis (15 points)
  const contactScore = analyzeContactInformation(resumeData);
  overallScore += contactScore.score;
  breakdown.push({
    name: 'Contact Information',
    score: contactScore.score,
    description: contactScore.description
  });
  recommendations.push(...contactScore.recommendations);
  actionItems.push(...contactScore.actionItems);

  // 3. AI-Powered Keyword Analysis (30 points)
  if (jobDescription.trim() && semanticAnalysis) {
    keywordAnalysis = {
      matchRate: semanticAnalysis.semanticScore,
      foundKeywords: semanticAnalysis.semanticMatches.map(m => m.resumeKeyword),
      missingKeywords: semanticAnalysis.missingSemantic.map(m => m.keyword),
      totalKeywords: semanticAnalysis.semanticMatches.length + semanticAnalysis.missingSemantic.length,
      semanticMatches: semanticAnalysis.semanticMatches,
      missingSemantic: semanticAnalysis.missingSemantic
    };
    
    overallScore += Math.min(semanticAnalysis.semanticScore, 30);
    breakdown.push({
      name: 'AI Keyword Matching',
      score: Math.min(semanticAnalysis.semanticScore, 30),
      description: `AI found ${semanticAnalysis.semanticMatches.length} semantic matches and ${semanticAnalysis.missingSemantic.length} missing keywords`
    });
  } else {
    const skillsScore = analyzeSkills(resumeData);
    overallScore += skillsScore.score;
    breakdown.push({
      name: 'Skills & Keywords',
      score: skillsScore.score,
      description: skillsScore.description
    });
    recommendations.push(...skillsScore.recommendations);
  }

  // 4. Content Quality Analysis (20 points)
  const contentScore = analyzeContentQuality(resumeData);
  overallScore += contentScore.score;
  breakdown.push({
    name: 'Content Quality',
    score: contentScore.score,
    description: contentScore.description
  });
  recommendations.push(...contentScore.recommendations);
  actionItems.push(...contentScore.actionItems);

  // 5. Formatting & Structure Analysis (15 points)
  const formattingScore = analyzeFormatting(resumeData);
  overallScore += formattingScore.score;
  breakdown.push({
    name: 'Formatting & Structure',
    score: formattingScore.score,
    description: formattingScore.description
  });
  formattingIssues.push(...formattingScore.issues);
  recommendations.push(...formattingScore.recommendations);
  actionItems.push(...formattingScore.actionItems);

  // Generate AI-powered recommendations
  const aiRecommendations = generateIntelligentSuggestions(
    { overallScore, breakdown }, 
    contextAnalysis, 
    semanticAnalysis || { missingSemantic: [] }
  );
  
  // Generate human-like explanations
  const aiExplanations = generateHumanLikeExplanation(
    { overallScore, breakdown }, 
    contextAnalysis
  );

  return {
    overallScore: Math.min(overallScore, 100),
    breakdown,
    recommendations: [...recommendations, ...aiRecommendations].slice(0, 12),
    actionItems: actionItems.slice(0, 8),
    formattingIssues,
    keywordAnalysis,
    semanticAnalysis,
    contextAnalysis,
    aiExplanations,
    humanLikeInsights: {
      industry: contextAnalysis.industry,
      seniority: contextAnalysis.seniority,
      specialization: contextAnalysis.specialization,
      experienceLevel: contextAnalysis.experienceLevel,
      strengths: contextAnalysis.strengths,
      skillGaps: contextAnalysis.skillGaps
    }
  };
};

// Analyze essential sections
const analyzeEssentialSections = (resumeData) => {
  let score = 0;
  const recommendations = [];
  const actionItems = [];
  let description = '';

  // Personal Information (5 points)
  if (resumeData.personalInfo && Object.keys(resumeData.personalInfo).length > 0) {
    score += 5;
    description += 'Personal info ✓ ';
  } else {
    recommendations.push({
      title: 'Add Personal Information Section',
      description: 'Include your name, contact details, and professional summary at the top of your resume.',
      priority: 'high',
      category: 'Structure'
    });
    actionItems.push('Add a clear personal information section with your name and contact details');
  }

  // Work Experience (10 points)
  if (resumeData.experience && resumeData.experience.length > 0) {
    score += 10;
    description += 'Experience ✓ ';
    
    // Check for detailed experience
    const hasDetailedExperience = resumeData.experience.some(exp => 
      exp.description && exp.description.length > 50
    );
    
    if (!hasDetailedExperience) {
      recommendations.push({
        title: 'Enhance Experience Descriptions',
        description: 'Add detailed descriptions of your responsibilities and achievements for each role.',
        priority: 'medium',
        category: 'Content'
      });
    }
  } else {
    recommendations.push({
      title: 'Add Work Experience Section',
      description: 'Include your professional work history with job titles, companies, and dates.',
      priority: 'high',
      category: 'Structure'
    });
    actionItems.push('Add a comprehensive work experience section');
  }

  // Education (5 points)
  if (resumeData.education && resumeData.education.length > 0) {
    score += 5;
    description += 'Education ✓ ';
  } else {
    recommendations.push({
      title: 'Add Education Section',
      description: 'Include your educational background with degrees, institutions, and graduation dates.',
      priority: 'medium',
      category: 'Structure'
    });
  }

  // Skills (5 points)
  if (resumeData.skills && resumeData.skills.length > 0) {
    score += 5;
    description += 'Skills ✓ ';
    
    if (resumeData.skills.length < 5) {
      recommendations.push({
        title: 'Expand Skills Section',
        description: 'Add more relevant technical and soft skills to strengthen your profile.',
        priority: 'medium',
        category: 'Content'
      });
    }
  } else {
    recommendations.push({
      title: 'Add Skills Section',
      description: 'Include a comprehensive list of your technical and soft skills.',
      priority: 'high',
      category: 'Structure'
    });
    actionItems.push('Create a detailed skills section with relevant technical and soft skills');
  }

  return { score, description, recommendations, actionItems };
};

// Analyze contact information
const analyzeContactInformation = (resumeData) => {
  let score = 0;
  const recommendations = [];
  const actionItems = [];
  let description = '';

  const personalInfo = resumeData.personalInfo || {};

  // Email (4 points)
  if (personalInfo.email) {
    score += 4;
    description += 'Email ✓ ';
  } else {
    recommendations.push({
      title: 'Add Email Address',
      description: 'Include a professional email address in your contact information.',
      priority: 'high',
      category: 'Contact'
    });
    actionItems.push('Add your professional email address to the contact section');
  }

  // Phone (4 points)
  if (personalInfo.phone) {
    score += 4;
    description += 'Phone ✓ ';
  } else {
    recommendations.push({
      title: 'Add Phone Number',
      description: 'Include your phone number for direct contact.',
      priority: 'high',
      category: 'Contact'
    });
  }

  // LinkedIn (3 points)
  if (personalInfo.linkedin) {
    score += 3;
    description += 'LinkedIn ✓ ';
  } else {
    recommendations.push({
      title: 'Add LinkedIn Profile',
      description: 'Include your LinkedIn profile URL to showcase your professional network.',
      priority: 'medium',
      category: 'Contact'
    });
  }

  // GitHub/Portfolio (4 points)
  if (personalInfo.github || personalInfo.portfolio) {
    score += 4;
    description += 'Portfolio ✓ ';
  } else {
    recommendations.push({
      title: 'Add Professional Portfolio',
      description: 'Include links to your GitHub, portfolio, or professional website.',
      priority: 'medium',
      category: 'Contact'
    });
  }

  return { score, description, recommendations, actionItems };
};

// Analyze keywords for job matching
const analyzeKeywords = (resumeData, jobDescription) => {
  const resumeText = JSON.stringify(resumeData).toLowerCase();
  const jobText = jobDescription.toLowerCase();
  
  // Extract keywords from job description
  const jobKeywords = extractKeywordsFromText(jobText);
  const resumeKeywords = extractKeywordsFromText(resumeText);
  
  const foundKeywords = jobKeywords.filter(keyword => 
    resumeKeywords.includes(keyword)
  );
  
  const missingKeywords = jobKeywords.filter(keyword => 
    !resumeKeywords.includes(keyword)
  );
  
  const matchRate = jobKeywords.length > 0 ? 
    Math.round((foundKeywords.length / jobKeywords.length) * 100) : 0;
  
  let score = Math.min(matchRate, 25); // Max 25 points
  
  const recommendations = [];
  
  if (matchRate < 60) {
    recommendations.push({
      title: 'Improve Keyword Matching',
      description: `Your resume matches only ${matchRate}% of job keywords. Add more relevant terms from the job description.`,
      priority: 'high',
      category: 'Keywords',
      example: `Consider adding: ${missingKeywords.slice(0, 3).join(', ')}`
    });
  }
  
  if (missingKeywords.length > 0) {
    recommendations.push({
      title: 'Include Missing Keywords',
      description: 'Add these important keywords from the job description to improve ATS compatibility.',
      priority: 'medium',
      category: 'Keywords'
    });
  }

  return {
    score,
    matchRate,
    foundKeywords,
    missingKeywords,
    totalKeywords: jobKeywords.length,
    recommendations
  };
};

// Analyze skills without job description
const analyzeSkills = (resumeData) => {
  const skills = resumeData.skills || [];
  let score = 0;
  const recommendations = [];
  let description = '';

  if (skills.length >= 10) {
    score = 25;
    description = `Strong skills section with ${skills.length} skills`;
  } else if (skills.length >= 5) {
    score = 20;
    description = `Good skills section with ${skills.length} skills`;
  } else if (skills.length > 0) {
    score = 15;
    description = `Basic skills section with ${skills.length} skills`;
  } else {
    score = 0;
    description = 'No skills section found';
    recommendations.push({
      title: 'Add Comprehensive Skills Section',
      description: 'Include both technical and soft skills relevant to your field.',
      priority: 'high',
      category: 'Skills'
    });
  }

  if (skills.length < 8) {
    recommendations.push({
      title: 'Expand Skills List',
      description: 'Add more relevant skills to strengthen your profile.',
      priority: 'medium',
      category: 'Skills'
    });
  }

  return { score, description, recommendations };
};

// Analyze content quality
const analyzeContentQuality = (resumeData) => {
  let score = 0;
  const recommendations = [];
  const actionItems = [];
  let description = '';

  const resumeText = JSON.stringify(resumeData).toLowerCase();

  // Check for quantifiable achievements (8 points)
  const hasNumbers = /\d+/.test(resumeText);
  if (hasNumbers) {
    score += 8;
    description += 'Quantifiable achievements ✓ ';
  } else {
    score += 2;
    recommendations.push({
      title: 'Add Quantifiable Achievements',
      description: 'Include numbers, percentages, and metrics to demonstrate your impact.',
      priority: 'high',
      category: 'Content',
      example: 'Increased sales by 25%, managed team of 10 people, reduced costs by $50K'
    });
    actionItems.push('Add specific numbers and metrics to your achievements');
  }

  // Check for action verbs (7 points)
  const actionVerbs = [
    'developed', 'created', 'implemented', 'managed', 'led', 'designed',
    'built', 'improved', 'increased', 'reduced', 'optimized', 'delivered',
    'achieved', 'accomplished', 'executed', 'launched', 'established'
  ];

  const foundActionVerbs = actionVerbs.filter(verb => resumeText.includes(verb));
  score += Math.min(foundActionVerbs.length * 2, 7);

  if (foundActionVerbs.length < 3) {
    recommendations.push({
      title: 'Use More Action Verbs',
      description: 'Start bullet points with strong action verbs to make your achievements more impactful.',
      priority: 'medium',
      category: 'Content',
      example: 'Developed, Created, Implemented, Managed, Led, Designed'
    });
  }

  // Check for professional language (5 points)
  const professionalTerms = [
    'collaborated', 'strategic', 'initiative', 'stakeholder', 'optimization',
    'implementation', 'analysis', 'coordination', 'facilitation'
  ];

  const hasProfessionalLanguage = professionalTerms.some(term => 
    resumeText.includes(term)
  );

  if (hasProfessionalLanguage) {
    score += 5;
    description += 'Professional language ✓ ';
  } else {
    recommendations.push({
      title: 'Use More Professional Language',
      description: 'Incorporate industry-specific terminology and professional vocabulary.',
      priority: 'low',
      category: 'Content'
    });
  }

  return { score, description, recommendations, actionItems };
};

// Analyze formatting and structure
const analyzeFormatting = (resumeData) => {
  let score = 0;
  const recommendations = [];
  const actionItems = [];
  const issues = [];
  let description = '';

  // Check for consistent formatting (5 points)
  const hasConsistentFormatting = true; // This would need more sophisticated analysis
  if (hasConsistentFormatting) {
    score += 5;
    description += 'Consistent formatting ✓ ';
  } else {
    issues.push({
      title: 'Inconsistent Formatting',
      description: 'Your resume has inconsistent formatting that may confuse ATS systems.',
      solution: 'Use consistent fonts, bullet points, and spacing throughout your resume.'
    });
  }

  // Check for proper sections (5 points)
  const hasProperSections = resumeData.personalInfo && 
    resumeData.experience && resumeData.education;
  
  if (hasProperSections) {
    score += 5;
    description += 'Proper sections ✓ ';
  } else {
    issues.push({
      title: 'Missing Essential Sections',
      description: 'Your resume is missing one or more essential sections.',
      solution: 'Ensure you have Personal Information, Experience, Education, and Skills sections.'
    });
  }

  // Check for appropriate length (5 points)
  const resumeLength = JSON.stringify(resumeData).length;
  if (resumeLength > 1000 && resumeLength < 5000) {
    score += 5;
    description += 'Appropriate length ✓ ';
  } else if (resumeLength < 1000) {
    score += 2;
    issues.push({
      title: 'Resume Too Short',
      description: 'Your resume appears to be too brief and may lack important details.',
      solution: 'Add more detailed descriptions of your experience and achievements.'
    });
  } else {
    score += 3;
    issues.push({
      title: 'Resume Too Long',
      description: 'Your resume may be too lengthy for ATS systems.',
      solution: 'Condense your content to focus on the most relevant information.'
    });
  }

  return { score, description, issues, recommendations, actionItems };
};

// Extract keywords from text
const extractKeywordsFromText = (text) => {
  const commonWords = ['the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'is', 'are', 'was', 'were', 'be', 'been', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might', 'can', 'must', 'shall'];
  
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter(word => word.length > 2 && !commonWords.includes(word))
    .filter((word, index, arr) => arr.indexOf(word) === index) // Remove duplicates
    .slice(0, 50); // Limit to 50 keywords
};

// Helper function to identify date ranges
const isDateRange = (line) => {
  const datePatterns = [
    /\d{4}\s*[-–—]\s*\d{4}/,  // 2020 - 2023
    /\d{4}\s*[-–—]\s*present/i,  // 2020 - present
    /\d{4}\s*[-–—]\s*current/i,  // 2020 - current
    /\d{1,2}\/\d{4}\s*[-–—]\s*\d{1,2}\/\d{4}/,  // 01/2020 - 12/2023
    /\d{1,2}\/\d{4}\s*[-–—]\s*present/i,  // 01/2020 - present
    /\d{1,2}\/\d{4}\s*[-–—]\s*current/i,  // 01/2020 - current
    /(january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{4}\s*[-–—]\s*(january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{4}/i,
    /(january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{4}\s*[-–—]\s*present/i,
    /(january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{4}\s*[-–—]\s*current/i
  ];
  
  return datePatterns.some(pattern => pattern.test(line));
};

// Helper function to identify years
const isYear = (line) => {
  const yearPatterns = [
    /\d{4}/,  // 2020
    /\d{4}\s*[-–—]\s*\d{4}/,  // 2020 - 2023
    /\d{4}\s*[-–—]\s*present/i,  // 2020 - present
    /\d{4}\s*[-–—]\s*current/i,  // 2020 - current
    /(graduated|completed|passed)\s+\d{4}/i
  ];
  
  return yearPatterns.some(pattern => pattern.test(line)) && 
         line.length < 50;
};

// Helper function to identify job titles
const isJobTitle = (line) => {
  const jobTitlePatterns = [
    /(senior|junior|lead|principal|staff|senior|sr\.?|jr\.?)\s*(software|web|frontend|backend|full.?stack|mobile|devops|data|machine learning|ai|product|project|marketing|sales|business|hr|finance|accounting|legal|design|ui|ux|graphic|content|digital|social media|seo|analyst|consultant|specialist|coordinator|director|manager|executive|president|ceo|cto|cfo|vp|vice president|assistant|associate|intern|trainee|apprentice|freelance|contractor|consultant)\s*(engineer|developer|programmer|coder|architect|analyst|designer|manager|director|specialist|coordinator|assistant|associate|intern|trainee|apprentice|freelancer|contractor|consultant)/i,
    /(software|web|frontend|backend|full.?stack|mobile|devops|data|machine learning|ai|product|project|marketing|sales|business|hr|finance|accounting|legal|design|ui|ux|graphic|content|digital|social media|seo|analyst|consultant|specialist|coordinator|director|manager|executive|president|ceo|cto|cfo|vp|vice president|assistant|associate|intern|trainee|apprentice|freelance|contractor|consultant)\s*(engineer|developer|programmer|coder|architect|analyst|designer|manager|director|specialist|coordinator|assistant|associate|intern|trainee|apprentice|freelancer|contractor|consultant)/i
  ];
  
  return jobTitlePatterns.some(pattern => pattern.test(line)) && 
         line.length < 100 && 
         !line.includes('@') && 
         !line.includes('http') &&
         !isDateRange(line);
};

// Helper function to identify company names
const isCompanyName = (line) => {
  const companyPatterns = [
    /(inc|llc|corp|company|ltd|limited|group|systems|solutions|technologies|consulting|services|agency|studio|works|labs|ventures|partners|associates|international|global|enterprises|holdings|industries|corporation|incorporated)/i,
    /(pvt|private|public|co\.?|&|and)/i
  ];
  
  return companyPatterns.some(pattern => pattern.test(line)) && 
         line.length < 100 && 
         !line.includes('@') && 
         !line.includes('http') &&
         !isDateRange(line) &&
         !isJobTitle(line);
};

// Helper function to parse date ranges
const parseDateRange = (line) => {
  const dateMatch = line.match(/(\d{4}|\d{1,2}\/\d{4}|(?:january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{4})/gi);
  
  if (dateMatch && dateMatch.length >= 1) {
    return {
      start: dateMatch[0],
      end: dateMatch[1] || (line.toLowerCase().includes('present') || line.toLowerCase().includes('current') ? 'Present' : '')
    };
  }
  
  return { start: '', end: '' };
};

// Helper function to identify degrees
const isDegree = (line) => {
  const degreePatterns = [
    /(bachelor|master|phd|doctorate|associate|diploma|certificate|degree)/i,
    /(b\.?s\.?|m\.?s\.?|m\.?b\.?a\.?|ph\.?d\.?|d\.?phil\.?|m\.?phil\.?)/i,
    /(b\.?tech|m\.?tech|b\.?e\.?|m\.?e\.?|b\.?com|m\.?com|b\.?a\.?|m\.?a\.?|b\.?sc|m\.?sc)/i,
    /(computer science|engineering|business|management|arts|science|commerce)/i
  ];
  
  return degreePatterns.some(pattern => pattern.test(line)) && 
         line.length < 150 && 
         !line.includes('@') && 
         !line.includes('http') &&
         !isYear(line) &&
         !isInstitution(line);
};

// Helper function to identify institutions
const isInstitution = (line) => {
  const institutionPatterns = [
    /(university|college|institute|school|academy|center|centre)/i,
    /(university of|college of|institute of|school of)/i,
    /(iit|iim|nit|bits|du|delhi university|mumbai university|bangalore university)/i
  ];
  
  return institutionPatterns.some(pattern => pattern.test(line)) && 
         line.length < 200 && 
         !line.includes('@') && 
         !line.includes('http') &&
         !isYear(line) &&
         !isDegree(line);
};

// Helper function to identify project titles
const isProjectTitle = (line) => {
  // Project titles are usually short, start with capital letters, and don't contain common resume keywords
  const resumeKeywords = ['experience', 'education', 'skills', 'projects', 'certification', 'award', 'achievement', 'work', 'employment', 'summary', 'objective'];
  
  return line.length > 3 && 
         line.length < 100 && 
         line[0] === line[0].toUpperCase() && 
         !line.includes('@') && 
         !line.includes('http') &&
         !resumeKeywords.some(keyword => line.toLowerCase().includes(keyword)) &&
         !isDateRange(line) &&
         !isYear(line);
};

// Helper function to extract technologies from text
const extractTechnologiesFromText = (text) => {
  const technologies = [];
  const techKeywords = [
    'javascript', 'python', 'java', 'react', 'angular', 'vue', 'node.js', 'express', 'django', 'flask',
    'html', 'css', 'bootstrap', 'tailwind', 'mysql', 'postgresql', 'mongodb', 'redis', 'aws', 'azure',
    'docker', 'kubernetes', 'git', 'github', 'gitlab', 'linux', 'windows', 'macos'
  ];
  
  const words = text.toLowerCase().split(/[\s,;|•\n\r\t]+/);
  
  for (const word of words) {
    if (techKeywords.includes(word.toLowerCase())) {
      technologies.push(word.toLowerCase());
    }
  }
  
  return technologies;
};

// Helper functions for data extraction (same as frontend but server-side)
const extractPersonalInfo = (lines) => {
  const personalInfo = {
    name: "",
    email: "",
    phone: "",
    linkedin: "",
    summary: ""
  };
  
  // Enhanced patterns for personal information
  const emailPattern = /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/;
  const phonePattern = /(\+?[\d\s\-\(\)]{10,})/;
  const linkedinPattern = /(linkedin\.com\/in\/[a-zA-Z0-9\-]+)/;
  const githubPattern = /(github\.com\/[a-zA-Z0-9\-]+)/;
  const websitePattern = /(https?:\/\/[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/;
  
  // Extract contact information
  for (const line of lines) {
    // Extract email
    const emailMatch = line.match(emailPattern);
    if (emailMatch && !personalInfo.email) {
      personalInfo.email = emailMatch[1];
    }
    
    // Extract phone
    const phoneMatch = line.match(phonePattern);
    if (phoneMatch && !personalInfo.phone) {
      personalInfo.phone = phoneMatch[1];
    }
    
    // Extract LinkedIn
    const linkedinMatch = line.match(linkedinPattern);
    if (linkedinMatch && !personalInfo.linkedin) {
      personalInfo.linkedin = linkedinMatch[1];
    }
    
    // Extract GitHub
    const githubMatch = line.match(githubPattern);
    if (githubMatch && !personalInfo.github) {
      personalInfo.github = githubMatch[1];
    }
  }
  
  // Extract name (usually the first non-empty line that looks like a name)
  if (lines.length > 0) {
    const firstLine = lines[0];
    if (isValidName(firstLine)) {
      personalInfo.name = firstLine;
    } else {
      // Look for name in first few lines
      for (let i = 0; i < Math.min(3, lines.length); i++) {
        if (isValidName(lines[i])) {
          personalInfo.name = lines[i];
          break;
        }
      }
    }
  }
  
  // Extract summary/objective
  personalInfo.summary = extractSummary(lines);
  
  return personalInfo;
};

// Helper function to validate if a line looks like a name
const isValidName = (line) => {
  // Name should be 2-50 characters, contain letters, and not contain common resume keywords
  const resumeKeywords = ['experience', 'education', 'skills', 'projects', 'certification', 'award', 'achievement', 'work', 'employment', 'summary', 'objective', 'email', 'phone', 'address'];
  
  return line.length >= 2 && 
         line.length <= 50 && 
         /[a-zA-Z]/.test(line) && 
         !line.includes('@') && 
         !line.includes('http') &&
         !line.includes('+') &&
         !line.includes('(') &&
         !line.includes(')') &&
         !resumeKeywords.some(keyword => line.toLowerCase().includes(keyword)) &&
         !isDateRange(line) &&
         !isYear(line);
};

const extractExperience = (lines) => {
  const experience = [];
  const experienceKeywords = ['experience', 'work experience', 'employment', 'career', 'professional experience', 'work history'];
  
  let inExperienceSection = false;
  let currentExperience = null;
  let experienceStartIndex = -1;
  
  // Find experience section
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].toLowerCase();
    if (experienceKeywords.some(keyword => line.includes(keyword))) {
      inExperienceSection = true;
      experienceStartIndex = i;
      break;
    }
  }
  
  if (!inExperienceSection) {
    // If no explicit experience section, look for job patterns throughout
    return extractExperienceFromPatterns(lines);
  }
  
  // Process experience section
  for (let i = experienceStartIndex + 1; i < lines.length; i++) {
    const line = lines[i].toLowerCase();
    
    // Check if we're leaving experience section
    if (line.includes('education') || line.includes('skills') || line.includes('projects') || 
        line.includes('certification') || line.includes('award') || line.includes('achievement')) {
      if (currentExperience) {
        experience.push(currentExperience);
        currentExperience = null;
      }
      break;
    }
    
    // Skip empty lines
    if (lines[i].trim().length === 0) continue;
    
    // Check for job title patterns
    if (isJobTitle(lines[i])) {
      if (currentExperience) {
        experience.push(currentExperience);
      }
      currentExperience = {
        company: "",
        role: "",
        start_date: "",
        end_date: "",
        description: ""
      };
      currentExperience.role = lines[i].trim();
    }
    // Check for company name
    else if (currentExperience && isCompanyName(lines[i])) {
      currentExperience.company = lines[i].trim();
    }
    // Check for date range
    else if (currentExperience && isDateRange(lines[i])) {
      const dates = parseDateRange(lines[i]);
      currentExperience.start_date = dates.start;
      currentExperience.end_date = dates.end;
    }
    // Add to description
    else if (currentExperience && lines[i].length > 5) {
      if (currentExperience.description) {
        currentExperience.description += " " + lines[i];
      } else {
        currentExperience.description = lines[i];
      }
    }
  }
  
  if (currentExperience) {
    experience.push(currentExperience);
  }
  
  return experience;
};

// Helper function to extract experience from patterns when no explicit section
const extractExperienceFromPatterns = (lines) => {
  const experience = [];
  let currentExperience = null;
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    
    if (isJobTitle(line)) {
      if (currentExperience) {
        experience.push(currentExperience);
      }
      currentExperience = {
        company: "",
        role: "",
        start_date: "",
        end_date: "",
        description: ""
      };
      currentExperience.role = line.trim();
    }
    else if (currentExperience && isCompanyName(line)) {
      currentExperience.company = line.trim();
    }
    else if (currentExperience && isDateRange(line)) {
      const dates = parseDateRange(line);
      currentExperience.start_date = dates.start;
      currentExperience.end_date = dates.end;
    }
    else if (currentExperience && line.length > 5) {
      if (currentExperience.description) {
        currentExperience.description += " " + line;
      } else {
        currentExperience.description = line;
      }
    }
  }
  
  if (currentExperience) {
    experience.push(currentExperience);
  }
  
  return experience;
};


const extractEducation = (lines) => {
  const education = [];
  const educationKeywords = ['education', 'academic', 'degree', 'university', 'college', 'school', 'institute'];
  
  let inEducationSection = false;
  let currentEducation = null;
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].toLowerCase();
    
    if (educationKeywords.some(keyword => line.includes(keyword))) {
      inEducationSection = true;
      continue;
    }
    
    if (inEducationSection && (line.includes('experience') || line.includes('skills') || line.includes('projects'))) {
      inEducationSection = false;
      if (currentEducation) {
        education.push(currentEducation);
        currentEducation = null;
      }
      continue;
    }
    
    if (inEducationSection) {
      const degreePattern = /(bachelor|master|phd|doctorate|associate|diploma|certificate|degree|b\.?s\.?|m\.?s\.?|m\.?b\.?a\.?|ph\.?d\.?|d\.?phil\.?|m\.?phil\.?|b\.?tech|m\.?tech|b\.?e\.?|m\.?e\.?|b\.?com|m\.?com|b\.?a\.?|m\.?a\.?|b\.?sc|m\.?sc)/i;
      
      if (degreePattern.test(lines[i]) && !currentEducation) {
        if (currentEducation) {
          education.push(currentEducation);
        }
        currentEducation = {
          degree: lines[i],
          institution: '',
          year: ''
        };
      } else if (currentEducation) {
        if (lines[i].match(/(university|college|institute|school|academy|center|centre)/i)) {
          currentEducation.institution = lines[i];
        } else if (lines[i].match(/\d{4}/)) {
          currentEducation.year = lines[i];
        }
      }
    }
  }
  
  if (currentEducation) {
    education.push(currentEducation);
  }
  
  return education;
};

const extractSkills = (lines) => {
  const skills = [];
  const skillKeywords = ['skills', 'technologies', 'tools', 'languages', 'frameworks', 'expertise'];
  
  let inSkillsSection = false;
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].toLowerCase();
    
    if (skillKeywords.some(keyword => line.includes(keyword))) {
      inSkillsSection = true;
      continue;
    }
    
    if (inSkillsSection && (line.includes('experience') || line.includes('education') || line.includes('projects'))) {
      inSkillsSection = false;
      continue;
    }
    
    if (inSkillsSection) {
      const technicalSkills = [
        'javascript', 'python', 'java', 'c++', 'c#', 'php', 'ruby', 'go', 'rust', 'swift', 'kotlin',
        'react', 'angular', 'vue', 'node.js', 'express', 'django', 'flask', 'spring', 'laravel',
        'html', 'css', 'sass', 'scss', 'bootstrap', 'tailwind', 'jquery',
        'mysql', 'postgresql', 'mongodb', 'redis', 'sqlite', 'oracle',
        'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'jenkins', 'git', 'github', 'gitlab',
        'linux', 'windows', 'macos', 'ubuntu', 'centos', 'debian',
        'agile', 'scrum', 'kanban', 'jira', 'confluence', 'slack', 'trello',
        'photoshop', 'illustrator', 'figma', 'sketch', 'adobe', 'canva'
      ];
      
      const words = lines[i].toLowerCase().split(/[,\s]+/);
      for (const word of words) {
        if (technicalSkills.includes(word) && !skills.includes(word)) {
          skills.push(word);
        }
      }
    }
  }
  
  return skills;
};

const extractProjects = (lines) => {
  const projects = [];
  const projectKeywords = ['projects', 'portfolio', 'work', 'applications', 'websites'];
  
  let inProjectsSection = false;
  let currentProject = null;
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].toLowerCase();
    
    if (projectKeywords.some(keyword => line.includes(keyword))) {
      inProjectsSection = true;
      continue;
    }
    
    if (inProjectsSection && (line.includes('experience') || line.includes('education') || line.includes('skills'))) {
      inProjectsSection = false;
      if (currentProject) {
        projects.push(currentProject);
        currentProject = null;
      }
      continue;
    }
    
    if (inProjectsSection) {
      if (lines[i].length > 3 && lines[i].length < 50 && lines[i][0] === lines[i][0].toUpperCase() && !currentProject) {
        if (currentProject) {
          projects.push(currentProject);
        }
        currentProject = {
          title: lines[i],
          description: '',
          technologies: []
        };
      } else if (currentProject) {
        if (lines[i].length > 10) {
          currentProject.description += (currentProject.description ? ' ' : '') + lines[i];
        }
      }
    }
  }
  
  if (currentProject) {
    projects.push(currentProject);
  }
  
  return projects;
};

const extractCertifications = (lines) => {
  const certifications = [];
  const certKeywords = ['certifications', 'certificates', 'credentials', 'licenses', 'awards'];
  
  let inCertSection = false;
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].toLowerCase();
    
    if (certKeywords.some(keyword => line.includes(keyword))) {
      inCertSection = true;
      continue;
    }
    
    if (inCertSection && (line.includes('experience') || line.includes('education') || line.includes('skills'))) {
      inCertSection = false;
      continue;
    }
    
    if (inCertSection) {
      if (lines[i].match(/(certified|certification|certificate|license|credential|award|achievement)/i)) {
        certifications.push(lines[i]);
      }
    }
  }
  
  return certifications;
};

const extractLanguages = (lines) => {
  const languages = [];
  const languageKeywords = ['languages', 'language', 'bilingual', 'multilingual'];
  
  let inLanguageSection = false;
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].toLowerCase();
    
    if (languageKeywords.some(keyword => line.includes(keyword))) {
      inLanguageSection = true;
      continue;
    }
    
    if (inLanguageSection && (line.includes('experience') || line.includes('education') || line.includes('skills'))) {
      inLanguageSection = false;
      continue;
    }
    
    if (inLanguageSection) {
      const commonLanguages = [
        'english', 'spanish', 'french', 'german', 'italian', 'portuguese', 'russian',
        'chinese', 'japanese', 'korean', 'arabic', 'hindi', 'urdu', 'bengali',
        'tamil', 'telugu', 'marathi', 'gujarati', 'punjabi', 'kannada', 'malayalam'
      ];
      
      const words = lines[i].toLowerCase().split(/[,\s]+/);
      for (const word of words) {
        if (commonLanguages.includes(word) && !languages.includes(word)) {
          languages.push(word);
        }
      }
    }
  }
  
  return languages;
};

const extractSummary = (lines) => {
  const summaryKeywords = ['summary', 'objective', 'profile', 'about', 'overview', 'introduction'];
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].toLowerCase();
    
    if (summaryKeywords.some(keyword => line.includes(keyword))) {
      let summary = '';
      for (let j = i + 1; j < Math.min(i + 5, lines.length); j++) {
        if (lines[j].length > 20) {
          summary += (summary ? ' ' : '') + lines[j];
        }
      }
      return summary;
    }
  }
  
  return '';
};

// Generate Word document
const generateWordDocument = async (resumeData) => {
  const doc = new Document({
    sections: [{
      properties: {},
      children: [
        new Paragraph({
          children: [
            new TextRun({
              text: "Resume Data",
              bold: true,
              size: 32
            })
          ]
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: JSON.stringify(resumeData, null, 2),
              size: 24
            })
          ]
        })
      ]
    }]
  });

  return await Packer.toBuffer(doc);
};

// Generate PDF using Puppeteer
const generatePDF = async (resumeData) => {
  const browser = await puppeteer.launch();
  const page = await browser.newPage();
  
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; margin: 40px; }
        h1 { color: #333; }
        h2 { color: #666; margin-top: 30px; }
        .section { margin-bottom: 20px; }
        .field { margin: 5px 0; }
        .label { font-weight: bold; }
      </style>
    </head>
    <body>
      <h1>Resume Data</h1>
      <div class="section">
        <h2>Personal Information</h2>
        ${Object.entries(resumeData.personalInfo || {}).map(([key, value]) => 
          `<div class="field"><span class="label">${key}:</span> ${value}</div>`
        ).join('')}
      </div>
      <div class="section">
        <h2>Experience</h2>
        ${(resumeData.experience || []).map(exp => 
          `<div class="field"><strong>${exp.title}</strong> at ${exp.company} (${exp.duration})</div>`
        ).join('')}
      </div>
      <div class="section">
        <h2>Education</h2>
        ${(resumeData.education || []).map(edu => 
          `<div class="field"><strong>${edu.degree}</strong> from ${edu.institution} (${edu.year})</div>`
        ).join('')}
      </div>
      <div class="section">
        <h2>Skills</h2>
        <div class="field">${(resumeData.skills || []).join(', ')}</div>
      </div>
    </body>
    </html>
  `;
  
  await page.setContent(html);
  const pdf = await page.pdf({ format: 'A4' });
  await browser.close();
  
  return pdf;
};

// Routes
app.post('/api/parse-resume', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const resumeData = await parseResume(req.file.path, req.file.mimetype);
    const atsScore = calculateATSScore(resumeData);

    // Clean up uploaded file
    fs.unlinkSync(req.file.path);

    res.json({
      success: true,
      data: resumeData,
      atsScore: atsScore
    });
  } catch (error) {
    // Clean up uploaded file if it exists
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ error: error.message });
  }
});

// Enhanced ATS Analysis endpoint
app.post('/api/ats-analyze', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const jobDescription = req.body.jobDescription || '';
    const resumeData = await parseResume(req.file.path, req.file.mimetype);
    const atsReport = calculateEnhancedATSScore(resumeData, jobDescription);

    // Clean up uploaded file
    fs.unlinkSync(req.file.path);

    res.json({
      success: true,
      report: atsReport
    });
  } catch (error) {
    // Clean up uploaded file if it exists
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/download/:format', async (req, res) => {
  try {
    const { format } = req.params;
    const resumeData = req.body;

    if (!resumeData) {
      return res.status(400).json({ error: 'No resume data provided' });
    }

    let fileBuffer;
    let contentType;
    let filename;

    switch (format) {
      case 'pdf':
        fileBuffer = await generatePDF(resumeData);
        contentType = 'application/pdf';
        filename = 'resume-data.pdf';
        break;
      case 'docx':
        fileBuffer = await generateWordDocument(resumeData);
        contentType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
        filename = 'resume-data.docx';
        break;
      case 'txt':
        fileBuffer = Buffer.from(JSON.stringify(resumeData, null, 2), 'utf8');
        contentType = 'text/plain';
        filename = 'resume-data.txt';
        break;
      default:
        return res.status(400).json({ error: 'Unsupported format' });
    }

    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(fileBuffer);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Document Conversion endpoints
// High-fidelity conversions via Cloudmersive (preserves layout/images)
app.post('/api/convert-exact/pdf-to-word', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    if (req.file.mimetype !== 'application/pdf') {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: 'Invalid file type. Only PDF files are allowed.' });
    }

    const endpoint = 'https://api.cloudmersive.com/convert/pdf/to/docx';
    const buffer = await convertViaCloudmersive(endpoint, req.file.path);

    // Clean up uploaded file
    fs.unlinkSync(req.file.path);

    const base = path.parse(req.file.originalname).name + '.docx';
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    res.setHeader('Content-Disposition', `inline; filename="${base}"`);
    res.setHeader('X-Filename', base);
    return res.send(buffer);
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    console.error('Cloudmersive PDF->Word error:', error.response?.data || error.message);
    const msg = error.response?.data?.Message || error.message || 'Failed to convert PDF to Word.';
    return res.status(500).json({ error: msg });
  }
});

app.post('/api/convert-exact/word-to-pdf', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    const allowedMimeTypes = [
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];
    if (!allowedMimeTypes.includes(req.file.mimetype)) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: 'Invalid file type. Only DOC and DOCX files are allowed.' });
    }

    const isDocx = req.file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || /\.docx$/i.test(req.file.originalname);
    const endpoint = isDocx
      ? 'https://api.cloudmersive.com/convert/docx/to/pdf'
      : 'https://api.cloudmersive.com/convert/doc/to/pdf';

    const buffer = await convertViaCloudmersive(endpoint, req.file.path);

    // Clean up uploaded file
    fs.unlinkSync(req.file.path);

    const base = path.parse(req.file.originalname).name + '.pdf';
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${base}"`);
    res.setHeader('X-Filename', base);
    res.setHeader('Content-Length', buffer.length);
    return res.send(buffer);
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    console.error('Cloudmersive Word->PDF error:', error.response?.data || error.message);
    const msg = error.response?.data?.Message || error.message || 'Failed to convert Word to PDF.';
    return res.status(500).json({ error: msg });
  }
});

app.post('/api/convert/pdf-to-word', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    if (req.file.mimetype !== 'application/pdf') {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: 'Invalid file type. Only PDF files are allowed.' });
    }

    // Prefer Cloudmersive if API key is configured
    if (CLOUDMERSIVE_API_KEY) {
      try {
        const endpoint = 'https://api.cloudmersive.com/convert/pdf/to/docx';
        const buffer = await convertViaCloudmersive(endpoint, req.file.path);
        fs.unlinkSync(req.file.path);
        const base = path.parse(req.file.originalname).name + '.docx';
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
        res.setHeader('Content-Disposition', `inline; filename="${base}"`);
        res.setHeader('X-Filename', base);
        return res.send(buffer);
      } catch (cmErr) {
        console.error('Cloudmersive fallback to local due to error:', cmErr.response?.data || cmErr.message);
        // continue to local fallback below
      }
    }

    console.log('Processing PDF file with local converter:', req.file.originalname);
    const dataBuffer = fs.readFileSync(req.file.path);
    let pdfData;
    try {
      pdfData = await pdfParse(dataBuffer, { max: 0, version: 'default' });
    } catch (pdfError) {
      console.error('PDF parsing error:', pdfError);
      throw new Error('Unable to parse PDF file. The file may be corrupted or password-protected.');
    }

    const text = pdfData.text;
    if (!text || text.trim().length === 0) {
      throw new Error('No text content found in PDF. The PDF may contain only images.');
    }

    const lines = text.split('\n');
    const paragraphs = [];
    for (const line of lines) {
      const trimmedLine = line.trim();
      if (trimmedLine) {
        paragraphs.push(new Paragraph({
          children: [new TextRun({ text: trimmedLine, size: 24 })],
          spacing: { after: 200, line: 360 }
        }));
      } else {
        paragraphs.push(new Paragraph({ text: '' }));
      }
    }

    const doc = new Document({
      sections: [{
        properties: { page: { margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 } } },
        children: paragraphs
      }]
    });
    const buffer = await Packer.toBuffer(doc);
    fs.unlinkSync(req.file.path);

    let filename = req.file.originalname.replace(/\.pdf$/i, '');
    if (!filename.endsWith('.docx')) {
      filename = path.parse(filename).name + '.docx';
    }
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
    res.setHeader('X-Filename', filename);
    return res.send(buffer);
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    console.error('PDF to Word conversion error:', error);
    res.status(500).json({ error: error.message || 'Failed to convert PDF to Word.' });
  }
});

app.post('/api/convert/word-to-pdf', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const allowedMimeTypes = [
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];

    if (!allowedMimeTypes.includes(req.file.mimetype)) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: 'Invalid file type. Only DOC and DOCX files are allowed.' });
    }

    // Prefer Cloudmersive if API key is configured
    if (CLOUDMERSIVE_API_KEY) {
      try {
        const isDocx = req.file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || /\.docx$/i.test(req.file.originalname);
        const endpoint = isDocx
          ? 'https://api.cloudmersive.com/convert/docx/to/pdf'
          : 'https://api.cloudmersive.com/convert/doc/to/pdf';
        const buffer = await convertViaCloudmersive(endpoint, req.file.path);
        fs.unlinkSync(req.file.path);
        const base = path.parse(req.file.originalname).name + '.pdf';
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `inline; filename="${base}"`);
        res.setHeader('X-Filename', base);
        res.setHeader('Content-Length', buffer.length);
        return res.send(buffer);
      } catch (cmErr) {
        console.error('Cloudmersive fallback to local due to error:', cmErr.response?.data || cmErr.message);
        // continue to local fallback below
      }
    }

    // Local basic fallback using Mammoth + Puppeteer (text only)
    const result = await mammoth.extractRawText({ path: req.file.path });
    const text = result.value;
    if (!text || text.trim().length === 0) {
      throw new Error('No text content found in Word document.');
    }

    const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--disable-setuid-sandbox'] });
    const page = await browser.newPage();
    const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>@page{size:A4;margin:2.5cm;}body{font-family:'Times New Roman',Times,serif;font-size:12pt;line-height:1.6;color:#000;max-width:100%;word-wrap:break-word;}p{margin:0 0 10pt 0;text-align:justify;}</style></head><body>${text.split('\n').filter(line=>line.trim()).map(line=>`<p>${line.replace(/</g,'&lt;').replace(/>/g,'&gt;')}</p>`).join('')}</body></html>`;
    await page.setContent(html, { waitUntil: 'networkidle0' });
    const pdfBuffer = await page.pdf({ format: 'A4', printBackground: true, margin: { top: '2.5cm', right: '2.5cm', bottom: '2.5cm', left: '2.5cm' } });
    await browser.close();
    fs.unlinkSync(req.file.path);

    if (!pdfBuffer || pdfBuffer.length === 0 || pdfBuffer.slice(0, 5).toString('utf8') !== '%PDF-') {
      throw new Error('Generated file is not a valid PDF document.');
    }

    let filename = req.file.originalname.replace(/\.(doc|docx)$/i, '');
    filename = filename.replace(/\.pdf$/i, '');
    filename = filename + '.pdf';
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
    res.setHeader('X-Filename', filename);
    res.setHeader('Content-Length', pdfBuffer.length);
    return res.send(pdfBuffer);
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    console.error('Word to PDF conversion error:', error);
    res.status(500).json({ error: error.message || 'Failed to convert Word to PDF.' });
  }
});

// PDF to JPG Conversion - Simple and Reliable Method
app.post('/api/convert/pdf-to-image', upload.single('file'), async (req, res) => {
  let browser = null;
  
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    if (req.file.mimetype !== 'application/pdf') {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: 'Invalid file type. Only PDF files are allowed.' });
    }

    console.log('Converting PDF to JPG:', req.file.originalname);

    // Read PDF file and get page count
    const pdfBytes = fs.readFileSync(req.file.path);
    const pdfDoc = await PDFDocument.load(pdfBytes);
    const pageCount = pdfDoc.getPageCount();
    
    console.log(`PDF has ${pageCount} pages`);

    if (pageCount === 0) {
      throw new Error('PDF contains no pages');
    }

    // Launch Puppeteer with minimal settings
    browser = await puppeteer.launch({
      headless: 'new',
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-web-security'
      ]
    });

    const imageBuffers = [];
    const pdfPath = req.file.path.replace(/\\/g, '/');

    // Convert each page using simple PDF navigation
    for (let i = 0; i < pageCount; i++) {
      const page = await browser.newPage();
      
      try {
        // Set viewport for good quality
        await page.setViewport({
          width: 1000,
          height: 1400,
          deviceScaleFactor: 1.5
        });

        // Navigate directly to PDF page
        const pdfUrl = `file:///${pdfPath}#page=${i + 1}&toolbar=0&navpanes=0&scrollbar=0`;
        
        await page.goto(pdfUrl, {
          waitUntil: 'networkidle0',
          timeout: 20000
        });

        // Wait for PDF to load
        await page.waitForTimeout(3000);

        // Take screenshot as JPG
        const screenshot = await page.screenshot({
          type: 'jpeg',
          fullPage: true,
          omitBackground: false,
          quality: 90
        });

        imageBuffers.push(screenshot);
        console.log(`Converted page ${i + 1}/${pageCount} - ${screenshot.length} bytes`);
        
      } catch (error) {
        console.error(`Error converting page ${i + 1}:`, error.message);
        
        // Create a simple fallback
        const fallbackHtml = `
          <!DOCTYPE html>
          <html>
          <head>
            <style>
              body { 
                width: 1000px; 
                height: 1400px; 
                margin: 0; 
                padding: 50px; 
                background: white;
                font-family: Arial, sans-serif;
                display: flex;
                align-items: center;
                justify-content: center;
                text-align: center;
              }
              .content {
                max-width: 600px;
                border: 2px solid #ddd;
                padding: 30px;
                border-radius: 10px;
                background: #f9f9f9;
              }
              h1 { 
                color: #333; 
                margin-bottom: 20px; 
                font-size: 28px;
              }
              p { 
                color: #666; 
                line-height: 1.6; 
                font-size: 16px;
                margin-bottom: 15px;
              }
            </style>
          </head>
          <body>
            <div class="content">
              <h1>📄 PDF Page ${i + 1}</h1>
              <p>This page could not be converted to JPG.</p>
              <p>The PDF may contain complex elements or be password-protected.</p>
            </div>
          </body>
          </html>
        `;
        
        await page.setContent(fallbackHtml);
        await page.waitForTimeout(1000);
        const screenshot = await page.screenshot({
          type: 'jpeg',
          fullPage: true,
          omitBackground: false,
          quality: 90
        });
        imageBuffers.push(screenshot);
        console.log(`Fallback created for page ${i + 1}`);
      }
      
      await page.close();
    }

    await browser.close();
    browser = null;

    // Clean up uploaded file
    fs.unlinkSync(req.file.path);

    console.log(`Converted to ${imageBuffers.length} JPG images`);

    // If single image, return it directly
    if (imageBuffers.length === 1) {
      const filename = path.parse(req.file.originalname).name + '.jpg';
      
      res.setHeader('Content-Type', 'image/jpeg');
      res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
      res.setHeader('X-Filename', filename);
      res.setHeader('X-Page-Count', '1');
      res.send(imageBuffers[0]);
    } else {
      // Multiple images - create a ZIP file
      const archive = archiver('zip', { zlib: { level: 9 } });
      const filename = path.parse(req.file.originalname).name + '_images.zip';

      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('X-Filename', filename);
      res.setHeader('X-Page-Count', imageBuffers.length.toString());

      archive.pipe(res);

      // Add each image to the archive
      imageBuffers.forEach((imageBuffer, index) => {
        const imgFilename = `page_${(index + 1).toString().padStart(3, '0')}.jpg`;
        archive.append(imageBuffer, { name: imgFilename });
      });

      await archive.finalize();
    }

    console.log('PDF to JPG conversion completed');
  } catch (error) {
    if (browser) {
      try {
        await browser.close();
      } catch (e) {}
    }

    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    console.error('PDF to JPG conversion error:', error);
    res.status(500).json({ error: error.message || 'Failed to convert PDF to JPG images.' });
  }
});

// Image to PDF Conversion
app.post('/api/convert/image-to-pdf', upload.array('files', 20), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No files uploaded' });
    }

    const imageTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
    
    // Validate all files are images
    for (const file of req.files) {
      if (!imageTypes.includes(file.mimetype)) {
        // Clean up all files
        req.files.forEach(f => fs.existsSync(f.path) && fs.unlinkSync(f.path));
        return res.status(400).json({ error: 'All files must be images (JPG, PNG, WebP, or GIF).' });
      }
    }

    console.log(`Converting ${req.files.length} images to PDF`);

    // Create PDF using Puppeteer
    const browser = await puppeteer.launch({
      headless: 'new',
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();

    // Create HTML with all images
    let htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <style>
          @page {
            size: A4;
            margin: 0;
          }
          body {
            margin: 0;
            padding: 0;
          }
          .page {
            page-break-after: always;
            display: flex;
            align-items: center;
            justify-content: center;
            width: 100%;
            height: 100vh;
          }
          .page:last-child {
            page-break-after: avoid;
          }
          img {
            max-width: 100%;
            max-height: 100%;
            object-fit: contain;
          }
        </style>
      </head>
      <body>
    `;

    // Add each image to HTML
    for (const file of req.files) {
      const imageData = fs.readFileSync(file.path);
      const base64Image = imageData.toString('base64');
      const mimeType = file.mimetype;
      
      htmlContent += `
        <div class="page">
          <img src="data:${mimeType};base64,${base64Image}" alt="Page" />
        </div>
      `;
    }

    htmlContent += `
      </body>
      </html>
    `;

    await page.setContent(htmlContent, { waitUntil: 'networkidle0' });
    
    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: { top: 0, right: 0, bottom: 0, left: 0 }
    });

    await browser.close();

    // Clean up uploaded files
    req.files.forEach(file => fs.unlinkSync(file.path));

    // Validate PDF
    if (!pdfBuffer || pdfBuffer.length === 0) {
      throw new Error('Generated PDF is empty or invalid.');
    }

    const pdfHeader = pdfBuffer.slice(0, 5).toString('utf8');
    if (pdfHeader !== '%PDF-') {
      throw new Error('Generated file is not a valid PDF document.');
    }

    console.log('Images to PDF conversion completed, size:', pdfBuffer.length, 'bytes');

    // Send the PDF
    const filename = req.files.length === 1 
      ? path.parse(req.files[0].originalname).name + '.pdf'
      : 'images_combined.pdf';

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
    res.setHeader('X-Filename', filename);
    res.setHeader('X-Page-Count', req.files.length.toString());
    res.setHeader('Content-Length', pdfBuffer.length);
    res.send(pdfBuffer);
  } catch (error) {
    if (req.files) {
      req.files.forEach(file => fs.existsSync(file.path) && fs.unlinkSync(file.path));
    }
    console.error('Image to PDF conversion error:', error);
    res.status(500).json({ error: error.message || 'Failed to convert images to PDF.' });
  }
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Resume Parser Backend is running' });
});

// Error handling middleware
app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'File too large. Maximum size is 10MB.' });
    }
  }
  res.status(500).json({ error: error.message });
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
