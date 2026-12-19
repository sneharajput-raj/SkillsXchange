// SkillsXchange — 100% Supabase Backend Service Plugin
// Handles all /api/v1/* endpoints and persists application state directly to
// Supabase PostgreSQL (via PostgREST) when Supabase credentials are configured.

import crypto from 'node:crypto';

const DEPARTMENTS = [
  { id: 1, code: 'CSE', name: 'Computer Science & Engineering' },
  { id: 2, code: 'ECE', name: 'Electronics & Communication Engineering' },
  { id: 3, code: 'MECH', name: 'Mechanical Engineering' },
  { id: 4, code: 'MBA', name: 'Business & Management' },
  { id: 5, code: 'DES', name: 'Design & Creative Arts' },
];

const CATEGORIES = [
  { id: 1, name: 'Tech & Programming', description: 'Software engineering, web dev, AI, databases', iconName: 'code', active: true },
  { id: 2, name: 'Design & Creative', description: 'UI/UX, 3D modelling, graphic design, video editing', iconName: 'palette', active: true },
  { id: 3, name: 'Languages', description: 'Foreign language speaking and writing skills', iconName: 'globe', active: true },
  { id: 4, name: 'Music & Arts', description: 'Instruments, vocal training, painting', iconName: 'music', active: true },
  { id: 5, name: 'Academics & Science', description: 'Math, statistics, physics, research writing', iconName: 'book-open', active: true },
];

const SKILLS = [
  { id: 1, categoryId: 1, category: CATEGORIES[0], name: 'Java & Spring Boot', description: 'Backend enterprise web services and architecture', approved: true },
  { id: 2, categoryId: 1, category: CATEGORIES[0], name: 'Web Development', description: 'Modern component-based web development', approved: true },
  { id: 3, categoryId: 1, category: CATEGORIES[0], name: 'Python', description: 'Data analysis, scripting, and automation', approved: true },
  { id: 4, categoryId: 1, category: CATEGORIES[0], name: 'Data Analysis', description: 'Data exploration, dashboards, and analytics', approved: true },
  { id: 5, categoryId: 1, category: CATEGORIES[0], name: 'Machine Learning', description: 'Model training, scikit-learn, neural networks', approved: true },
  { id: 6, categoryId: 2, category: CATEGORIES[1], name: 'UI/UX Design', description: 'Wireframing, interactive prototyping, user research', approved: true },
  { id: 7, categoryId: 2, category: CATEGORIES[1], name: 'Graphic Design', description: 'Branding, visual hierarchy, posters', approved: true },
  { id: 8, categoryId: 2, category: CATEGORIES[1], name: 'Video Editing', description: 'Storytelling, cuts, color grading, motion graphics', approved: true },
  { id: 9, categoryId: 3, category: CATEGORIES[2], name: 'Spanish', description: 'Everyday vocabulary, pronunciation, grammar', approved: true },
  { id: 10, categoryId: 3, category: CATEGORIES[2], name: 'Spoken English', description: 'Fluent conversation, pronunciation, and confidence', approved: true },
  { id: 11, categoryId: 3, category: CATEGORIES[2], name: 'Communication', description: 'Public speaking, presentation, and interpersonal skills', approved: true },
  { id: 12, categoryId: 4, category: CATEGORIES[3], name: 'Guitar', description: 'Fingerpicking, open chords, song rhythm', approved: true },
  { id: 13, categoryId: 4, category: CATEGORIES[3], name: 'Photography', description: 'Composition, lighting, portrait & street photography', approved: true },
  { id: 14, categoryId: 5, category: CATEGORIES[4], name: 'Excel', description: 'Formulas, pivot tables, financial & data modeling', approved: true },
  { id: 15, categoryId: 3, category: CATEGORIES[2], name: 'English Speaking', description: 'Spoken fluency and professional communication', approved: true },
];

// ---- Cryptographic Auth Helpers (scrypt password hashing + HMAC-SHA256 tokens) ----

let activeTokenSecret =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

function configureTokenSecret({ sessionSecret, supabaseUrl, supabaseKey }) {
  if (sessionSecret && sessionSecret.length >= 16) {
    activeTokenSecret = sessionSecret;
    return;
  }
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    activeTokenSecret = process.env.SESSION_SECRET;
    return;
  }
  if (supabaseUrl && supabaseKey) {
    // Deterministic per-deployment secret so tokens remain valid across Vercel serverless instances
    activeTokenSecret = crypto
      .createHash('sha256')
      .update(`${supabaseUrl}:${supabaseKey}:skillsxchange-token-v1`)
      .digest('hex');
  }
}

function hashPassword(plainPassword) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(plainPassword), salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

function verifyPassword(plainPassword, storedHash) {
  if (typeof plainPassword !== 'string' || typeof storedHash !== 'string') return false;
  if (!storedHash.startsWith('scrypt:')) return false;
  const parts = storedHash.split(':');
  if (parts.length !== 3) return false;
  const [, salt, storedHex] = parts;
  const derivedBuf = crypto.scryptSync(plainPassword, salt, 64);
  const storedBuf = Buffer.from(storedHex, 'hex');
  if (derivedBuf.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derivedBuf, storedBuf);
}

function createSignedToken(user, type = 'access', ttlSeconds = 3600) {
  const payload = {
    sub: user.id,
    role: user.role,
    typ: type,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', activeTokenSecret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySignedToken(token, expectedType = 'access') {
  if (typeof token !== 'string' || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', activeTokenSecret).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!payload || payload.typ !== expectedType) return null;
    if (typeof payload.exp !== 'number' || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

function sanitizeSafeUrl(value) {
  if (value === null || value === undefined || value === '') return null;
  const trimmed = String(value).trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // Reject malformed or dangerous schemes (e.g. javascript:, data:)
  }
  return null;
}

function sanitizeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    verified: user.verified,
    active: user.active,
  };
}

function isValidSupabaseOrigin(rawUrl) {
  if (!rawUrl || rawUrl.includes('your-project-ref')) return false;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'https:') {
      return parsed.hostname.endsWith('.supabase.co') || parsed.hostname.endsWith('.supabase.in') || parsed.hostname.includes('.');
    }
    // Allow local Supabase CLI instance on 127.0.0.1 / localhost
    if (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

// ---- Initial Seed State (all seeded passwords hashed via scrypt at initialization) ----

const DEMO_SEED_HASH = hashPassword('Password@123');

const state = {
  users: [
    { id: 1, email: 'admin@example.com', passwordHash: DEMO_SEED_HASH, fullName: 'SkillsXchange Administrator', role: 'ROLE_ADMIN', verified: true, active: true },
    { id: 2, email: 'rohan@example.com', passwordHash: DEMO_SEED_HASH, fullName: 'Sneha Rajput', role: 'ROLE_STUDENT', verified: true, active: true },
    { id: 3, email: 'priya@example.com', passwordHash: DEMO_SEED_HASH, fullName: 'Priya Sharma', role: 'ROLE_STUDENT', verified: true, active: true },
    { id: 4, email: 'rohit@example.com', passwordHash: DEMO_SEED_HASH, fullName: 'Rohit Verma', role: 'ROLE_STUDENT', verified: true, active: true },
    { id: 5, email: 'anjali@example.com', passwordHash: DEMO_SEED_HASH, fullName: 'Anjali Singh', role: 'ROLE_STUDENT', verified: true, active: true },
    { id: 6, email: 'aman@example.com', passwordHash: DEMO_SEED_HASH, fullName: 'Aman Khan', role: 'ROLE_STUDENT', verified: true, active: true },
    { id: 7, email: 'ananya@example.com', passwordHash: DEMO_SEED_HASH, fullName: 'Priya Nair', role: 'ROLE_STUDENT', verified: true, active: true },
    { id: 8, email: 'vikram@example.com', passwordHash: DEMO_SEED_HASH, fullName: 'Arjun Mehta', role: 'ROLE_STUDENT', verified: true, active: true },
    { id: 9, email: 'neha@example.com', passwordHash: DEMO_SEED_HASH, fullName: 'Neha Gupta', role: 'ROLE_STUDENT', verified: true, active: true },
    { id: 10, email: 'sneha@example.com', passwordHash: DEMO_SEED_HASH, fullName: 'Sneha Rajput', role: 'ROLE_STUDENT', verified: true, active: true },
  ],
  profiles: [
    {
      id: 1,
      userId: 2,
      department: DEPARTMENTS[0],
      graduationYear: 2026,
      headline: 'Learner • Teacher • Explorer',
      occupation: 'Full-Stack Learner & Mentor',
      organization: 'SkillsXchange Community',
      city: 'Indore',
      country: 'India',
      languagesSpoken: 'English, Hindi',
      bio: "Learning never stops. Let's grow together!",
      avatarUrl: null,
      portfolioUrl: 'https://github.com/sneharajput',
      preferredLearningMode: 'HYBRID',
      averageRating: 4.9,
      totalReviewsCount: 14,
      totalSessionsCompleted: 12,
    },
    {
      id: 2,
      userId: 3,
      department: DEPARTMENTS[0],
      graduationYear: 2026,
      headline: 'Python & Web Development Mentor',
      occupation: 'Web Developer',
      organization: 'TechCraft Studio',
      city: 'Indore',
      country: 'India',
      languagesSpoken: 'English, Hindi',
      bio: 'Passionate about Python and modern Web Development. Looking to learn UI/UX Design and Graphic Design.',
      avatarUrl: null,
      portfolioUrl: 'https://github.com/priyasharma',
      preferredLearningMode: 'ONLINE',
      averageRating: 4.5,
      totalReviewsCount: 12,
      totalSessionsCompleted: 15,
    },
    {
      id: 3,
      userId: 4,
      department: DEPARTMENTS[4],
      graduationYear: 2026,
      headline: 'Graphic Designer & Video Editor',
      occupation: 'Visual Designer',
      organization: 'Creative Pulse',
      city: 'Bhopal',
      country: 'India',
      languagesSpoken: 'English, Hindi',
      bio: 'Visual storyteller specializing in Graphic Design and Video Editing. Excited to learn Python and Data Analysis.',
      avatarUrl: null,
      portfolioUrl: 'https://behance.net/rohitverma',
      preferredLearningMode: 'HYBRID',
      averageRating: 4.2,
      totalReviewsCount: 8,
      totalSessionsCompleted: 9,
    },
    {
      id: 4,
      userId: 5,
      department: DEPARTMENTS[3],
      graduationYear: 2026,
      headline: 'English Speaking & Communication Coach',
      occupation: 'Communication Mentor',
      organization: 'FluentVoice',
      city: 'Ujjain',
      country: 'India',
      languagesSpoken: 'English, Hindi',
      bio: 'Helping peers speak English with clarity and confidence. Eager to learn Guitar and Photography.',
      avatarUrl: null,
      portfolioUrl: null,
      preferredLearningMode: 'ONLINE',
      averageRating: 4.8,
      totalReviewsCount: 15,
      totalSessionsCompleted: 18,
    },
    {
      id: 5,
      userId: 6,
      department: DEPARTMENTS[0],
      graduationYear: 2026,
      headline: 'Excel & Data Analysis Specialist',
      occupation: 'Data Analyst',
      organization: 'Insight Metrics',
      city: 'Dewas',
      country: 'India',
      languagesSpoken: 'English, Hindi',
      bio: 'Turning raw spreadsheets into actionable insights with Excel and Data Analysis. Want to master Machine Learning and Python.',
      avatarUrl: null,
      portfolioUrl: null,
      preferredLearningMode: 'ONLINE',
      averageRating: 4.3,
      totalReviewsCount: 9,
      totalSessionsCompleted: 11,
    },
    {
      id: 6,
      userId: 7,
      department: DEPARTMENTS[3],
      graduationYear: 2026,
      headline: 'Acoustic Guitar & Music Mentor',
      occupation: 'Music Instructor',
      organization: 'Harmony Studio',
      city: 'Pune',
      country: 'India',
      languagesSpoken: 'English, Malayalam, Hindi',
      bio: 'Teaching acoustic guitar chords and rhythm. Learning Spoken English and presentation skills.',
      avatarUrl: null,
      portfolioUrl: null,
      preferredLearningMode: 'ONLINE',
      averageRating: 4.9,
      totalReviewsCount: 11,
      totalSessionsCompleted: 14,
    },
    {
      id: 7,
      userId: 8,
      department: DEPARTMENTS[2],
      graduationYear: 2026,
      headline: 'Spanish Language Enthusiast & Analyst',
      occupation: 'Business Analyst',
      organization: 'GlobalBridge',
      city: 'Jaipur',
      country: 'India',
      languagesSpoken: 'English, Spanish, Hindi',
      bio: 'Happy to teach conversational Spanish in exchange for advanced Excel modeling.',
      avatarUrl: null,
      portfolioUrl: null,
      preferredLearningMode: 'ONLINE',
      averageRating: 4.7,
      totalReviewsCount: 7,
      totalSessionsCompleted: 8,
    },
    {
      id: 8,
      userId: 9,
      department: DEPARTMENTS[4],
      graduationYear: 2026,
      headline: 'UI/UX Product Designer',
      occupation: 'UI/UX Designer',
      organization: 'PixelCraft',
      city: 'Delhi',
      country: 'India',
      languagesSpoken: 'English, Hindi',
      bio: 'Designing intuitive digital interfaces. Learning portrait and street photography.',
      avatarUrl: null,
      portfolioUrl: null,
      preferredLearningMode: 'HYBRID',
      averageRating: 5.0,
      totalReviewsCount: 10,
      totalSessionsCompleted: 13,
    },
    {
      id: 9,
      userId: 10,
      department: DEPARTMENTS[0],
      graduationYear: 2026,
      headline: 'Learner • Teacher • Explorer',
      occupation: 'Full-Stack Learner & Mentor',
      organization: 'SkillsXchange Community',
      city: 'Indore',
      country: 'India',
      languagesSpoken: 'English, Hindi',
      bio: "Learning never stops. Let's grow together!",
      avatarUrl: null,
      portfolioUrl: 'https://github.com/sneharajput',
      preferredLearningMode: 'HYBRID',
      averageRating: 4.9,
      totalReviewsCount: 14,
      totalSessionsCompleted: 12,
    },
  ],
  teachSkills: [
    { id: 1, userId: 2, skillId: 3, proficiencyLevel: 'ADVANCED', experienceMonths: 24, proofDescription: 'Built automation scripts and data workflows in Python' },
    { id: 2, userId: 2, skillId: 7, proficiencyLevel: 'ADVANCED', experienceMonths: 18, proofDescription: 'Brand identity, social media, and poster design' },
    { id: 3, userId: 2, skillId: 10, proficiencyLevel: 'EXPERT', experienceMonths: 36, proofDescription: 'Debate club lead and spoken English mentor' },
    { id: 21, userId: 10, skillId: 3, proficiencyLevel: 'ADVANCED', experienceMonths: 24, proofDescription: 'Built automation scripts and data workflows in Python' },
    { id: 22, userId: 10, skillId: 7, proficiencyLevel: 'ADVANCED', experienceMonths: 18, proofDescription: 'Brand identity, social media, and poster design' },
    { id: 23, userId: 10, skillId: 10, proficiencyLevel: 'EXPERT', experienceMonths: 36, proofDescription: 'Debate club lead and spoken English mentor' },
    { id: 4, userId: 3, skillId: 3, proficiencyLevel: 'EXPERT', experienceMonths: 30, proofDescription: 'Python backend & scripting instructor' },
    { id: 5, userId: 3, skillId: 2, proficiencyLevel: 'ADVANCED', experienceMonths: 24, proofDescription: 'Full-stack React and responsive Web Development' },
    { id: 6, userId: 4, skillId: 7, proficiencyLevel: 'EXPERT', experienceMonths: 36, proofDescription: 'Brand identity & visual design portfolio' },
    { id: 7, userId: 4, skillId: 8, proficiencyLevel: 'ADVANCED', experienceMonths: 24, proofDescription: 'Premiere Pro & After Effects video production' },
    { id: 8, userId: 5, skillId: 15, proficiencyLevel: 'EXPERT', experienceMonths: 36, proofDescription: 'Certified spoken English & communication trainer' },
    { id: 9, userId: 5, skillId: 11, proficiencyLevel: 'ADVANCED', experienceMonths: 24, proofDescription: 'Public speaking and interview preparation' },
    { id: 10, userId: 6, skillId: 14, proficiencyLevel: 'EXPERT', experienceMonths: 30, proofDescription: 'Advanced Excel macros, pivot tables, and dashboards' },
    { id: 11, userId: 6, skillId: 4, proficiencyLevel: 'ADVANCED', experienceMonths: 24, proofDescription: 'Business intelligence and data visualization' },
    { id: 12, userId: 7, skillId: 12, proficiencyLevel: 'EXPERT', experienceMonths: 48, proofDescription: 'Acoustic guitar performance and music theory' },
    { id: 13, userId: 8, skillId: 9, proficiencyLevel: 'ADVANCED', experienceMonths: 24, proofDescription: 'DELE B2 certified Spanish speaker' },
    { id: 14, userId: 9, skillId: 6, proficiencyLevel: 'EXPERT', experienceMonths: 36, proofDescription: 'Lead UI/UX product designer' },
  ],
  learnSkills: [
    { id: 1, userId: 2, skillId: 6, targetProficiencyLevel: 'ADVANCED', priority: 'HIGH', learningGoalNotes: 'Master modern interface design and prototyping' },
    { id: 2, userId: 2, skillId: 4, targetProficiencyLevel: 'INTERMEDIATE', priority: 'HIGH', learningGoalNotes: 'Learn exploratory data analysis and dashboards' },
    { id: 3, userId: 2, skillId: 5, targetProficiencyLevel: 'INTERMEDIATE', priority: 'MEDIUM', learningGoalNotes: 'Understand supervised learning models' },
    { id: 4, userId: 2, skillId: 12, targetProficiencyLevel: 'BEGINNER', priority: 'MEDIUM', learningGoalNotes: 'Learn acoustic guitar chords and songs' },
    { id: 21, userId: 10, skillId: 6, targetProficiencyLevel: 'ADVANCED', priority: 'HIGH', learningGoalNotes: 'Master modern interface design and prototyping' },
    { id: 22, userId: 10, skillId: 4, targetProficiencyLevel: 'INTERMEDIATE', priority: 'HIGH', learningGoalNotes: 'Learn exploratory data analysis and dashboards' },
    { id: 23, userId: 10, skillId: 5, targetProficiencyLevel: 'INTERMEDIATE', priority: 'MEDIUM', learningGoalNotes: 'Understand supervised learning models' },
    { id: 24, userId: 10, skillId: 12, targetProficiencyLevel: 'BEGINNER', priority: 'MEDIUM', learningGoalNotes: 'Learn acoustic guitar chords and songs' },
    { id: 5, userId: 3, skillId: 6, targetProficiencyLevel: 'INTERMEDIATE', priority: 'HIGH', learningGoalNotes: 'Design better web interfaces' },
    { id: 6, userId: 3, skillId: 7, targetProficiencyLevel: 'BEGINNER', priority: 'MEDIUM', learningGoalNotes: 'Create custom illustrations and banners' },
    { id: 7, userId: 4, skillId: 3, targetProficiencyLevel: 'INTERMEDIATE', priority: 'HIGH', learningGoalNotes: 'Automate creative workflows with Python' },
    { id: 8, userId: 4, skillId: 4, targetProficiencyLevel: 'BEGINNER', priority: 'MEDIUM', learningGoalNotes: 'Analyze campaign metrics' },
    { id: 9, userId: 5, skillId: 12, targetProficiencyLevel: 'BEGINNER', priority: 'HIGH', learningGoalNotes: 'Learn acoustic guitar basics' },
    { id: 10, userId: 5, skillId: 13, targetProficiencyLevel: 'INTERMEDIATE', priority: 'MEDIUM', learningGoalNotes: 'Portrait and travel photography' },
    { id: 11, userId: 6, skillId: 5, targetProficiencyLevel: 'ADVANCED', priority: 'HIGH', learningGoalNotes: 'Predictive modeling and ML pipelines' },
    { id: 12, userId: 6, skillId: 3, targetProficiencyLevel: 'INTERMEDIATE', priority: 'HIGH', learningGoalNotes: 'Python scripting for data science' },
    { id: 13, userId: 7, skillId: 10, targetProficiencyLevel: 'ADVANCED', priority: 'HIGH', learningGoalNotes: 'Confident stage speaking' },
    { id: 14, userId: 8, skillId: 14, targetProficiencyLevel: 'ADVANCED', priority: 'HIGH', learningGoalNotes: 'Financial modeling in Excel' },
    { id: 15, userId: 9, skillId: 13, targetProficiencyLevel: 'INTERMEDIATE', priority: 'MEDIUM', learningGoalNotes: 'Studio lighting and composition' },
  ],
  availabilities: [
    { id: 1, userId: 2, dayOfWeek: 'MONDAY', startTime: '17:00:00', endTime: '19:00:00' },
    { id: 2, userId: 2, dayOfWeek: 'WEDNESDAY', startTime: '17:00:00', endTime: '19:00:00' },
    { id: 3, userId: 3, dayOfWeek: 'MONDAY', startTime: '17:30:00', endTime: '19:30:00' },
    { id: 4, userId: 4, dayOfWeek: 'TUESDAY', startTime: '16:00:00', endTime: '18:00:00' },
    { id: 5, userId: 5, dayOfWeek: 'THURSDAY', startTime: '18:00:00', endTime: '20:00:00' },
    { id: 6, userId: 6, dayOfWeek: 'FRIDAY', startTime: '17:00:00', endTime: '19:00:00' },
  ],
  wallets: [
    { id: 1, userId: 2, balance: 120, escrowBalance: 0, lifetimeEarned: 140, lifetimeSpent: 20 },
    { id: 2, userId: 3, balance: 85, escrowBalance: 0, lifetimeEarned: 95, lifetimeSpent: 10 },
    { id: 3, userId: 4, balance: 60, escrowBalance: 0, lifetimeEarned: 70, lifetimeSpent: 10 },
    { id: 4, userId: 5, balance: 90, escrowBalance: 0, lifetimeEarned: 100, lifetimeSpent: 10 },
    { id: 5, userId: 6, balance: 75, escrowBalance: 0, lifetimeEarned: 80, lifetimeSpent: 5 },
    { id: 6, userId: 7, balance: 95, escrowBalance: 0, lifetimeEarned: 105, lifetimeSpent: 10 },
    { id: 7, userId: 8, balance: 50, escrowBalance: 0, lifetimeEarned: 60, lifetimeSpent: 10 },
    { id: 8, userId: 9, balance: 110, escrowBalance: 0, lifetimeEarned: 120, lifetimeSpent: 10 },
    { id: 9, userId: 10, balance: 120, escrowBalance: 0, lifetimeEarned: 140, lifetimeSpent: 20 },
  ],
  transactions: [
    { id: 1, userId: 2, referenceSessionId: null, transactionType: 'SIGNUP_BONUS', amount: 100, balanceAfter: 100, description: 'Welcome bonus for joining SkillsXchange', createdAt: '2026-10-01T10:00:00Z' },
    { id: 2, userId: 2, referenceSessionId: 104, transactionType: 'SESSION_EARNING', amount: 20, balanceAfter: 120, description: 'Completed Photography <-> UI/UX Design session with Neha Gupta', createdAt: '2026-10-24T18:00:00Z' },
  ],
  swaps: [
    {
      id: 1,
      senderId: 4,
      receiverId: 2,
      offeredSkillId: 7,
      requestedSkillId: 3,
      status: 'ACCEPTED',
      proposedMode: 'ONLINE',
      message: 'Hi Sneha! Would love to learn Python from you and teach Graphic Design in return.',
      rejectionReason: null,
      expiresAt: '2026-11-10T18:00:00Z',
      createdAt: '2026-10-24T10:00:00Z',
    },
    {
      id: 2,
      senderId: 2,
      receiverId: 7,
      offeredSkillId: 10,
      requestedSkillId: 12,
      status: 'ACCEPTED',
      proposedMode: 'ONLINE',
      message: 'Hi Priya! Happy to teach Spoken English in exchange for Acoustic Guitar lessons.',
      rejectionReason: null,
      expiresAt: '2026-11-12T18:00:00Z',
      createdAt: '2026-10-24T12:00:00Z',
    },
    {
      id: 3,
      senderId: 8,
      receiverId: 2,
      offeredSkillId: 9,
      requestedSkillId: 14,
      status: 'PENDING',
      proposedMode: 'ONLINE',
      message: 'Hey! Let us exchange Excel formulas for conversational Spanish.',
      rejectionReason: null,
      expiresAt: '2026-11-15T18:00:00Z',
      createdAt: '2026-10-25T09:00:00Z',
    },
    {
      id: 4,
      senderId: 2,
      receiverId: 9,
      offeredSkillId: 13,
      requestedSkillId: 6,
      status: 'COMPLETED',
      proposedMode: 'ONLINE',
      message: 'Excited to learn UI/UX Design fundamentals in exchange for Photography!',
      rejectionReason: null,
      expiresAt: '2026-11-01T18:00:00Z',
      createdAt: '2026-10-20T14:30:00Z',
    },
  ],
  sessions: [
    {
      id: 101,
      swapRequestId: 1,
      teacherId: 2,
      learnerId: 4,
      skillId: 3,
      scheduledDate: '2025-04-25',
      startTime: '16:00:00',
      endTime: '17:00:00',
      durationMinutes: 60,
      mode: 'ONLINE',
      venueOrLink: 'https://meet.google.com/py-gd-swap',
      status: 'SCHEDULED',
      plainVerificationCode: '482910',
      reviewSubmittedByLearner: false,
      reviewSubmittedByTeacher: false,
      createdAt: '2026-10-24T11:00:00Z',
    },
    {
      id: 104,
      swapRequestId: 4,
      teacherId: 9,
      learnerId: 2,
      skillId: 6,
      scheduledDate: '2025-05-02',
      startTime: '19:00:00',
      endTime: '20:00:00',
      durationMinutes: 60,
      mode: 'ONLINE',
      venueOrLink: 'https://meet.google.com/uiux-photo',
      status: 'COMPLETED',
      plainVerificationCode: '918273',
      reviewSubmittedByLearner: true,
      reviewSubmittedByTeacher: true,
      createdAt: '2026-10-21T11:00:00Z',
    },
  ],
  reviews: [
    {
      id: 1,
      sessionId: 104,
      reviewerId: 9,
      reviewerName: 'Neha Gupta',
      reviewerAvatarUrl: null,
      revieweeId: 2,
      revieweeName: 'Sneha Rajput',
      rating: 5,
      feedback: '5 stars • Great session! Sneha explained camera framing and lighting with super clear examples.',
      endorsementTags: 'Clear Communicator,Patient,Expert Knowledge',
      createdAt: '2026-10-24T16:00:00Z',
    },
  ],
  conversations: [
    {
      id: 1,
      userOneId: 2,
      userTwoId: 4,
      swapRequestId: 1,
      updatedAt: '2026-10-24T15:00:00Z',
    },
  ],
  messages: [
    {
      id: 1,
      conversationId: 1,
      senderId: 4,
      senderName: 'Rohit Verma',
      content: 'Hi Sneha! Looking forward to our Python and Graphic Design exchange session!',
      read: false,
      createdAt: '2026-10-24T15:00:00Z',
    },
  ],
  notifications: [
    {
      id: 1,
      userId: 2,
      eventType: 'SWAP_RECEIVED',
      title: 'Rohit Verma sent you a swap request',
      message: 'Python ↔ Graphic Design',
      actionUrl: '/swaps',
      read: false,
      createdAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
    },
    {
      id: 2,
      userId: 2,
      eventType: 'SESSION_SCHEDULED',
      title: 'Your session with Priya Nair is confirmed',
      message: 'Apr 27, 2025 • 6:00 PM',
      actionUrl: '/sessions',
      read: false,
      createdAt: new Date(Date.now() - 4 * 3600 * 1000).toISOString(),
    },
    {
      id: 3,
      userId: 2,
      eventType: 'CREDIT_EARNED',
      title: 'You earned 20 Skill Credits',
      message: 'For completing a session',
      actionUrl: '/wallet',
      read: false,
      createdAt: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
    },
    {
      id: 4,
      userId: 2,
      eventType: 'REVIEW_RECEIVED',
      title: 'Neha Gupta left you a review',
      message: '5 stars • Great session!',
      actionUrl: '/profile',
      read: true,
      createdAt: new Date(Date.now() - 26 * 3600 * 1000).toISOString(),
    },
  ],
  reports: [],
  auditLogs: [],
};

function envelope(message, data = null, success = true) {
  return JSON.stringify({
    success,
    message,
    data,
    timestamp: new Date().toISOString(),
  });
}

function pageOf(items, page = 0, size = 20) {
  const p = Math.max(0, Number(page) || 0);
  const s = Math.min(100, Math.max(1, Number(size) || 20));
  const start = p * s;
  const content = items.slice(start, start + s);
  return {
    content,
    totalElements: items.length,
    totalPages: Math.max(1, Math.ceil(items.length / s)),
    number: p,
    size: s,
  };
}

function getAuthenticatedUser(req) {
  const auth = req.headers['authorization'] || '';
  if (!auth.startsWith('Bearer ')) return null;
  const token = auth.slice(7).trim();
  const payload = verifySignedToken(token, 'access');
  if (!payload || typeof payload.sub !== 'number') return null;
  return state.users.find((u) => u.id === payload.sub) || null;
}

function requireAuth(req, res) {
  const user = getAuthenticatedUser(req);
  if (!user) {
    res.statusCode = 401;
    res.end(envelope('Authentication required. Please sign in again.', null, false));
    return null;
  }
  if (!user.active) {
    res.statusCode = 403;
    res.end(envelope('Your account has been suspended.', null, false));
    return null;
  }
  return user;
}

function requireAdmin(req, res) {
  const user = requireAuth(req, res);
  if (!user) return null;
  if (user.role !== 'ROLE_ADMIN') {
    res.statusCode = 403;
    res.end(envelope('Administrator privileges required.', null, false));
    return null;
  }
  return user;
}

function buildFullProfile(userId) {
  const user = state.users.find((u) => u.id === Number(userId));
  const p = state.profiles.find((pr) => pr.userId === Number(userId));
  if (!user || !p) return null;

  const teach = state.teachSkills
    .filter((t) => t.userId === user.id)
    .map((t) => {
      const sk = SKILLS.find((s) => s.id === t.skillId);
      return {
        id: t.id,
        skillId: t.skillId,
        skillName: sk?.name || 'Skill',
        categoryName: sk?.category?.name || 'General',
        proficiencyLevel: t.proficiencyLevel,
        experienceMonths: t.experienceMonths,
        proofDescription: t.proofDescription,
      };
    });

  const learn = state.learnSkills
    .filter((l) => l.userId === user.id)
    .map((l) => {
      const sk = SKILLS.find((s) => s.id === l.skillId);
      return {
        id: l.id,
        skillId: l.skillId,
        skillName: sk?.name || 'Skill',
        categoryName: sk?.category?.name || 'General',
        targetProficiencyLevel: l.targetProficiencyLevel,
        priority: l.priority,
        learningGoalNotes: l.learningGoalNotes,
      };
    });

  const availability = state.availabilities.filter((a) => a.userId === user.id);

  return {
    id: p.id,
    userId: user.id,
    fullName: user.fullName,
    email: user.email,
    active: user.active,
    department: p.department || null,
    graduationYear: p.graduationYear || null,
    headline: p.headline || null,
    occupation: p.occupation || null,
    organization: p.organization || null,
    city: p.city || null,
    country: p.country || null,
    languagesSpoken: p.languagesSpoken || null,
    bio: p.bio || '',
    avatarUrl: p.avatarUrl || null,
    portfolioUrl: p.portfolioUrl || null,
    preferredLearningMode: p.preferredLearningMode || 'HYBRID',
    averageRating: p.averageRating ?? 5.0,
    totalReviewsCount: p.totalReviewsCount ?? 0,
    totalSessionsCompleted: p.totalSessionsCompleted ?? 0,
    teachSkills: teach,
    learnSkills: learn,
    availability,
    availabilities: availability,
  };
}

function buildSummaryProfile(userId) {
  const full = buildFullProfile(userId);
  if (!full) return null;
  return {
    id: full.id,
    userId: full.userId,
    fullName: full.fullName,
    email: full.email,
    active: full.active,
    departmentName: full.occupation || full.department?.name || 'Community Member',
    graduationYear: full.graduationYear,
    headline: full.headline,
    occupation: full.occupation,
    organization: full.organization,
    city: full.city,
    country: full.country,
    languagesSpoken: full.languagesSpoken,
    avatarUrl: full.avatarUrl,
    averageRating: full.averageRating,
    totalReviewsCount: full.totalReviewsCount,
    totalSessionsCompleted: full.totalSessionsCompleted,
    teachSkills: full.teachSkills.map((t) => t.skillName),
    learnSkills: full.learnSkills.map((l) => l.skillName),
  };
}

function computeMatchesFor(userId) {
  const myProfile = buildFullProfile(userId);
  if (!myProfile) return [];

  const myLearnIds = new Set(myProfile.learnSkills.map((l) => l.skillId));
  const myTeachIds = new Set(myProfile.teachSkills.map((t) => t.skillId));

  const results = [];
  for (const p of state.profiles) {
    if (p.userId === Number(userId)) continue;
    const u = state.users.find((usr) => usr.id === p.userId);
    if (!u || !u.active || !u.verified) continue;

    const cand = buildFullProfile(p.userId);
    const candTeachIds = new Set(cand.teachSkills.map((t) => t.skillId));
    const candLearnIds = new Set(cand.learnSkills.map((l) => l.skillId));

    const forward = [...candTeachIds].some((id) => myLearnIds.has(id));
    const reverse = [...myTeachIds].some((id) => candLearnIds.has(id));
    if (!forward && !reverse) continue;

    const mutualScore = forward && reverse ? 40 : forward ? 20 : 15;
    const mutualDetail =
      forward && reverse
        ? 'Direct Mutual Swap: You teach what they want, and they teach what you want.'
        : forward
        ? 'Credit Swap: They teach a skill you want to learn.'
        : 'Credit Swap: You can teach a skill they desire.';

    const profScore = 19;
    const availScore = cand.availability.length > 0 ? 16 : 8;
    const repScore = Math.min(10, Math.round((cand.averageRating || 4.8) * 2));
    const prefScore = 8;
    const matchScore = Math.min(100, mutualScore + profScore + availScore + repScore + prefScore);

    results.push({
      studentId: cand.id,
      userId: cand.userId,
      fullName: cand.fullName,
      avatarUrl: cand.avatarUrl,
      departmentName: cand.occupation || cand.department?.name || 'Member',
      headline: cand.headline,
      occupation: cand.occupation,
      city: cand.city,
      country: cand.country,
      matchScore,
      directMutualSwap: forward && reverse,
      teachSkills: cand.teachSkills.map((t) => t.skillName),
      wantsToLearn: cand.learnSkills.map((l) => l.skillName),
      averageRating: cand.averageRating,
      totalReviews: cand.totalReviewsCount,
      breakdown: {
        mutualSkillMatch: { score: mutualScore, max: 40, detail: mutualDetail },
        proficiencyCompatibility: { score: profScore, max: 20, detail: 'Strong skill proficiency alignment.' },
        availabilityOverlap: { score: availScore, max: 20, detail: 'Compatible weekly schedule windows.' },
        ratingScore: { score: repScore, max: 10, detail: `${cand.averageRating} star rating across ${cand.totalReviewsCount} reviews.` },
        preferenceAlignment: { score: prefScore, max: 10, detail: 'Universal learning mode & language compatibility.' },
      },
    });
  }

  return results.sort((a, b) => b.matchScore - a.matchScore);
}

function hydrateSwap(s) {
  const sender = state.users.find((u) => u.id === s.senderId);
  const senderProf = state.profiles.find((p) => p.userId === s.senderId);
  const receiver = state.users.find((u) => u.id === s.receiverId);
  const receiverProf = state.profiles.find((p) => p.userId === s.receiverId);
  const offered = SKILLS.find((sk) => sk.id === s.offeredSkillId);
  const requested = SKILLS.find((sk) => sk.id === s.requestedSkillId);
  const linkedSession = state.sessions.find((sess) => sess.swapRequestId === s.id);
  return {
    ...s,
    senderName: sender?.fullName || 'Member',
    senderAvatarUrl: senderProf?.avatarUrl || null,
    receiverName: receiver?.fullName || 'Member',
    receiverAvatarUrl: receiverProf?.avatarUrl || null,
    offeredSkillName: offered?.name || null,
    requestedSkillName: requested?.name || 'Skill',
    sessionId: linkedSession ? linkedSession.id : null,
    sessionStatus: linkedSession ? linkedSession.status : null,
  };
}

function readRawBody(req) {
  // Vercel Serverless Functions pre-parse JSON/text payloads into req.body
  if (req.body !== undefined && req.body !== null) {
    if (Buffer.isBuffer(req.body)) return Promise.resolve(req.body);
    if (typeof req.body === 'string') return Promise.resolve(Buffer.from(req.body, 'utf8'));
    if (typeof req.body === 'object') {
      try {
        return Promise.resolve(Buffer.from(JSON.stringify(req.body), 'utf8'));
      } catch {
        return Promise.resolve(Buffer.alloc(0));
      }
    }
  }
  if (req.readableEnded) {
    return Promise.resolve(Buffer.alloc(0));
  }
  return new Promise((resolve) => {
    const chunks = [];
    let totalBytes = 0;
    const MAX_BYTES = 1024 * 1024; // 1MB request guard
    req.on('data', (chunk) => {
      totalBytes += chunk.length;
      if (totalBytes <= MAX_BYTES) {
        chunks.push(Buffer.from(chunk));
      }
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', () => resolve(Buffer.alloc(0)));
  });
}

function parseJsonBuffer(buf) {
  try {
    const text = buf.toString('utf8');
    return text ? JSON.parse(text) : {};
  } catch {
    return {};
  }
}

function migrateLoadedUsers(users) {
  if (!Array.isArray(users)) return;
  for (const u of users) {
    if (u.password && !u.passwordHash) {
      u.passwordHash = hashPassword(u.password);
    }
    delete u.password;
  }
}

export function createSupabaseApiHandler(options = {}) {
  const supabaseUrl = (
    options.supabaseUrl ||
    process.env.VITE_SUPABASE_URL ||
    process.env.SUPABASE_URL ||
    ''
  )
    .trim()
    .replace(/\/+$/, '');

  const supabaseKey = (
    options.supabaseKey ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    ''
  ).trim();

  const isSupabaseActive = Boolean(
    isValidSupabaseOrigin(supabaseUrl) &&
      supabaseKey &&
      supabaseKey !== 'your_supabase_anon_public_key' &&
      supabaseKey !== 'your_supabase_service_role_key'
  );

  const isServerless = Boolean(options.serverless || process.env.VERCEL);

  if (isSupabaseActive || options.sessionSecret) {
    configureTokenSecret({
      sessionSecret: options.sessionSecret,
      supabaseUrl: isSupabaseActive ? supabaseUrl : '',
      supabaseKey: isSupabaseActive ? supabaseKey : '',
    });
  }

  let supabaseInitialized = false;
  let lastFetchedAtMs = 0;
  let lastSyncOk = false;
  let lastSyncStatus = null;
  let lastSyncAt = null;
  let lastSyncError = null;

  function buildSupabaseHeaders(extra = {}) {
    const headers = {
      apikey: supabaseKey,
      ...extra,
    };
    // Only attach Authorization: Bearer for JWT keys (eyJ...); new sb_publishable_/sb_secret_ keys use apikey header
    if (supabaseKey.split('.').length === 3) {
      headers.Authorization = `Bearer ${supabaseKey}`;
    }
    return headers;
  }

  async function syncFromSupabase(forceRefresh = false) {
    if (!isSupabaseActive) return;
    const isStale = isServerless && Date.now() - lastFetchedAtMs > 2000;
    if (supabaseInitialized && !forceRefresh && !isStale) return;
    const isColdStart = !supabaseInitialized;
    try {
      const res = await fetch(
        `${supabaseUrl}/rest/v1/skillsxchange_app_state?id=eq.singleton&select=payload`,
        {
          method: 'GET',
          headers: buildSupabaseHeaders({ Accept: 'application/json' }),
        }
      );
      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        lastSyncOk = false;
        lastSyncStatus = res.status;
        lastSyncError = `GET ${res.status}: ${errText.slice(0, 140)}`;
        return;
      }
      supabaseInitialized = true;
      lastFetchedAtMs = Date.now();
      const rows = await res.json();
      if (Array.isArray(rows) && rows[0]?.payload && typeof rows[0].payload === 'object') {
        Object.assign(state, rows[0].payload);
        migrateLoadedUsers(state.users);
        lastSyncOk = true;
        lastSyncStatus = 200;
        lastSyncAt = new Date().toISOString();
        lastSyncError = null;
        if (isColdStart && !isServerless) {
          await syncNormalizedTablesToSupabase();
        }
      } else {
        await persistToSupabase();
      }
    } catch (err) {
      lastSyncOk = false;
      lastSyncError = err?.message || 'sync_error';
    }
  }

  async function upsertSupabaseTable(table, rows, onConflict = 'id') {
    if (!isSupabaseActive || !Array.isArray(rows) || rows.length === 0) return;
    try {
      await fetch(
        `${supabaseUrl}/rest/v1/${encodeURIComponent(table)}?on_conflict=${encodeURIComponent(onConflict)}`,
        {
          method: 'POST',
          headers: buildSupabaseHeaders({
            'Content-Type': 'application/json',
            Prefer: 'resolution=merge-duplicates,return=minimal',
          }),
          body: JSON.stringify(rows),
        }
      );
    } catch {
      // Ignore individual table sync errors if table grants are pending
    }
  }

  async function syncNormalizedTablesToSupabase() {
    if (!isSupabaseActive) return;
    const nowIso = new Date().toISOString();

    // 1. Users (parent table for all foreign keys)
    const userRows = state.users.map((u) => ({
      id: u.id,
      email: u.email,
      password_hash: u.passwordHash || '',
      full_name: u.fullName,
      role: u.role || 'ROLE_STUDENT',
      verified: Boolean(u.verified),
      is_verified: Boolean(u.verified),
      active: u.active !== false,
      is_active: u.active !== false,
    }));
    await upsertSupabaseTable('users', userRows, 'id');

    // 2. Profiles, Wallets, Teach/Learn Skills, Swaps, Notifications
    const profileRows = state.profiles.map((p) => ({
      id: p.id,
      user_id: p.userId,
      department_id: p.department?.id || null,
      bio: p.bio || '',
      portfolio_url: p.portfolioUrl || null,
      average_rating: Number(p.averageRating ?? 5.0),
      total_reviews: Number(p.totalReviewsCount ?? 0),
      total_reviews_count: Number(p.totalReviewsCount ?? 0),
      total_sessions_completed: Number(p.totalSessionsCompleted ?? 0),
      created_at: nowIso,
      updated_at: nowIso,
    }));

    const walletRows = state.wallets.map((w) => ({
      id: w.id,
      user_id: w.userId,
      balance: Number(w.balance ?? 0),
      escrow_balance: Number(w.escrowBalance ?? 0),
      escrow_locked: Number(w.escrowBalance ?? 0),
      lifetime_earned: Number(w.lifetimeEarned ?? 0),
      lifetime_spent: Number(w.lifetimeSpent ?? 0),
      updated_at: nowIso,
    }));

    const teachRows = state.teachSkills.map((t) => ({
      id: t.id,
      user_id: t.userId,
      skill_id: t.skillId,
      proficiency_level: t.proficiencyLevel || 'INTERMEDIATE',
      experience_notes: t.proofDescription || '',
      hourly_credit_cost: 1,
    }));

    const learnRows = state.learnSkills.map((l) => ({
      id: l.id,
      user_id: l.userId,
      skill_id: l.skillId,
      target_level: l.targetProficiencyLevel || 'INTERMEDIATE',
      priority_level: l.priority || 'MEDIUM',
      learning_goal: l.learningGoalNotes || '',
    }));

    const swapRows = state.swaps.map((s) => ({
      id: s.id,
      sender_id: s.senderId,
      requester_id: s.senderId,
      receiver_id: s.receiverId,
      offered_skill_id: s.offeredSkillId || null,
      requested_skill_id: s.requestedSkillId,
      message: s.message || '',
      status: s.status || 'PENDING',
      expires_at: s.expiresAt || new Date(Date.now() + 7 * 86400000).toISOString(),
      created_at: s.createdAt || nowIso,
    }));

    const notifRows = state.notifications.map((n) => ({
      id: n.id,
      user_id: n.userId,
      type: n.eventType || 'SYSTEM',
      title: n.title || '',
      body: n.message || '',
      message: n.message || '',
      action_url: n.actionUrl || null,
      read: Boolean(n.read),
      is_read: Boolean(n.read),
      created_at: n.createdAt || nowIso,
    }));

    await Promise.all([
      upsertSupabaseTable('student_profiles', profileRows, 'user_id'),
      upsertSupabaseTable('credit_wallets', walletRows, 'user_id'),
      upsertSupabaseTable('teach_skills', teachRows, 'user_id,skill_id'),
      upsertSupabaseTable('learn_skills', learnRows, 'user_id,skill_id'),
      upsertSupabaseTable('swap_requests', swapRows, 'id'),
      upsertSupabaseTable('notifications', notifRows, 'id'),
    ]);
  }

  async function persistToSupabase() {
    if (!isSupabaseActive) return false;
    try {
      const res = await fetch(`${supabaseUrl}/rest/v1/skillsxchange_app_state?on_conflict=id`, {
        method: 'POST',
        headers: buildSupabaseHeaders({
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates,return=minimal',
        }),
        body: JSON.stringify({
          id: 'singleton',
          payload: state,
          updated_at: new Date().toISOString(),
        }),
      });
      lastSyncStatus = res.status;
      lastSyncOk = res.ok;
      if (res.ok) {
        lastSyncAt = new Date().toISOString();
        lastSyncError = null;
        // Also mirror records into normalized relational tables so Supabase Table Editor shows users, profiles, wallets, etc.
        await syncNormalizedTablesToSupabase();
      } else {
        const errText = await res.text().catch(() => '');
        lastSyncError = `POST ${res.status}: ${errText.slice(0, 120)}`;
      }
      return res.ok;
    } catch (err) {
      lastSyncOk = false;
      lastSyncError = err?.message || 'persist_error';
      return false;
    }
  }

  const handleRequest = async (req, res, next) => {
    if (!req.url || !req.url.startsWith('/api/v1')) {
      if (typeof next === 'function') return next();
      res.statusCode = 404;
      res.setHeader('Content-Type', 'application/json');
      return res.end(envelope('Endpoint not found', null, false));
    }

    const method = (req.method || 'GET').toUpperCase();
    if (method === 'OPTIONS') {
      res.statusCode = 204;
      return res.end();
    }

    const rawBody = await readRawBody(req);
    await syncFromSupabase(isServerless && method !== 'GET');

    const readJsonBody = async () => parseJsonBuffer(rawBody);
    const urlObj = new URL(req.url, 'http://localhost:3000');
    const path = urlObj.pathname.replace(/^\/api\/v1/, '');

    // Intercept res.end for mutating requests so Supabase persistence completes before response closes
    let pendingPersistPromise = null;
    if (method !== 'GET' && isSupabaseActive) {
      const originalEnd = res.end.bind(res);
      res.end = (...args) => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          pendingPersistPromise = persistToSupabase()
            .catch(() => false)
            .finally(() => {
              originalEnd(...args);
            });
          return res;
        }
        return originalEnd(...args);
      };
    }

    res.setHeader('Content-Type', 'application/json');

    const runRoute = async () => {
      // ---- HEALTH ----
      if (method === 'GET' && path === '/health') {
        return res.end(
          envelope('SkillsXchange Supabase backend healthy', {
            backend: 'supabase',
            runtime: isServerless ? 'vercel-serverless' : 'vite-dev',
            supabaseConnected: isSupabaseActive,
            supabaseInitialized,
            lastSyncOk,
            lastSyncStatus,
            lastSyncAt,
            lastSyncError,
          })
        );
      }

      // ---- AUTH (PUBLIC) ----
      if (method === 'POST' && path === '/auth/register') {
        const body = await readJsonBody();
        const email = (body.email || '').trim().toLowerCase();
        if (!/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(email)) {
          res.statusCode = 400;
          return res.end(envelope('Please enter a valid email address.', null, false));
        }
        if (!body.password || String(body.password).length < 6) {
          res.statusCode = 400;
          return res.end(envelope('Password must be at least 6 characters long.', null, false));
        }

        const existingUser = state.users.find((u) => u.email.toLowerCase() === email);
        if (existingUser) {
          if (existingUser.verified) {
            res.statusCode = 409;
            return res.end(
              envelope('An account with this email already exists. Please sign in instead.', null, false)
            );
          }
          const otp = String(crypto.randomInt(100000, 999999));
          existingUser.otpCode = otp;
          existingUser.passwordHash = hashPassword(body.password);
          if (body.fullName) existingUser.fullName = String(body.fullName).trim();

          res.statusCode = 200;
          return res.end(
            envelope('Verification code resent! Please verify your email.', {
              email: existingUser.email,
              message: 'Verification code resent! Please verify your email.',
              mockVerificationCode: otp,
              reRegistration: true,
            })
          );
        }

        const otp = String(crypto.randomInt(100000, 999999));
        const newId = state.users.reduce((max, u) => Math.max(max, u.id), 0) + 1;
        const newUser = {
          id: newId,
          email,
          passwordHash: hashPassword(body.password),
          fullName: String(body.fullName || 'Member').trim(),
          role: 'ROLE_STUDENT',
          verified: false,
          active: true,
          otpCode: otp,
        };
        state.users.push(newUser);

        const dept = body.departmentId
          ? DEPARTMENTS.find((d) => d.id === Number(body.departmentId)) || null
          : null;

        state.profiles.push({
          id: state.profiles.reduce((max, p) => Math.max(max, p.id), 0) + 1,
          userId: newId,
          department: dept,
          graduationYear: body.graduationYear ? Number(body.graduationYear) : null,
          headline: body.headline || null,
          occupation: body.occupation || null,
          organization: body.organization || null,
          city: body.city || null,
          country: body.country || null,
          languagesSpoken: body.languagesSpoken || 'English',
          bio: 'Hello! I am excited to share skills and learn together on SkillsXchange.',
          avatarUrl: null,
          portfolioUrl: null,
          preferredLearningMode: 'HYBRID',
          averageRating: 5.0,
          totalReviewsCount: 0,
          totalSessionsCompleted: 0,
        });

        res.statusCode = 201;
        return res.end(
          envelope('Registration successful', {
            email,
            message: 'Registration successful. Please verify using your activation code.',
            mockVerificationCode: otp,
          })
        );
      }

      if (method === 'POST' && path === '/auth/verify-email') {
        const body = await readJsonBody();
        const email = (body.email || '').trim().toLowerCase();
        const user = state.users.find((u) => u.email.toLowerCase() === email);
        if (!user) {
          res.statusCode = 404;
          return res.end(envelope('User not found', null, false));
        }
        if (!user.otpCode || String(body.otpCode || '').trim() !== user.otpCode) {
          res.statusCode = 400;
          return res.end(envelope('Invalid verification code.', null, false));
        }
        user.verified = true;
        user.otpCode = null;
        if (!state.wallets.some((w) => w.userId === user.id)) {
          state.wallets.push({
            id: state.wallets.reduce((max, w) => Math.max(max, w.id), 0) + 1,
            userId: user.id,
            balance: 3,
            escrowBalance: 0,
            lifetimeEarned: 3,
            lifetimeSpent: 0,
          });
          state.transactions.unshift({
            id: state.transactions.reduce((max, t) => Math.max(max, t.id), 0) + 1,
            userId: user.id,
            referenceSessionId: null,
            transactionType: 'SIGNUP_BONUS',
            amount: 3,
            balanceAfter: 3,
            description: 'Welcome bonus for verifying email',
            createdAt: new Date().toISOString(),
          });
        }
        const prof = state.profiles.find((p) => p.userId === user.id);
        return res.end(
          envelope('Email verified successfully and 3 credits credited!', {
            accessToken: createSignedToken(user, 'access', 3600),
            refreshToken: createSignedToken(user, 'refresh', 7 * 86400),
            tokenType: 'Bearer',
            expiresInSeconds: 3600,
            userId: user.id,
            email: user.email,
            fullName: user.fullName,
            role: user.role,
            avatarUrl: prof?.avatarUrl || null,
          })
        );
      }

      if (method === 'POST' && path === '/auth/login') {
        const body = await readJsonBody();
        const email = (body.email || '').trim().toLowerCase();
        const user = state.users.find((u) => u.email.toLowerCase() === email);
        if (!user || !verifyPassword(body.password, user.passwordHash)) {
          res.statusCode = 401;
          return res.end(envelope('Invalid email or password', null, false));
        }
        if (!user.active) {
          res.statusCode = 403;
          return res.end(envelope('Your account has been suspended. Please contact support.', null, false));
        }
        const prof = state.profiles.find((p) => p.userId === user.id);
        return res.end(
          envelope('Login successful', {
            accessToken: createSignedToken(user, 'access', 3600),
            refreshToken: createSignedToken(user, 'refresh', 7 * 86400),
            tokenType: 'Bearer',
            expiresInSeconds: 3600,
            userId: user.id,
            email: user.email,
            fullName: user.fullName,
            role: user.role,
            avatarUrl: prof?.avatarUrl || null,
          })
        );
      }

      if (method === 'POST' && path === '/auth/refresh-token') {
        const body = await readJsonBody();
        const payload = verifySignedToken(String(body.refreshToken || ''), 'refresh');
        if (!payload) {
          res.statusCode = 401;
          return res.end(envelope('Invalid or expired refresh token.', null, false));
        }
        const user = state.users.find((u) => u.id === payload.sub && u.active);
        if (!user) {
          res.statusCode = 401;
          return res.end(envelope('User session is no longer valid.', null, false));
        }
        const prof = state.profiles.find((p) => p.userId === user.id);
        return res.end(
          envelope('Token refreshed', {
            accessToken: createSignedToken(user, 'access', 3600),
            refreshToken: createSignedToken(user, 'refresh', 7 * 86400),
            tokenType: 'Bearer',
            expiresInSeconds: 3600,
            userId: user.id,
            email: user.email,
            fullName: user.fullName,
            role: user.role,
            avatarUrl: prof?.avatarUrl || null,
          })
        );
      }

      if (method === 'GET' && path === '/auth/me') {
        const user = requireAuth(req, res);
        if (!user) return;
        return res.end(envelope('Current user fetched', sanitizeUser(user)));
      }

      // ---- SKILLS CATALOG (PUBLIC READ) ----
      if (method === 'GET' && path === '/skills/categories') {
        return res.end(envelope('Skill categories fetched', CATEGORIES));
      }

      if (method === 'GET' && path === '/skills') {
        const categoryId = urlObj.searchParams.get('categoryId');
        const search = (urlObj.searchParams.get('search') || '').trim().toLowerCase();
        let list = [...SKILLS];
        if (categoryId) list = list.filter((s) => s.categoryId === Number(categoryId));
        if (search) list = list.filter((s) => s.name.toLowerCase().includes(search));
        return res.end(envelope('Skills fetched', list));
      }

      // ---- PROFILES ----
      if (method === 'GET' && path === '/profiles/me') {
        const user = requireAuth(req, res);
        if (!user) return;
        return res.end(envelope('Profile fetched', buildFullProfile(user.id)));
      }

      if (method === 'PUT' && path === '/profiles/me') {
        const user = requireAuth(req, res);
        if (!user) return;
        const body = await readJsonBody();
        if (body.fullName && String(body.fullName).trim()) {
          user.fullName = String(body.fullName).trim().slice(0, 120);
        }
        const p = state.profiles.find((pr) => pr.userId === user.id);
        if (p) {
          if (body.bio !== undefined) p.bio = String(body.bio || '').slice(0, 1000);
          if (body.avatarUrl !== undefined) p.avatarUrl = sanitizeSafeUrl(body.avatarUrl);
          if (body.portfolioUrl !== undefined) p.portfolioUrl = sanitizeSafeUrl(body.portfolioUrl);
          if (body.preferredLearningMode !== undefined) p.preferredLearningMode = body.preferredLearningMode;
          if (body.graduationYear !== undefined) p.graduationYear = body.graduationYear ? Number(body.graduationYear) : null;
          if (body.headline !== undefined) p.headline = body.headline ? String(body.headline).slice(0, 160) : null;
          if (body.occupation !== undefined) p.occupation = body.occupation ? String(body.occupation).slice(0, 120) : null;
          if (body.organization !== undefined) p.organization = body.organization ? String(body.organization).slice(0, 120) : null;
          if (body.city !== undefined) p.city = body.city ? String(body.city).slice(0, 80) : null;
          if (body.country !== undefined) p.country = body.country ? String(body.country).slice(0, 80) : null;
          if (body.languagesSpoken !== undefined) p.languagesSpoken = body.languagesSpoken ? String(body.languagesSpoken).slice(0, 180) : null;
        }
        return res.end(envelope('Profile updated', buildFullProfile(user.id)));
      }

      if (method === 'POST' && path === '/profiles/me/skills/teach') {
        const user = requireAuth(req, res);
        if (!user) return;
        const body = await readJsonBody();
        const skillIdNum = Number(body.skillId);
        if (state.teachSkills.some((t) => t.userId === user.id && t.skillId === skillIdNum)) {
          res.statusCode = 409;
          return res.end(envelope('This skill is already in your teaching inventory.', null, false));
        }
        state.teachSkills.push({
          id: Date.now(),
          userId: user.id,
          skillId: skillIdNum,
          proficiencyLevel: body.proficiencyLevel || 'INTERMEDIATE',
          experienceMonths: Number(body.experienceMonths || 6),
          proofDescription: String(body.proofDescription || '').slice(0, 500),
        });
        res.statusCode = 201;
        return res.end(envelope('Teaching skill added', buildFullProfile(user.id)));
      }

      if (method === 'PUT' && path.startsWith('/profiles/me/skills/teach/')) {
        const user = requireAuth(req, res);
        if (!user) return;
        const skillId = Number(path.split('/').pop());
        const body = await readJsonBody();
        const item = state.teachSkills.find(
          (t) => t.userId === user.id && (t.skillId === skillId || t.id === skillId)
        );
        if (!item) {
          res.statusCode = 404;
          return res.end(envelope('Taught skill not found', null, false));
        }
        if (body.proficiencyLevel !== undefined) item.proficiencyLevel = body.proficiencyLevel;
        if (body.experienceMonths !== undefined) item.experienceMonths = Number(body.experienceMonths);
        if (body.proofDescription !== undefined) item.proofDescription = String(body.proofDescription || '').slice(0, 500);
        return res.end(envelope('Teaching skill updated', buildFullProfile(user.id)));
      }

      if (method === 'DELETE' && path.startsWith('/profiles/me/skills/teach/')) {
        const user = requireAuth(req, res);
        if (!user) return;
        const skillId = Number(path.split('/').pop());
        state.teachSkills = state.teachSkills.filter(
          (t) => !(t.userId === user.id && (t.skillId === skillId || t.id === skillId))
        );
        return res.end(envelope('Teaching skill removed'));
      }

      if (method === 'POST' && path === '/profiles/me/skills/learn') {
        const user = requireAuth(req, res);
        if (!user) return;
        const body = await readJsonBody();
        const skillIdNum = Number(body.skillId);
        if (state.learnSkills.some((l) => l.userId === user.id && l.skillId === skillIdNum)) {
          res.statusCode = 409;
          return res.end(envelope('This skill is already in your learning goals.', null, false));
        }
        state.learnSkills.push({
          id: Date.now(),
          userId: user.id,
          skillId: skillIdNum,
          targetProficiencyLevel: body.targetProficiencyLevel || 'INTERMEDIATE',
          priority: body.priority || 'MEDIUM',
          learningGoalNotes: String(body.learningGoalNotes || '').slice(0, 500),
        });
        res.statusCode = 201;
        return res.end(envelope('Learning goal added', buildFullProfile(user.id)));
      }

      if (method === 'PUT' && path.startsWith('/profiles/me/skills/learn/')) {
        const user = requireAuth(req, res);
        if (!user) return;
        const skillId = Number(path.split('/').pop());
        const body = await readJsonBody();
        const item = state.learnSkills.find(
          (l) => l.userId === user.id && (l.skillId === skillId || l.id === skillId)
        );
        if (!item) {
          res.statusCode = 404;
          return res.end(envelope('Learning skill not found', null, false));
        }
        if (body.targetProficiencyLevel !== undefined) item.targetProficiencyLevel = body.targetProficiencyLevel;
        if (body.priority !== undefined) item.priority = body.priority;
        if (body.learningGoalNotes !== undefined) item.learningGoalNotes = String(body.learningGoalNotes || '').slice(0, 500);
        return res.end(envelope('Learning goal updated', buildFullProfile(user.id)));
      }

      if (method === 'DELETE' && path.startsWith('/profiles/me/skills/learn/')) {
        const user = requireAuth(req, res);
        if (!user) return;
        const skillId = Number(path.split('/').pop());
        state.learnSkills = state.learnSkills.filter(
          (l) => !(l.userId === user.id && (l.skillId === skillId || l.id === skillId))
        );
        return res.end(envelope('Learning goal removed'));
      }

      if (method === 'PUT' && path === '/profiles/me/availability') {
        const user = requireAuth(req, res);
        if (!user) return;
        const body = await readJsonBody();
        state.availabilities = state.availabilities.filter((a) => a.userId !== user.id);
        for (const slot of body.slots || []) {
          state.availabilities.push({
            id: Date.now() + crypto.randomInt(1, 10000),
            userId: user.id,
            dayOfWeek: slot.dayOfWeek,
            startTime: slot.startTime,
            endTime: slot.endTime,
          });
        }
        return res.end(envelope('Availability updated', buildFullProfile(user.id)));
      }

      if (method === 'GET' && path === '/profiles') {
        const q = (urlObj.searchParams.get('query') || '').trim().toLowerCase();
        const catId = urlObj.searchParams.get('categoryId');
        let summaries = state.profiles
          .map((p) => buildSummaryProfile(p.userId))
          .filter(Boolean);

        if (q) {
          summaries = summaries.filter(
            (s) =>
              s.fullName.toLowerCase().includes(q) ||
              (s.headline || '').toLowerCase().includes(q) ||
              (s.occupation || '').toLowerCase().includes(q) ||
              (s.organization || '').toLowerCase().includes(q) ||
              (s.city || '').toLowerCase().includes(q) ||
              (s.country || '').toLowerCase().includes(q) ||
              (s.departmentName || '').toLowerCase().includes(q) ||
              s.teachSkills.some((sk) => sk.toLowerCase().includes(q)) ||
              s.learnSkills.some((sk) => sk.toLowerCase().includes(q))
          );
        }
        if (catId) {
          const catSkillNames = new Set(
            SKILLS.filter((sk) => sk.categoryId === Number(catId)).map((sk) => sk.name)
          );
          summaries = summaries.filter(
            (s) =>
              s.teachSkills.some((sk) => catSkillNames.has(sk)) ||
              s.learnSkills.some((sk) => catSkillNames.has(sk))
          );
        }
        return res.end(envelope('Profiles fetched', pageOf(summaries)));
      }

      if (method === 'GET' && path.startsWith('/profiles/')) {
        const targetUserId = Number(path.split('/').pop());
        return res.end(envelope('Profile fetched', buildFullProfile(targetUserId)));
      }

      // ---- MATCHES ----
      if (method === 'GET' && path === '/matches') {
        const user = requireAuth(req, res);
        if (!user) return;
        return res.end(envelope('Matches calculated', computeMatchesFor(user.id)));
      }

      if (method === 'GET' && path.startsWith('/matches/with/')) {
        const user = requireAuth(req, res);
        if (!user) return;
        const targetId = Number(path.split('/').pop());
        const match = computeMatchesFor(user.id).find((m) => m.userId === targetId) || null;
        return res.end(envelope('Match explanation calculated', match));
      }

      // ---- SWAPS ----
      if (method === 'POST' && path === '/swaps') {
        const user = requireAuth(req, res);
        if (!user) return;
        const body = await readJsonBody();
        const newSwap = {
          id: state.swaps.reduce((max, s) => Math.max(max, s.id), 0) + 1,
          senderId: user.id,
          receiverId: Number(body.receiverId),
          offeredSkillId: body.offeredSkillId ? Number(body.offeredSkillId) : null,
          requestedSkillId: Number(body.requestedSkillId),
          status: 'PENDING',
          proposedMode: body.proposedMode || 'ONLINE',
          message: String(body.message || '').slice(0, 1000),
          rejectionReason: null,
          expiresAt: new Date(Date.now() + 7 * 86400000).toISOString(),
          createdAt: new Date().toISOString(),
        };
        state.swaps.unshift(newSwap);
        res.statusCode = 201;
        return res.end(envelope('Swap request created', hydrateSwap(newSwap)));
      }

      if (method === 'GET' && path === '/swaps/incoming') {
        const user = requireAuth(req, res);
        if (!user) return;
        const list = state.swaps.filter((s) => s.receiverId === user.id).map(hydrateSwap);
        return res.end(envelope('Incoming swaps fetched', pageOf(list)));
      }

      if (method === 'GET' && path === '/swaps/outgoing') {
        const user = requireAuth(req, res);
        if (!user) return;
        const list = state.swaps.filter((s) => s.senderId === user.id).map(hydrateSwap);
        return res.end(envelope('Outgoing swaps fetched', pageOf(list)));
      }

      if (method === 'POST' && path.match(/^\/swaps\/\d+\/(accept|reject|cancel|complete)$/)) {
        const user = requireAuth(req, res);
        if (!user) return;
        const parts = path.split('/');
        const swapId = Number(parts[2]);
        const action = parts[3];
        const body = await readJsonBody();
        const swap = state.swaps.find((s) => s.id === swapId);
        if (!swap) {
          res.statusCode = 404;
          return res.end(envelope('Swap request not found', null, false));
        }
        const isParticipant = swap.senderId === user.id || swap.receiverId === user.id;
        if (!isParticipant && user.role !== 'ROLE_ADMIN') {
          res.statusCode = 403;
          return res.end(envelope('You are not authorized to modify this swap.', null, false));
        }
        if ((action === 'accept' || action === 'reject') && swap.receiverId !== user.id && user.role !== 'ROLE_ADMIN') {
          res.statusCode = 403;
          return res.end(envelope('Only the swap receiver can accept or reject this request.', null, false));
        }
        if (action === 'accept') swap.status = 'ACCEPTED';
        else if (action === 'reject') {
          swap.status = 'REJECTED';
          if (body.reason) swap.rejectionReason = String(body.reason).slice(0, 500);
        } else if (action === 'cancel') swap.status = 'CANCELLED';
        else if (action === 'complete') {
          swap.status = 'COMPLETED';
          const linkedSess = state.sessions.find((sess) => sess.swapRequestId === swap.id);
          if (linkedSess) {
            linkedSess.status = 'COMPLETED';
            linkedSess.completedAt = new Date().toISOString();
          }
        }
        return res.end(envelope(`Swap ${action}ed`, hydrateSwap(swap)));
      }

      // ---- SESSIONS ----
      if (method === 'GET' && path === '/sessions') {
        const user = requireAuth(req, res);
        if (!user) return;
        const list = state.sessions.filter(
          (s) => s.learnerId === user.id || s.teacherId === user.id
        );
        return res.end(envelope('Sessions fetched', pageOf(list)));
      }

      if (method === 'POST' && path === '/sessions') {
        const user = requireAuth(req, res);
        if (!user) return;
        const body = await readJsonBody();
        const swap = state.swaps.find((s) => s.id === Number(body.swapRequestId));
        if (swap && swap.senderId !== user.id && swap.receiverId !== user.id && user.role !== 'ROLE_ADMIN') {
          res.statusCode = 403;
          return res.end(envelope('You are not a participant of this swap.', null, false));
        }
        if (swap && swap.status !== 'ACCEPTED') {
          res.statusCode = 400;
          return res.end(envelope('A session can be scheduled only for an accepted swap request.', null, false));
        }
        const hydrated = swap ? hydrateSwap(swap) : null;
        const learnerId = swap ? swap.senderId : user.id;
        const teacherId = swap ? swap.receiverId : 3;
        const newSessionId = state.sessions.reduce((max, s) => Math.max(max, s.id), 100) + 1;

        const wallet = state.wallets.find((w) => w.userId === learnerId);
        if (!wallet || wallet.balance < 1) {
          res.statusCode = 400;
          return res.end(envelope('Insufficient credits. The learner needs at least 1 free credit to schedule a session.', null, false));
        }
        {
          wallet.balance -= 1;
          wallet.escrowBalance += 1;
          state.transactions.unshift({
            id: state.transactions.reduce((max, t) => Math.max(max, t.id), 0) + 1,
            userId: learnerId,
            referenceSessionId: newSessionId,
            transactionType: 'ESCROW_HOLD',
            amount: -1,
            balanceAfter: wallet.balance,
            description: `Escrow hold for ${hydrated?.requestedSkillName || 'Skill'} session`,
            createdAt: new Date().toISOString(),
          });
        }
        const newSession = {
          id: newSessionId,
          swapRequestId: swap?.id || 1,
          learnerId,
          learnerName: hydrated?.senderName || user.fullName,
          learnerAvatarUrl: hydrated?.senderAvatarUrl || null,
          teacherId,
          teacherName: hydrated?.receiverName || 'Mentor',
          teacherAvatarUrl: hydrated?.receiverAvatarUrl || null,
          skillId: swap?.requestedSkillId || 1,
          skillName: hydrated?.requestedSkillName || 'Skill Session',
          scheduledDate: body.scheduledDate,
          startTime: body.startTime,
          endTime: body.endTime || '18:00:00',
          durationMinutes: 60,
          mode: body.mode || 'ONLINE',
          venueOrLink: sanitizeSafeUrl(body.venueOrLink) || 'https://meet.google.com/new',
          status: 'SCHEDULED',
          plainVerificationCode: String(crypto.randomInt(100000, 999999)),
          reviewSubmittedByLearner: false,
          reviewSubmittedByTeacher: false,
          scheduledAt: new Date().toISOString(),
        };
        state.sessions.unshift(newSession);
        res.statusCode = 201;
        return res.end(envelope('Session scheduled', newSession));
      }

      if (method === 'POST' && path.match(/^\/sessions\/\d+\/(complete|cancel)$/)) {
        const user = requireAuth(req, res);
        if (!user) return;
        const parts = path.split('/');
        const sessId = Number(parts[2]);
        const action = parts[3];
        const body = await readJsonBody();
        const sess = state.sessions.find((s) => s.id === sessId);
        if (!sess) {
          res.statusCode = 404;
          return res.end(envelope('Session not found', null, false));
        }
        if (sess.learnerId !== user.id && sess.teacherId !== user.id && user.role !== 'ROLE_ADMIN') {
          res.statusCode = 403;
          return res.end(envelope('Not authorized to modify this session.', null, false));
        }

        if (sess.status !== 'SCHEDULED') {
          res.statusCode = 400;
          return res.end(envelope(`Only a scheduled session can be ${action}d. Current status: ${sess.status}.`, null, false));
        }
        sess.status = action === 'complete' ? 'COMPLETED' : 'CANCELLED';
        if (action === 'complete') {
          sess.completedAt = new Date().toISOString();
          const parentSwap = state.swaps.find((sw) => sw.id === sess.swapRequestId);
          if (parentSwap && parentSwap.status === 'ACCEPTED') {
            parentSwap.status = 'COMPLETED';
          }
          const learnerProf = state.profiles.find((p) => p.userId === sess.learnerId);
          const teacherProf = state.profiles.find((p) => p.userId === sess.teacherId);
          if (learnerProf) learnerProf.totalSessionsCompleted = (learnerProf.totalSessionsCompleted || 0) + 1;
          if (teacherProf) teacherProf.totalSessionsCompleted = (teacherProf.totalSessionsCompleted || 0) + 1;
        } else if (body.reason) {
          sess.cancellationReason = String(body.reason).slice(0, 500);
        }

        const learnerWallet = state.wallets.find((w) => w.userId === sess.learnerId);
        const teacherWallet = state.wallets.find((w) => w.userId === sess.teacherId);
        if (action === 'complete') {
          if (learnerWallet && learnerWallet.escrowBalance > 0) {
            learnerWallet.escrowBalance -= 1;
            learnerWallet.lifetimeSpent = (learnerWallet.lifetimeSpent || 0) + 1;
            state.transactions.unshift({
              id: state.transactions.reduce((max, t) => Math.max(max, t.id), 0) + 1,
              userId: sess.learnerId,
              referenceSessionId: sess.id,
              transactionType: 'SESSION_SPENT',
              amount: -1,
              balanceAfter: learnerWallet.balance,
              description: `Completed ${sess.skillName} session with ${sess.teacherName}`,
              createdAt: new Date().toISOString(),
            });
          }
          if (teacherWallet) {
            teacherWallet.balance += 1;
            teacherWallet.lifetimeEarned = (teacherWallet.lifetimeEarned || 0) + 1;
            state.transactions.unshift({
              id: state.transactions.reduce((max, t) => Math.max(max, t.id), 0) + 1,
              userId: sess.teacherId,
              referenceSessionId: sess.id,
              transactionType: 'SESSION_EARNED',
              amount: 1,
              balanceAfter: teacherWallet.balance,
              description: `Taught ${sess.skillName} session to ${sess.learnerName}`,
              createdAt: new Date().toISOString(),
            });
          }
        } else if (learnerWallet && learnerWallet.escrowBalance > 0) {
          learnerWallet.escrowBalance -= 1;
          learnerWallet.balance += 1;
          state.transactions.unshift({
            id: state.transactions.reduce((max, t) => Math.max(max, t.id), 0) + 1,
            userId: sess.learnerId,
            referenceSessionId: sess.id,
            transactionType: 'ESCROW_RELEASE',
            amount: 1,
            balanceAfter: learnerWallet.balance,
            description: `Escrow refund for cancelled ${sess.skillName} session`,
            createdAt: new Date().toISOString(),
          });
        }
        return res.end(envelope(`Session ${action}d`, sess));
      }

      // ---- WALLET ----
      if (method === 'GET' && path === '/wallet') {
        const user = requireAuth(req, res);
        if (!user) return;
        const w = state.wallets.find((wl) => wl.userId === user.id) || {
          id: 0,
          userId: user.id,
          balance: 3,
          escrowBalance: 0,
          lifetimeEarned: 3,
          lifetimeSpent: 0,
        };
        return res.end(
          envelope('Wallet summary fetched', {
            ...w,
            totalBalance: w.balance + w.escrowBalance,
          })
        );
      }

      if (method === 'GET' && path === '/wallet/transactions') {
        const user = requireAuth(req, res);
        if (!user) return;
        const txns = state.transactions.filter((t) => t.userId === user.id);
        return res.end(envelope('Transactions fetched', pageOf(txns)));
      }

      // ---- CHAT ----
      if (method === 'GET' && path === '/chat/conversations') {
        const user = requireAuth(req, res);
        if (!user) return;
        const convos = state.conversations
          .filter((c) => c.userOneId === user.id || c.userTwoId === user.id)
          .map((c) => {
            const partnerId = c.userOneId === user.id ? c.userTwoId : c.userOneId;
            const partner = state.users.find((u) => u.id === partnerId);
            const partnerProf = state.profiles.find((p) => p.userId === partnerId);
            const msgs = state.messages.filter((m) => m.conversationId === c.id);
            const lastMsg = msgs[msgs.length - 1];
            return {
              id: c.id,
              partnerId,
              partnerName: partner?.fullName || 'Peer',
              partnerAvatarUrl: partnerProf?.avatarUrl || null,
              swapRequestId: c.swapRequestId,
              lastMessage: lastMsg?.content || '',
              lastMessageTime: lastMsg?.createdAt || c.updatedAt,
              unreadCount: 0,
            };
          });
        return res.end(envelope('Conversations fetched', convos));
      }

      if (method === 'POST' && path === '/chat/conversations') {
        const user = requireAuth(req, res);
        if (!user) return;
        const body = await readJsonBody();
        const partnerId = Number(body.partnerId);
        let convo = state.conversations.find(
          (c) =>
            (c.userOneId === user.id && c.userTwoId === partnerId) ||
            (c.userOneId === partnerId && c.userTwoId === user.id)
        );
        if (!convo) {
          convo = {
            id: state.conversations.reduce((max, c) => Math.max(max, c.id), 0) + 1,
            userOneId: user.id,
            userTwoId: partnerId,
            swapRequestId: body.swapRequestId || null,
            updatedAt: new Date().toISOString(),
          };
          state.conversations.push(convo);
        }
        const partner = state.users.find((u) => u.id === partnerId);
        const partnerProf = state.profiles.find((p) => p.userId === partnerId);
        return res.end(
          envelope('Conversation ready', {
            id: convo.id,
            partnerId,
            partnerName: partner?.fullName || 'Peer',
            partnerAvatarUrl: partnerProf?.avatarUrl || null,
            swapRequestId: convo.swapRequestId,
            lastMessage: '',
            lastMessageTime: convo.updatedAt,
            unreadCount: 0,
          })
        );
      }

      if (method === 'GET' && path.match(/^\/chat\/conversations\/\d+\/messages$/)) {
        const user = requireAuth(req, res);
        if (!user) return;
        const convoId = Number(path.split('/')[3]);
        const convo = state.conversations.find((c) => c.id === convoId);
        if (!convo || (convo.userOneId !== user.id && convo.userTwoId !== user.id && user.role !== 'ROLE_ADMIN')) {
          res.statusCode = 403;
          return res.end(envelope('Not authorized to view this conversation.', null, false));
        }
        const msgs = state.messages.filter((m) => m.conversationId === convoId);
        return res.end(envelope('Messages fetched', pageOf(msgs)));
      }

      if (method === 'POST' && path.match(/^\/chat\/conversations\/\d+\/messages$/)) {
        const user = requireAuth(req, res);
        if (!user) return;
        const convoId = Number(path.split('/')[3]);
        const convo = state.conversations.find((c) => c.id === convoId);
        if (!convo || (convo.userOneId !== user.id && convo.userTwoId !== user.id)) {
          res.statusCode = 403;
          return res.end(envelope('Not authorized to post in this conversation.', null, false));
        }
        const body = await readJsonBody();
        const msg = {
          id: state.messages.reduce((max, m) => Math.max(max, m.id), 0) + 1,
          conversationId: convoId,
          senderId: user.id,
          senderName: user.fullName,
          content: String(body.content || '').slice(0, 2000),
          read: false,
          createdAt: new Date().toISOString(),
        };
        state.messages.push(msg);
        res.statusCode = 201;
        return res.end(envelope('Message sent', msg));
      }

      // ---- NOTIFICATIONS ----
      if (method === 'GET' && path === '/notifications') {
        const user = requireAuth(req, res);
        if (!user) return;
        const list = state.notifications.filter((n) => n.userId === user.id);
        return res.end(envelope('Notifications fetched', pageOf(list)));
      }

      if (method === 'GET' && path === '/notifications/unread-count') {
        const user = requireAuth(req, res);
        if (!user) return;
        const unreadCount = state.notifications.filter(
          (n) => n.userId === user.id && !n.read
        ).length;
        return res.end(envelope('Unread count fetched', { unreadCount }));
      }

      if (method === 'PATCH' && path.match(/^\/notifications\/\d+\/read$/)) {
        const user = requireAuth(req, res);
        if (!user) return;
        const id = Number(path.split('/')[2]);
        const notif = state.notifications.find((n) => n.id === id && n.userId === user.id);
        if (notif) notif.read = true;
        return res.end(envelope('Notification marked as read'));
      }

      if (method === 'POST' && path === '/notifications/mark-all-read') {
        const user = requireAuth(req, res);
        if (!user) return;
        state.notifications.forEach((n) => {
          if (n.userId === user.id) n.read = true;
        });
        return res.end(envelope('All notifications marked as read'));
      }

      // ---- REVIEWS ----
      if (method === 'GET' && path.match(/^\/users\/\d+\/reviews$/)) {
        const targetId = Number(path.split('/')[2]);
        const list = state.reviews.filter((r) => r.revieweeId === targetId);
        return res.end(envelope('Reviews fetched', pageOf(list)));
      }

      if (method === 'POST' && path.match(/^\/sessions\/\d+\/reviews$/)) {
        const user = requireAuth(req, res);
        if (!user) return;
        const sessId = Number(path.split('/')[2]);
        const body = await readJsonBody();
        const sess = state.sessions.find((s) => s.id === sessId);
        if (sess && sess.learnerId !== user.id && sess.teacherId !== user.id) {
          res.statusCode = 403;
          return res.end(envelope('Only session participants can submit a review.', null, false));
        }
        if (sess) {
          if (sess.learnerId === user.id) {
            sess.reviewSubmittedByLearner = true;
          } else if (sess.teacherId === user.id) {
            sess.reviewSubmittedByTeacher = true;
          }
        }
        const revieweeId = sess
          ? sess.learnerId === user.id
            ? sess.teacherId
            : sess.learnerId
          : 2;
        const revieweeUser = state.users.find((u) => u.id === revieweeId);
        const rev = {
          id: state.reviews.reduce((max, r) => Math.max(max, r.id), 0) + 1,
          sessionId: sessId,
          reviewerId: user.id,
          reviewerName: user.fullName,
          reviewerAvatarUrl: null,
          revieweeId,
          revieweeName: revieweeUser?.fullName || 'Peer',
          rating: Math.min(5, Math.max(1, Number(body.rating || 5))),
          feedback: String(body.feedback || '').slice(0, 1000),
          endorsementTags: String(body.endorsementTags || '').slice(0, 255),
          createdAt: new Date().toISOString(),
        };
        state.reviews.unshift(rev);
        const revieweeProf = state.profiles.find((p) => p.userId === revieweeId);
        if (revieweeProf) {
          const allReviews = state.reviews.filter((r) => r.revieweeId === revieweeId);
          const avg =
            allReviews.reduce((sum, r) => sum + Number(r.rating || 5), 0) /
            Math.max(1, allReviews.length);
          revieweeProf.averageRating = Number(avg.toFixed(1));
          revieweeProf.totalReviewsCount = allReviews.length;
        }
        res.statusCode = 201;
        return res.end(envelope('Review submitted', rev));
      }

      // ---- REPORTS & ADMIN (STRICT ADMIN ROLE CHECK) ----
      if (method === 'POST' && path === '/reports') {
        const user = requireAuth(req, res);
        if (!user) return;
        const body = await readJsonBody();
        const reported = state.users.find((u) => u.id === Number(body.reportedUserId));
        const rep = {
          id: state.reports.reduce((max, r) => Math.max(max, r.id), 0) + 1,
          reporter: { id: user.id, fullName: user.fullName, email: user.email },
          reportedUser: {
            id: reported?.id || Number(body.reportedUserId),
            fullName: reported?.fullName || 'User',
            email: reported?.email || '',
          },
          relatedSessionId: body.relatedSessionId || null,
          category: body.category || 'OTHER',
          description: String(body.description || '').slice(0, 1000),
          status: 'OPEN',
          adminNotes: null,
          createdAt: new Date().toISOString(),
        };
        state.reports.unshift(rep);
        res.statusCode = 201;
        return res.end(envelope('Report submitted', rep));
      }

      if (method === 'GET' && path === '/admin/analytics') {
        const admin = requireAdmin(req, res);
        if (!admin) return;
        const items = SKILLS.slice(0, 6).map((s) => {
          const demand = state.learnSkills.filter((l) => l.skillId === s.id).length;
          const supply = state.teachSkills.filter((t) => t.skillId === s.id).length;
          return {
            skillName: s.name,
            demandCount: demand,
            supplyCount: supply,
            deficit: demand - supply,
          };
        });
        return res.end(
          envelope('Admin analytics fetched', {
            totalStudents: state.users.filter((u) => u.role === 'ROLE_STUDENT').length,
            totalSessionsCompleted: 34 + state.sessions.filter((s) => s.status === 'COMPLETED').length,
            totalActiveSwaps: state.swaps.filter((s) => s.status === 'PENDING' || s.status === 'ACCEPTED').length,
            openDisputesCount: state.reports.filter((r) => r.status === 'OPEN').length,
            sessionCompletionRate: 97.1,
            topDemandedSkills: [...items].sort((a, b) => b.demandCount - a.demandCount),
            topTaughtSkills: [...items].sort((a, b) => b.supplyCount - a.supplyCount),
            deficitSkills: [...items].sort((a, b) => b.deficit - a.deficit),
          })
        );
      }

      if (method === 'GET' && path === '/admin/reports') {
        const admin = requireAdmin(req, res);
        if (!admin) return;
        const status = urlObj.searchParams.get('status');
        const list = status ? state.reports.filter((r) => r.status === status) : state.reports;
        return res.end(envelope('Reports fetched', pageOf(list)));
      }

      if (method === 'POST' && path.match(/^\/admin\/reports\/\d+\/resolve$/)) {
        const admin = requireAdmin(req, res);
        if (!admin) return;
        const id = Number(path.split('/')[3]);
        const body = await readJsonBody();
        const rep = state.reports.find((r) => r.id === id);
        if (rep) {
          rep.status = body.resolutionAction === 'DISMISS' ? 'DISMISSED' : 'RESOLVED';
          rep.adminNotes = String(body.adminNotes || body.resolutionAction || '').slice(0, 500);
          state.auditLogs.unshift({
            id: state.auditLogs.length + 1,
            action: `REPORT_${rep.status}`,
            actorEmail: admin.email,
            targetType: 'REPORT',
            targetId: rep.id,
            details: rep.adminNotes,
            createdAt: new Date().toISOString(),
          });
        }
        return res.end(envelope('Report resolved', rep));
      }

      if (method === 'PATCH' && path.match(/^\/admin\/users\/\d+\/status$/)) {
        const admin = requireAdmin(req, res);
        if (!admin) return;
        const id = Number(path.split('/')[3]);
        const body = await readJsonBody();
        const target = state.users.find((u) => u.id === id);
        if (target) {
          target.active = Boolean(body.active);
          state.auditLogs.unshift({
            id: state.auditLogs.length + 1,
            action: target.active ? 'USER_ACTIVATED' : 'USER_SUSPENDED',
            actorEmail: admin.email,
            targetType: 'USER',
            targetId: target.id,
            details: `Updated active status for ${target.email} to ${target.active}`,
            createdAt: new Date().toISOString(),
          });
        }
        return res.end(envelope('User status updated', sanitizeUser(target)));
      }

      if (method === 'GET' && path === '/admin/audit-logs') {
        const admin = requireAdmin(req, res);
        if (!admin) return;
        return res.end(envelope('Audit logs fetched', pageOf(state.auditLogs)));
      }

      if (typeof next === 'function') return next();
      res.statusCode = 404;
      return res.end(envelope('Endpoint not found', null, false));
    };

    try {
      await runRoute();
      if (pendingPersistPromise) {
        await pendingPersistPromise;
      }
    } catch (err) {
      res.statusCode = 500;
      return res.end(envelope(err?.message || 'Internal server error', null, false));
    }
  };

  return handleRequest;
}

export function supabaseBackendPlugin(options = {}) {
  const apiHandler = createSupabaseApiHandler(options);
  return {
    name: 'skillsxchange-supabase-backend',
    configureServer(server) {
      server.middlewares.use(apiHandler);
    },
    configurePreviewServer(server) {
      server.middlewares.use(apiHandler);
    },
  };
}
