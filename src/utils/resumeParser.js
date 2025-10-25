// Resume parsing utility functions
import mammoth from 'mammoth'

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
  ]
  
  return datePatterns.some(pattern => pattern.test(line))
}

// Helper function to identify years
const isYear = (line) => {
  const yearPatterns = [
    /\d{4}/,  // 2020
    /\d{4}\s*[-–—]\s*\d{4}/,  // 2020 - 2023
    /\d{4}\s*[-–—]\s*present/i,  // 2020 - present
    /\d{4}\s*[-–—]\s*current/i,  // 2020 - current
    /(graduated|completed|passed)\s+\d{4}/i
  ]
  
  return yearPatterns.some(pattern => pattern.test(line)) && 
         line.length < 50
}

// Helper function to validate if a line looks like a name
const isValidName = (line) => {
  // Name should be 2-50 characters, contain letters, and not contain common resume keywords
  const resumeKeywords = ['experience', 'education', 'skills', 'projects', 'certification', 'award', 'achievement', 'work', 'employment', 'summary', 'objective', 'email', 'phone', 'address']
  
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
         !isYear(line)
}

// Helper function to identify job titles
const isJobTitle = (line) => {
  const jobTitlePatterns = [
    /(senior|junior|lead|principal|staff|senior|sr\.?|jr\.?)\s*(software|web|frontend|backend|full.?stack|mobile|devops|data|machine learning|ai|product|project|marketing|sales|business|hr|finance|accounting|legal|design|ui|ux|graphic|content|digital|social media|seo|analyst|consultant|specialist|coordinator|director|manager|executive|president|ceo|cto|cfo|vp|vice president|assistant|associate|intern|trainee|apprentice|freelance|contractor|consultant)\s*(engineer|developer|programmer|coder|architect|analyst|designer|manager|director|specialist|coordinator|assistant|associate|intern|trainee|apprentice|freelancer|contractor|consultant)/i,
    /(software|web|frontend|backend|full.?stack|mobile|devops|data|machine learning|ai|product|project|marketing|sales|business|hr|finance|accounting|legal|design|ui|ux|graphic|content|digital|social media|seo|analyst|consultant|specialist|coordinator|director|manager|executive|president|ceo|cto|cfo|vp|vice president|assistant|associate|intern|trainee|apprentice|freelance|contractor|consultant)\s*(engineer|developer|programmer|coder|architect|analyst|designer|manager|director|specialist|coordinator|assistant|associate|intern|trainee|apprentice|freelancer|contractor|consultant)/i
  ]
  
  return jobTitlePatterns.some(pattern => pattern.test(line)) && 
         line.length < 100 && 
         !line.includes('@') && 
         !line.includes('http') &&
         !isDateRange(line)
}

// Helper function to identify company names
const isCompanyName = (line) => {
  const companyPatterns = [
    /(inc|llc|corp|company|ltd|limited|group|systems|solutions|technologies|consulting|services|agency|studio|works|labs|ventures|partners|associates|international|global|enterprises|holdings|industries|corporation|incorporated)/i,
    /(pvt|private|public|co\.?|&|and)/i
  ]
  
  return companyPatterns.some(pattern => pattern.test(line)) && 
         line.length < 100 && 
         !line.includes('@') && 
         !line.includes('http') &&
         !isDateRange(line) &&
         !isJobTitle(line)
}

// Helper function to parse date ranges
const parseDateRange = (line) => {
  const dateMatch = line.match(/(\d{4}|\d{1,2}\/\d{4}|(?:january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{4})/gi)
  
  if (dateMatch && dateMatch.length >= 1) {
    return {
      start: dateMatch[0],
      end: dateMatch[1] || (line.toLowerCase().includes('present') || line.toLowerCase().includes('current') ? 'Present' : '')
    }
  }
  
  return { start: '', end: '' }
}

// Helper function to identify degrees
const isDegree = (line) => {
  const degreePatterns = [
    /(bachelor|master|phd|doctorate|associate|diploma|certificate|degree)/i,
    /(b\.?s\.?|m\.?s\.?|m\.?b\.?a\.?|ph\.?d\.?|d\.?phil\.?|m\.?phil\.?)/i,
    /(b\.?tech|m\.?tech|b\.?e\.?|m\.?e\.?|b\.?com|m\.?com|b\.?a\.?|m\.?a\.?|b\.?sc|m\.?sc)/i,
    /(computer science|engineering|business|management|arts|science|commerce)/i
  ]
  
  return degreePatterns.some(pattern => pattern.test(line)) && 
         line.length < 150 && 
         !line.includes('@') && 
         !line.includes('http') &&
         !isYear(line) &&
         !isInstitution(line)
}

// Helper function to identify institutions
const isInstitution = (line) => {
  const institutionPatterns = [
    /(university|college|institute|school|academy|center|centre)/i,
    /(university of|college of|institute of|school of)/i,
    /(iit|iim|nit|bits|du|delhi university|mumbai university|bangalore university)/i
  ]
  
  return institutionPatterns.some(pattern => pattern.test(line)) && 
         line.length < 200 && 
         !line.includes('@') && 
         !line.includes('http') &&
         !isYear(line) &&
         !isDegree(line)
}

// Helper function to identify project titles
const isProjectTitle = (line) => {
  // Project titles are usually short, start with capital letters, and don't contain common resume keywords
  const resumeKeywords = ['experience', 'education', 'skills', 'projects', 'certification', 'award', 'achievement', 'work', 'employment', 'summary', 'objective']
  
  return line.length > 3 && 
         line.length < 100 && 
         line[0] === line[0].toUpperCase() && 
         !line.includes('@') && 
         !line.includes('http') &&
         !resumeKeywords.some(keyword => line.toLowerCase().includes(keyword)) &&
         !isDateRange(line) &&
         !isYear(line)
}

// Helper function to extract technologies from text
const extractTechnologiesFromText = (text) => {
  const technologies = []
  const techKeywords = [
    'javascript', 'python', 'java', 'react', 'angular', 'vue', 'node.js', 'express', 'django', 'flask',
    'html', 'css', 'bootstrap', 'tailwind', 'mysql', 'postgresql', 'mongodb', 'redis', 'aws', 'azure',
    'docker', 'kubernetes', 'git', 'github', 'gitlab', 'linux', 'windows', 'macos'
  ]
  
  const words = text.toLowerCase().split(/[\s,;|•\n\r\t]+/)
  
  for (const word of words) {
    if (techKeywords.includes(word.toLowerCase())) {
      technologies.push(word.toLowerCase())
    }
  }
  
  return technologies
}

// Mock resume parser - in a real application, you would use AI/ML services
export const parseResume = async (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    
    reader.onload = async (event) => {
      try {
        const fileType = file.type
        let text = ''

        if (fileType === 'application/msword' || 
            fileType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
          // Parse Word documents
          const arrayBuffer = event.target.result
          const result = await mammoth.extractRawText({ arrayBuffer })
          text = result.value
        } else {
          throw new Error('Unsupported file format. Please use DOC or DOCX files.')
        }

        // Extract structured data from text
        const extractedData = extractStructuredData(text)
        resolve(extractedData)
      } catch (error) {
        reject(new Error('Failed to parse file: ' + error.message))
      }
    }

    reader.onerror = () => {
      reject(new Error('Failed to read file'))
    }

    reader.readAsArrayBuffer(file)
  })
}

// Extract structured data from resume text
const extractStructuredData = (text) => {
  const lines = text.split('\n').map(line => line.trim()).filter(line => line.length > 0)
  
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
  }

  // Extract personal information
  data.personalInfo = extractPersonalInfo(lines)
  
  // Extract work experience with improved logic
  data.experience = extractExperience(lines)
  
  // Extract education with improved logic
  data.education = extractEducation(lines)
  
  // Extract skills with improved logic
  data.skills = extractSkills(lines)
  
  // Extract projects with improved logic
  data.projects = extractProjects(lines)

  return data
}

// Extract personal information with improved logic
const extractPersonalInfo = (lines) => {
  const personalInfo = {
    name: "",
    email: "",
    phone: "",
    linkedin: "",
    summary: ""
  }
  
  // Enhanced patterns for personal information
  const emailPattern = /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/
  const phonePattern = /(\+?[\d\s\-\(\)]{10,})/
  const linkedinPattern = /(linkedin\.com\/in\/[a-zA-Z0-9\-]+)/
  const githubPattern = /(github\.com\/[a-zA-Z0-9\-]+)/
  const websitePattern = /(https?:\/\/[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/
  
  // Extract contact information
  for (const line of lines) {
    // Extract email
    const emailMatch = line.match(emailPattern)
    if (emailMatch && !personalInfo.email) {
      personalInfo.email = emailMatch[1]
    }
    
    // Extract phone
    const phoneMatch = line.match(phonePattern)
    if (phoneMatch && !personalInfo.phone) {
      personalInfo.phone = phoneMatch[1]
    }
    
    // Extract LinkedIn
    const linkedinMatch = line.match(linkedinPattern)
    if (linkedinMatch && !personalInfo.linkedin) {
      personalInfo.linkedin = linkedinMatch[1]
    }
    
    // Extract GitHub
    const githubMatch = line.match(githubPattern)
    if (githubMatch && !personalInfo.github) {
      personalInfo.github = githubMatch[1]
    }
  }
  
  // Extract name (usually the first non-empty line that looks like a name)
  if (lines.length > 0) {
    const firstLine = lines[0]
    if (isValidName(firstLine)) {
      personalInfo.name = firstLine
    } else {
      // Look for name in first few lines
      for (let i = 0; i < Math.min(3, lines.length); i++) {
        if (isValidName(lines[i])) {
          personalInfo.name = lines[i]
          break
        }
      }
    }
  }
  
  // Extract summary/objective
  personalInfo.summary = extractSummary(lines)
  
  return personalInfo
}

// Extract work experience with improved logic
const extractExperience = (lines) => {
  const experience = []
  const experienceKeywords = ['experience', 'work experience', 'employment', 'career', 'professional experience', 'work history']
  
  let inExperienceSection = false
  let currentExperience = null
  let experienceStartIndex = -1
  
  // Find experience section
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].toLowerCase()
    if (experienceKeywords.some(keyword => line.includes(keyword))) {
      inExperienceSection = true
      experienceStartIndex = i
      break
    }
  }
  
  if (!inExperienceSection) {
    // If no explicit experience section, look for job patterns throughout
    return extractExperienceFromPatterns(lines)
  }
  
  // Process experience section
  for (let i = experienceStartIndex + 1; i < lines.length; i++) {
    const line = lines[i].toLowerCase()
    
    // Check if we're leaving experience section
    if (line.includes('education') || line.includes('skills') || line.includes('projects') || 
        line.includes('certification') || line.includes('award') || line.includes('achievement')) {
      if (currentExperience) {
        experience.push(currentExperience)
        currentExperience = null
      }
      break
    }
    
    // Skip empty lines
    if (lines[i].trim().length === 0) continue
    
    // Check for job title patterns
    if (isJobTitle(lines[i])) {
      if (currentExperience) {
        experience.push(currentExperience)
      }
      currentExperience = {
        company: "",
        role: "",
        start_date: "",
        end_date: "",
        description: ""
      }
      currentExperience.role = lines[i].trim()
    }
    // Check for company name
    else if (currentExperience && isCompanyName(lines[i])) {
      currentExperience.company = lines[i].trim()
    }
    // Check for date range
    else if (currentExperience && isDateRange(lines[i])) {
      const dates = parseDateRange(lines[i])
      currentExperience.start_date = dates.start
      currentExperience.end_date = dates.end
    }
    // Add to description
    else if (currentExperience && lines[i].length > 5) {
      if (currentExperience.description) {
        currentExperience.description += " " + lines[i]
      } else {
        currentExperience.description = lines[i]
      }
    }
  }
  
  if (currentExperience) {
    experience.push(currentExperience)
  }
  
  return experience
}

// Helper function to extract experience from patterns when no explicit section
const extractExperienceFromPatterns = (lines) => {
  const experience = []
  let currentExperience = null
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    
    if (isJobTitle(line)) {
      if (currentExperience) {
        experience.push(currentExperience)
      }
      currentExperience = {
        company: "",
        role: "",
        start_date: "",
        end_date: "",
        description: ""
      }
      currentExperience.role = line.trim()
    }
    else if (currentExperience && isCompanyName(line)) {
      currentExperience.company = line.trim()
    }
    else if (currentExperience && isDateRange(line)) {
      const dates = parseDateRange(line)
      currentExperience.start_date = dates.start
      currentExperience.end_date = dates.end
    }
    else if (currentExperience && line.length > 5) {
      if (currentExperience.description) {
        currentExperience.description += " " + line
      } else {
        currentExperience.description = line
      }
    }
  }
  
  if (currentExperience) {
    experience.push(currentExperience)
  }
  
  return experience
}

// Extract education with improved logic
const extractEducation = (lines) => {
  const education = []
  const educationKeywords = ['education', 'academic', 'degree', 'university', 'college', 'school', 'institute', 'qualification']
  
  let inEducationSection = false
  let currentEducation = null
  let educationStartIndex = -1
  
  // Find education section
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].toLowerCase()
    if (educationKeywords.some(keyword => line.includes(keyword))) {
      inEducationSection = true
      educationStartIndex = i
      break
    }
  }
  
  if (!inEducationSection) {
    // If no explicit education section, look for education patterns throughout
    return extractEducationFromPatterns(lines)
  }
  
  // Process education section
  for (let i = educationStartIndex + 1; i < lines.length; i++) {
    const line = lines[i].toLowerCase()
    
    // Check if we're leaving education section
    if (line.includes('experience') || line.includes('skills') || line.includes('projects') || 
        line.includes('certification') || line.includes('award') || line.includes('achievement') ||
        line.includes('work') || line.includes('employment')) {
      if (currentEducation) {
        education.push(currentEducation)
        currentEducation = null
      }
      break
    }
    
    // Skip empty lines
    if (lines[i].trim().length === 0) continue
    
    // Check for degree patterns
    if (isDegree(lines[i])) {
      if (currentEducation) {
        education.push(currentEducation)
      }
      currentEducation = {
        degree: "",
        university: "",
        year: ""
      }
      currentEducation.degree = lines[i].trim()
    }
    // Check for institution names
    else if (currentEducation && isInstitution(lines[i])) {
      currentEducation.university = lines[i].trim()
    }
    // Check for year
    else if (currentEducation && isYear(lines[i])) {
      currentEducation.year = lines[i].trim()
    }
    // Add additional info to degree if it's a continuation
    else if (currentEducation && lines[i].length > 3 && !isYear(lines[i]) && !isInstitution(lines[i])) {
      if (!currentEducation.degree.includes(lines[i])) {
        currentEducation.degree += " " + lines[i]
      }
    }
  }
  
  if (currentEducation) {
    education.push(currentEducation)
  }
  
  return education
}

// Helper function to extract education from patterns when no explicit section
const extractEducationFromPatterns = (lines) => {
  const education = []
  let currentEducation = null
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    
    if (isDegree(line)) {
      if (currentEducation) {
        education.push(currentEducation)
      }
      currentEducation = {
        degree: "",
        university: "",
        year: ""
      }
      currentEducation.degree = line.trim()
    }
    else if (currentEducation && isInstitution(line)) {
      currentEducation.university = line.trim()
    }
    else if (currentEducation && isYear(line)) {
      currentEducation.year = line.trim()
    }
    else if (currentEducation && line.length > 3 && !isYear(line) && !isInstitution(line)) {
      if (!currentEducation.degree.includes(line)) {
        currentEducation.degree += " " + line
      }
    }
  }
  
  if (currentEducation) {
    education.push(currentEducation)
  }
  
  return education
}

// Extract skills with improved logic
const extractSkills = (lines) => {
  const skills = []
  const skillKeywords = ['skills', 'technologies', 'tools', 'languages', 'frameworks', 'expertise', 'technical skills', 'programming languages']
  
  let inSkillsSection = false
  let skillsStartIndex = -1
  
  // Find skills section
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].toLowerCase()
    if (skillKeywords.some(keyword => line.includes(keyword))) {
      inSkillsSection = true
      skillsStartIndex = i
      break
    }
  }
  
  if (!inSkillsSection) {
    // If no explicit skills section, look for skills patterns throughout
    return extractSkillsFromPatterns(lines)
  }
  
  // Process skills section
  for (let i = skillsStartIndex + 1; i < lines.length; i++) {
    const line = lines[i].toLowerCase()
    
    // Check if we're leaving skills section
    if (line.includes('experience') || line.includes('education') || line.includes('projects') || 
        line.includes('certification') || line.includes('award') || line.includes('achievement') ||
        line.includes('work') || line.includes('employment')) {
      break
    }
    
    // Skip empty lines
    if (lines[i].trim().length === 0) continue
    
    // Extract skills from the line
    const extractedSkills = extractSkillsFromLine(lines[i])
    for (const skill of extractedSkills) {
      if (!skills.includes(skill)) {
        skills.push(skill)
      }
    }
  }
  
  return skills
}

// Helper function to extract skills from patterns when no explicit section
const extractSkillsFromPatterns = (lines) => {
  const skills = []
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const extractedSkills = extractSkillsFromLine(line)
    for (const skill of extractedSkills) {
      if (!skills.includes(skill)) {
        skills.push(skill)
      }
    }
  }
  
  return skills
}

// Helper function to extract skills from a single line
const extractSkillsFromLine = (line) => {
  const skills = []
  
  // Comprehensive technical skills database
  const technicalSkills = [
    // Programming Languages
    'javascript', 'python', 'java', 'c++', 'c#', 'php', 'ruby', 'go', 'rust', 'swift', 'kotlin',
    'typescript', 'dart', 'scala', 'r', 'matlab', 'perl', 'haskell', 'clojure', 'erlang',
    
    // Web Technologies
    'react', 'angular', 'vue', 'node.js', 'express', 'django', 'flask', 'spring', 'laravel',
    'html', 'css', 'sass', 'scss', 'bootstrap', 'tailwind', 'jquery', 'ajax', 'json', 'xml',
    'next.js', 'nuxt.js', 'svelte', 'ember', 'backbone', 'jquery', 'lodash',
    
    // Databases
    'mysql', 'postgresql', 'mongodb', 'redis', 'sqlite', 'oracle', 'sql server', 'mariadb',
    'cassandra', 'elasticsearch', 'dynamodb', 'firebase', 'supabase',
    
    // Cloud & DevOps
    'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'jenkins', 'git', 'github', 'gitlab',
    'terraform', 'ansible', 'chef', 'puppet', 'vagrant', 'nginx', 'apache',
    
    // Operating Systems
    'linux', 'windows', 'macos', 'ubuntu', 'centos', 'debian', 'fedora', 'redhat',
    
    // Methodologies
    'agile', 'scrum', 'kanban', 'jira', 'confluence', 'slack', 'trello', 'asana',
    
    // Design Tools
    'photoshop', 'illustrator', 'figma', 'sketch', 'adobe', 'canva', 'invision', 'zeplin',
    
    // Mobile Development
    'react native', 'flutter', 'xamarin', 'ionic', 'cordova', 'phonegap',
    
    // Data Science & AI
    'tensorflow', 'pytorch', 'pandas', 'numpy', 'scikit-learn', 'keras', 'opencv',
    'jupyter', 'anaconda', 'spark', 'hadoop', 'hive', 'pig',
    
    // Testing
    'jest', 'mocha', 'chai', 'cypress', 'selenium', 'junit', 'testng', 'pytest',
    
    // Other Technologies
    'blockchain', 'ethereum', 'solidity', 'web3', 'graphql', 'rest', 'soap', 'microservices'
  ]
  
  // Split line by common separators
  const words = line.toLowerCase()
    .split(/[,;|•\n\r\t\s]+/)
    .map(word => word.trim())
    .filter(word => word.length > 1)
  
  for (const word of words) {
    // Check for exact matches
    if (technicalSkills.includes(word.toLowerCase())) {
      skills.push(word.toLowerCase())
    }
    // Check for partial matches (e.g., "React.js" matches "react")
    else {
      for (const techSkill of technicalSkills) {
        if (word.toLowerCase().includes(techSkill) || techSkill.includes(word.toLowerCase())) {
          skills.push(techSkill)
          break
        }
      }
    }
  }
  
  return skills
}

// Extract projects with improved logic
const extractProjects = (lines) => {
  const projects = []
  const projectKeywords = ['projects', 'portfolio', 'work', 'applications', 'websites', 'personal projects', 'side projects']
  
  let inProjectsSection = false
  let currentProject = null
  let projectsStartIndex = -1
  
  // Find projects section
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].toLowerCase()
    if (projectKeywords.some(keyword => line.includes(keyword))) {
      inProjectsSection = true
      projectsStartIndex = i
      break
    }
  }
  
  if (!inProjectsSection) {
    // If no explicit projects section, look for project patterns throughout
    return extractProjectsFromPatterns(lines)
  }
  
  // Process projects section
  for (let i = projectsStartIndex + 1; i < lines.length; i++) {
    const line = lines[i].toLowerCase()
    
    // Check if we're leaving projects section
    if (line.includes('experience') || line.includes('education') || line.includes('skills') || 
        line.includes('certification') || line.includes('award') || line.includes('achievement') ||
        line.includes('work') || line.includes('employment')) {
      if (currentProject) {
        projects.push(currentProject)
        currentProject = null
      }
      break
    }
    
    // Skip empty lines
    if (lines[i].trim().length === 0) continue
    
    // Check for project titles
    if (isProjectTitle(lines[i])) {
      if (currentProject) {
        projects.push(currentProject)
      }
      currentProject = {
        title: "",
        description: "",
        technologies: []
      }
      currentProject.title = lines[i].trim()
    }
    // Add to description
    else if (currentProject && lines[i].length > 5) {
      if (currentProject.description) {
        currentProject.description += " " + lines[i]
      } else {
        currentProject.description = lines[i]
      }
      
      // Extract technologies from description
      const technologies = extractTechnologiesFromText(lines[i])
      for (const tech of technologies) {
        if (!currentProject.technologies.includes(tech)) {
          currentProject.technologies.push(tech)
        }
      }
    }
  }
  
  if (currentProject) {
    projects.push(currentProject)
  }
  
  return projects
}

// Helper function to extract projects from patterns when no explicit section
const extractProjectsFromPatterns = (lines) => {
  const projects = []
  let currentProject = null
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    
    if (isProjectTitle(line)) {
      if (currentProject) {
        projects.push(currentProject)
      }
      currentProject = {
        title: "",
        description: "",
        technologies: []
      }
      currentProject.title = line.trim()
    }
    else if (currentProject && line.length > 5) {
      if (currentProject.description) {
        currentProject.description += " " + line
      } else {
        currentProject.description = line
      }
      
      // Extract technologies from description
      const technologies = extractTechnologiesFromText(line)
      for (const tech of technologies) {
        if (!currentProject.technologies.includes(tech)) {
          currentProject.technologies.push(tech)
        }
      }
    }
  }
  
  if (currentProject) {
    projects.push(currentProject)
  }
  
  return projects
}

// Extract certifications
const extractCertifications = (lines) => {
  const certifications = []
  const certKeywords = ['certifications', 'certificates', 'credentials', 'licenses', 'awards']
  
  let inCertSection = false
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].toLowerCase()
    
    // Check if we're entering certifications section
    if (certKeywords.some(keyword => line.includes(keyword))) {
      inCertSection = true
      continue
    }
    
    // Check if we're leaving certifications section
    if (inCertSection && (line.includes('experience') || line.includes('education') || line.includes('skills'))) {
      inCertSection = false
      continue
    }
    
    if (inCertSection) {
      // Look for certification patterns
      if (lines[i].match(/(certified|certification|certificate|license|credential|award|achievement)/i)) {
        certifications.push(lines[i])
      }
    }
  }
  
  return certifications
}

// Extract languages
const extractLanguages = (lines) => {
  const languages = []
  const languageKeywords = ['languages', 'language', 'bilingual', 'multilingual']
  
  let inLanguageSection = false
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].toLowerCase()
    
    // Check if we're entering languages section
    if (languageKeywords.some(keyword => line.includes(keyword))) {
      inLanguageSection = true
      continue
    }
    
    // Check if we're leaving languages section
    if (inLanguageSection && (line.includes('experience') || line.includes('education') || line.includes('skills'))) {
      inLanguageSection = false
      continue
    }
    
    if (inLanguageSection) {
      // Common languages
      const commonLanguages = [
        'english', 'spanish', 'french', 'german', 'italian', 'portuguese', 'russian',
        'chinese', 'japanese', 'korean', 'arabic', 'hindi', 'urdu', 'bengali',
        'tamil', 'telugu', 'marathi', 'gujarati', 'punjabi', 'kannada', 'malayalam'
      ]
      
      const words = lines[i].toLowerCase().split(/[,\s]+/)
      for (const word of words) {
        if (commonLanguages.includes(word) && !languages.includes(word)) {
          languages.push(word)
        }
      }
    }
  }
  
  return languages
}

// Extract summary/objective
const extractSummary = (lines) => {
  const summaryKeywords = ['summary', 'objective', 'profile', 'about', 'overview', 'introduction']
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].toLowerCase()
    
    if (summaryKeywords.some(keyword => line.includes(keyword))) {
      // Look for the next few lines as summary
      let summary = ''
      for (let j = i + 1; j < Math.min(i + 5, lines.length); j++) {
        if (lines[j].length > 20) {
          summary += (summary ? ' ' : '') + lines[j]
        }
      }
      return summary
    }
  }
  
  return ''
}
