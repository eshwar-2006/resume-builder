'use client';

import { useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'resumeBuilderSavedResumes';
const TEMPLATE_OPTIONS = ['Modern', 'Classic', 'Creative'] as const;

type TemplateOption = (typeof TEMPLATE_OPTIONS)[number];

const ACTION_VERBS = [
  'managed',
  'developed',
  'led',
  'created',
  'designed',
  'executed',
  'improved',
  'launched',
  'built',
  'optimized',
  'directed',
  'implemented',
  'streamlined',
  'organized',
  'accelerated',
];

interface PersonalInfo {
  name: string;
  email: string;
  phone: string;
  address: string;
  summary: string;
  targetJobTitle: string;
  targetJobDescription: string;
}

interface Experience {
  title: string;
  company: string;
  start: string;
  end: string;
  description: string;
}

interface Education {
  degree: string;
  school: string;
  year: string;
}

interface Resume {
  personal: PersonalInfo;
  experience: Experience[];
  education: Education[];
  skills: string[];
}

interface SavedResume {
  name: string;
  resume: Resume;
}

const createFallbackBullets = (title: string) => [
  `Managed key responsibilities as a ${title} to drive measurable business outcomes.`,
  `Developed and executed structured plans to improve operational efficiency and stakeholder communication.`,
  `Led cross-functional collaboration and delivered timely project milestones with a professional focus.`,
];

const computeResumeStrength = (resume: Resume) => {
  const verbMatches = resume.experience.reduce((count, exp) => {
    const text = `${exp.title} ${exp.description}`.toLowerCase();
    return count + ACTION_VERBS.filter((verb) => text.includes(verb)).length;
  }, 0);

  const filledExperience = resume.experience.filter((exp) => exp.description.trim().length > 20).length;
  const skillCount = resume.skills.filter((skill) => skill.trim().length > 0).length;

  const score = Math.min(
    100,
    20 + Math.min(40, verbMatches * 8) + Math.min(20, filledExperience * 5) + Math.min(20, skillCount * 3),
  );

  return score;
};

const extractKeywords = (text: string) => {
  return Array.from(
    new Set(
      text
        .toLowerCase()
        .replace(/[.,/#!$%^&*;:{}=_`~()\[\]\"']/g, ' ')
        .split(/\s+/)
        .filter((word) => word.length > 3 && !['with', 'that', 'this', 'your', 'have', 'will', 'from', 'using', 'using'].includes(word)),
    ),
  );
};

const evaluateJobDescription = (resume: Resume, jobDescription: string) => {
  const resumeText = [
    resume.personal.summary,
    resume.personal.name,
    resume.personal.address,
    resume.personal.email,
    resume.personal.phone,
    ...resume.experience.map((exp) => `${exp.title} ${exp.company} ${exp.description}`),
    ...resume.education.map((edu) => `${edu.degree} ${edu.school} ${edu.year}`),
    ...resume.skills,
  ]
    .join(' ')
    .toLowerCase();

  const jdKeywords = extractKeywords(jobDescription);
  const matches = jdKeywords.filter((keyword) => resumeText.includes(keyword));
  const missing = jdKeywords.filter((keyword) => !resumeText.includes(keyword));

  return { matches, missing, total: jdKeywords.length };
};

const computeAtsScore = (resume: Resume, template: TemplateOption) => {
  const summaryPoints = resume.personal.summary.trim().length > 20 ? 10 : 0;
  const skillsPoints = Math.min(10, (resume.skills.filter((skill) => skill.trim().length > 0).length / 3) * 10);
  const experiencePoints = resume.experience.length >= 2 ? 20 : resume.experience.length * 10;
  const verbCount = resume.experience.reduce((count, exp) => {
    const text = `${exp.title} ${exp.description}`.toLowerCase();
    return count + ACTION_VERBS.filter((verb) => text.includes(verb)).length;
  }, 0);
  const verbPoints = Math.min(20, verbCount * 4);
  const completionPoints = Math.min(40, Math.round((summaryPoints + skillsPoints + experiencePoints + verbPoints) * 0.5));

  const templateBonus = template === 'Modern' ? 10 : template === 'Classic' ? 5 : 15;

  return Math.round(summaryPoints + skillsPoints + experiencePoints + verbPoints + completionPoints + templateBonus);
};

const getTemplateClasses = (template: TemplateOption) => {
  switch (template) {
    case 'Classic':
      return 'bg-white text-slate-950 border border-slate-200 shadow-xl shadow-slate-200/30';
    case 'Creative':
      return 'bg-white text-slate-950 ring-2 ring-blue-300/20 shadow-2xl shadow-blue-500/10';
    default:
      return 'bg-white text-slate-950 shadow-2xl shadow-black/10';
  }
};

type JobSector = 'Private' | 'Government';

interface JobListing {
  title: string;
  employer: string;
  location: string;
  description: string;
  sector: JobSector;
}

const JOB_SECTORS = ['Private', 'Government'] as const;

const AVAILABLE_JOBS: JobListing[] = [
  {
    title: 'Senior Software Engineer',
    employer: 'Atlas Tech Solutions',
    location: 'Bengaluru, Karnataka',
    description: 'Design scalable web platforms, lead cloud migration projects, and collaborate with product teams to execute agile delivery.',
    sector: 'Private',
  },
  {
    title: 'Product Manager',
    employer: 'Nexa Innovations',
    location: 'Hyderabad, Telangana',
    description: 'Drive product strategy, coordinate cross-functional squads, and deliver customer-focused software releases.',
    sector: 'Private',
  },
  {
    title: 'Data Analyst',
    employer: 'Greenfield Finance',
    location: 'Chennai, Tamil Nadu',
    description: 'Analyze business data, build reporting dashboards, and support decision-making with actionable insights.',
    sector: 'Private',
  },
  {
    title: 'Administrative Officer',
    employer: 'State Government Office',
    location: 'Bengaluru, Karnataka',
    description: 'Support office administration, manage public records, and ensure effective communication across departments.',
    sector: 'Government',
  },
  {
    title: 'Junior Engineer',
    employer: 'Public Works Department',
    location: 'Chennai, Tamil Nadu',
    description: 'Assist in project planning, support field inspections, and contribute to infrastructure quality checks.',
    sector: 'Government',
  },
  {
    title: 'Finance Assistant',
    employer: 'Urban Development Authority',
    location: 'Mumbai, Maharashtra',
    description: 'Handle budget tracking, process expense reports, and help prepare financial summaries for review.',
    sector: 'Government',
  },
];

const highlightJobDescription = (jobDescription: string, matches: string[]) => {
  const tokens = jobDescription.split(/(\s+)/);
  const matchSet = new Set(matches.map((term) => term.toLowerCase()));

  return tokens.map((token, index) => {
    const cleaned = token.toLowerCase().replace(/[^a-z0-9]/g, '');
    const isMatch = cleaned && matchSet.has(cleaned);
    if (!cleaned) return token;
    return isMatch ? (
      <span key={index} className="text-emerald-500 font-semibold">
        {token}
      </span>
    ) : (
      <span key={index}>{token}</span>
    );
  });
};

const calculateJobMatchScore = (job: JobListing, resume: Resume) => {
  let score = 0;

  // Target job title match
  if (resume.personal.targetJobTitle && job.title.toLowerCase().includes(resume.personal.targetJobTitle.toLowerCase())) {
    score += 20;
  }

  // Skills match
  const resumeSkills = resume.skills.map(skill => skill.toLowerCase());
  const jobText = `${job.title} ${job.description}`.toLowerCase();
  const skillMatches = resumeSkills.filter(skill => jobText.includes(skill)).length;
  score += skillMatches * 5;

  // Experience keywords match
  const resumeText = [
    resume.personal.summary,
    ...resume.experience.map(exp => `${exp.title} ${exp.description}`),
  ].join(' ').toLowerCase();

  const jobKeywords = extractKeywords(jobText);
  const keywordMatches = jobKeywords.filter(keyword => resumeText.includes(keyword)).length;
  score += keywordMatches * 2;

  // Sector preference (if target job description mentions sector)
  const targetDesc = resume.personal.targetJobDescription.toLowerCase();
  if (targetDesc.includes('government') && job.sector === 'Government') {
    score += 10;
  } else if (targetDesc.includes('private') && job.sector === 'Private') {
    score += 10;
  }

  return score;
};

export default function Home() {
  const [resume, setResume] = useState<Resume>({
    personal: { name: '', email: '', phone: '', address: '', summary: '', targetJobTitle: '', targetJobDescription: '' },
    experience: [],
    education: [],
    skills: [],
  });
  const [jobDescription, setJobDescription] = useState('');
  const [template, setTemplate] = useState<TemplateOption>('Modern');
  const [selectedSector, setSelectedSector] = useState<JobSector>('Private');
  const [loadingBulletIndex, setLoadingBulletIndex] = useState<number | null>(null);
  const [polishLoadingIndex, setPolishLoadingIndex] = useState<number | null>(null);
  const [aiStatus, setAiStatus] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [downloadLoading, setDownloadLoading] = useState(false);
  const [saveName, setSaveName] = useState('');
  const [savedResumes, setSavedResumes] = useState<SavedResume[]>([]);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        setSavedResumes(JSON.parse(stored));
      }
    } catch (error) {
      console.warn('Failed to load saved resumes', error);
    }
  }, []);

  useEffect(() => {
    const loggedIn = window.localStorage.getItem('loggedIn');
    if (loggedIn === 'true') {
      setIsLoggedIn(true);
    }
  }, []);

  const persistSavedResumes = (items: SavedResume[]) => {
    setSavedResumes(items);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (error) {
      console.warn('Failed to persist saved resumes', error);
    }
  };

  const atsScore = useMemo(() => computeAtsScore(resume, template), [resume, template]);
  const jdEvaluation = useMemo(() => evaluateJobDescription(resume, jobDescription), [resume, jobDescription]);
  const availableJobs = useMemo(() => {
    const sectorFiltered = AVAILABLE_JOBS.filter((job) => job.sector === selectedSector);
    return sectorFiltered
      .map((job) => ({ ...job, matchScore: calculateJobMatchScore(job, resume) }))
      .sort((a, b) => b.matchScore - a.matchScore)
      .slice(0, 6); // Show top 6 matches
  }, [selectedSector, resume]);

  const applyJobListing = (job: JobListing) => {
    updatePersonal('targetJobTitle', job.title);
    updatePersonal('targetJobDescription', `${job.employer}, ${job.location}
${job.description}`);
    setAiStatus(`Loaded an ${job.sector.toLowerCase()} job listing: ${job.title}`);
    window.setTimeout(() => setAiStatus(null), 3000);
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (loginUsername === 'admin' && loginPassword === 'password') {
      setIsLoggedIn(true);
      window.localStorage.setItem('loggedIn', 'true');
    } else {
      alert('Invalid credentials');
    }
  };

  const saveCurrentResume = () => {
    const name = saveName.trim() || `Resume ${savedResumes.length + 1}`;
    const next = savedResumes.filter((item) => item.name !== name);
    persistSavedResumes([{ name, resume }, ...next]);
    setSaveName('');
    setSaveStatus(`Saved as "${name}"`);
    window.setTimeout(() => setSaveStatus(null), 3000);
  };

  const loadSavedResume = (saved: SavedResume) => {
    setResume(saved.resume);
    setAiStatus(null);
    setSaveStatus(`Loaded "${saved.name}"`);
    window.setTimeout(() => setSaveStatus(null), 3000);
  };

  const deleteSavedResume = (name: string) => {
    const next = savedResumes.filter((item) => item.name !== name);
    persistSavedResumes(next);
    setSaveStatus(`Deleted "${name}"`);
    window.setTimeout(() => setSaveStatus(null), 3000);
  };

  const resumeStrengthScore = useMemo(() => computeResumeStrength(resume), [resume]);

  const updatePersonal = (field: keyof PersonalInfo, value: string) => {
    setResume((prev) => ({
      ...prev,
      personal: { ...prev.personal, [field]: value },
    }));
  };

  const addExperience = () => {
    setResume((prev) => ({
      ...prev,
      experience: [...prev.experience, { title: '', company: '', start: '', end: '', description: '' }],
    }));
  };

  const updateExperience = (index: number, field: keyof Experience, value: string) => {
    setResume((prev) => ({
      ...prev,
      experience: prev.experience.map((exp, i) => (i === index ? { ...exp, [field]: value } : exp)),
    }));
  };

  const addEducation = () => {
    setResume((prev) => ({
      ...prev,
      education: [...prev.education, { degree: '', school: '', year: '' }],
    }));
  };

  const updateEducation = (index: number, field: keyof Education, value: string) => {
    setResume((prev) => ({
      ...prev,
      education: prev.education.map((edu, i) => (i === index ? { ...edu, [field]: value } : edu)),
    }));
  };

  const addSkill = () => {
    setResume((prev) => ({
      ...prev,
      skills: [...prev.skills, ''],
    }));
  };

  const updateSkill = (index: number, value: string) => {
    setResume((prev) => ({
      ...prev,
      skills: prev.skills.map((skill, i) => (i === index ? value : skill)),
    }));
  };

  const generateAiBullets = async (index: number) => {
    setAiStatus(null);
    const experience = resume.experience[index];

    if (!experience?.title.trim()) {
      setAiStatus('Enter a job title first to generate relevant bullet points.');
      return;
    }

    setLoadingBulletIndex(index);

    try {
      const response = await fetch('/api/generate-bullets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: experience.title }),
      });

      const data = await response.json();

      const bullets: string[] = Array.isArray(data.bullets) && data.bullets.length > 0
        ? data.bullets
        : createFallbackBullets(experience.title);

      const description = bullets.map((line: string) => (line.startsWith('-') ? line : `- ${line}`)).join('\n');
      updateExperience(index, 'description', description);
      setAiStatus(null);
    } catch (error) {
      setAiStatus('Unable to reach AI service. Using fallback bullet points.');
      updateExperience(index, 'description', createFallbackBullets(experience.title).join('\n'));
    } finally {
      setLoadingBulletIndex(null);
    }
  };

  const polishBullet = async (index: number) => {
    const experience = resume.experience[index];
    if (!experience.description.trim()) {
      setAiStatus('Write a bullet point first to polish it.');
      return;
    }

    setAiStatus(null);
    setPolishLoadingIndex(index);

    try {
      const response = await fetch('/api/polish-bullet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: experience.description }),
      });

      const data = await response.json();
      const polished = typeof data.bullet === 'string' && data.bullet.trim().length > 0
        ? data.bullet.trim()
        : experience.description;

      updateExperience(index, 'description', polished);
      setAiStatus(null);
    } catch (error) {
      setAiStatus('AI polish failed. Please try again.');
    } finally {
      setPolishLoadingIndex(null);
    }
  };

  const downloadPdf = async () => {
    setDownloadLoading(true);
    try {
      const response = await fetch('/api/download-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resume }),
      });

      if (!response.ok) {
        throw new Error('PDF generation failed');
      }

      const blob = await response.blob();
      const 
      
      url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'resume.pdf';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      setAiStatus('Could not generate the PDF. Try again.');
    } finally {
      setDownloadLoading(false);
    }
  };

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-6 text-slate-100">
        <div className="w-full max-w-md">
          <div className="rounded-3xl border border-slate-800 bg-black/90 p-8 shadow-xl shadow-black/20">
            <h1 className="text-2xl font-semibold text-center mb-6">Resume Builder Login</h1>
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-sm text-slate-300 mb-2">Username</label>
                <input
                  type="text"
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  className="w-full rounded-3xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                  placeholder="Enter username"
                />
              </div>
              <div>
                <label className="block text-sm text-slate-300 mb-2">Password</label>
                <input
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full rounded-3xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                  placeholder="Enter password"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-3xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-500"
              >
                Login
              </button>
            </form>
            <p className="text-xs text-slate-500 mt-4 text-center">Demo: admin / password</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black p-6 text-slate-100">
      <div className="mx-auto max-w-7xl space-y-8">
        <header className="flex flex-col gap-4 rounded-3xl border border-slate-800 bg-black/90 p-6 shadow-xl shadow-black/20 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-slate-400">Resume Builder</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white">Clean, scalable resume workflow</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
              Build a scanner-friendly resume with AI-assisted experience bullets, a strength score, and selectable PDF export.
            </p>
          </div>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-end">
            <div className="inline-flex items-center gap-3 rounded-3xl bg-slate-800 px-4 py-3 text-sm text-slate-200 shadow-inner shadow-black/20">
              <div>
                <span className="block text-[10px] uppercase tracking-[0.3em] text-slate-500">ATS score</span>
                <span className="mt-1 block text-xl font-semibold text-white">{atsScore}</span>
              </div>
              <div className="h-14 w-14 rounded-full bg-black p-2">
                <svg viewBox="0 0 36 36" className="h-full w-full">
                  <path
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="#1e293b"
                    strokeWidth="3"
                  />
                  <path
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831"
                    fill="none"
                    stroke="#22c55e"
                    strokeWidth="3"
                    strokeDasharray={`${atsScore}, 100`}
                    strokeLinecap="round"
                  />
                </svg>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-3xl bg-slate-800 px-4 py-3 text-sm text-slate-200 shadow-inner shadow-black/20">
              <span className="text-slate-400">Template:</span>
              {TEMPLATE_OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setTemplate(option)}
                  className={`rounded-full px-3 py-2 text-xs font-semibold transition ${template === option ? 'bg-blue-600 text-white' : 'bg-slate-900 text-slate-300 hover:bg-slate-700'}`}
                >
                  {option}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={downloadPdf}
              disabled={downloadLoading}
              className="inline-flex items-center justify-center rounded-3xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:bg-slate-700"
            >
              {downloadLoading ? 'Generating PDF…' : 'Download PDF'}
            </button>
          </div>
        </header>

        <div className="grid gap-8 xl:grid-cols-[1.1fr_0.9fr]">
          <section className="space-y-8 rounded-3xl border border-slate-800 bg-black/95 p-6 shadow-lg shadow-black/20">
            <div className="space-y-4">
              <div className="rounded-3xl bg-slate-900/80 p-5">
                <h2 className="text-lg font-semibold text-white">Personal Information</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {(['name', 'email', 'phone', 'address'] as Array<keyof PersonalInfo>).map((field) => (
                    <label key={field} className="block text-sm text-slate-300">
                      <span className="mb-2 block text-xs uppercase tracking-[0.2em] text-slate-500">{field === 'name' ? 'Full name' : field.charAt(0).toUpperCase() + field.slice(1)}</span>
                      <input
                        value={resume.personal[field]}
                        onChange={(event) => updatePersonal(field, event.target.value)}
                        className="w-full rounded-3xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                        placeholder={field === 'name' ? 'Alex Johnson' : field === 'email' ? 'alex@example.com' : field === 'phone' ? '(123) 456-7890' : 'City, State'}
                      />
                    </label>
                  ))}
                </div>
                <label className="block text-sm text-slate-300">
                  <span className="mb-2 block text-xs uppercase tracking-[0.2em] text-slate-500">Professional summary</span>
                  <textarea
                    value={resume.personal.summary}
                    onChange={(event) => updatePersonal('summary', event.target.value)}
                    className="min-h-[120px] w-full rounded-3xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                    placeholder="Write a concise professional summary that highlights your strengths and career focus."
                  />
                </label>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <label className="block text-sm text-slate-300">
                    <span className="mb-2 block text-xs uppercase tracking-[0.2em] text-slate-500">Target job title</span>
                    <input
                      value={resume.personal.targetJobTitle}
                      onChange={(event) => updatePersonal('targetJobTitle', event.target.value)}
                      className="w-full rounded-3xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                      placeholder="e.g. Senior Software Engineer"
                    />
                  </label>
                  <label className="block text-sm text-slate-300">
                    <span className="mb-2 block text-xs uppercase tracking-[0.2em] text-slate-500">Target job description</span>
                    <textarea
                      value={resume.personal.targetJobDescription}
                      onChange={(event) => updatePersonal('targetJobDescription', event.target.value)}
                      className="min-h-[80px] w-full rounded-3xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                      placeholder="Brief description of the target role..."
                    />
                  </label>
                </div>
              </div>
            </div>
            <div className="rounded-3xl bg-slate-900/80 p-5">
              <h2 className="text-lg font-semibold text-white">Job description matcher</h2>
              <p className="mt-1 text-sm text-slate-400">Paste a job description and match your resume keywords to it.</p>
              <label className="mt-4 block text-sm text-slate-300">
                <textarea
                  value={jobDescription}
                  onChange={(event) => setJobDescription(event.target.value)}
                  className="min-h-[160px] w-full rounded-3xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                  placeholder="Paste job description text here..."
                />
              </label>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="rounded-full bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-300">Matched: {jdEvaluation.matches.length}</span>
                <span className="rounded-full bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-300">Missing: {jdEvaluation.missing.length}</span>
                <span className="rounded-full bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-300">Keywords: {jdEvaluation.total}</span>
              </div>
              <div className="mt-4 rounded-3xl border border-slate-700 bg-slate-900 p-4 text-sm text-slate-200">
                <p className="mb-3 text-xs uppercase tracking-[0.2em] text-slate-500">Keyword highlight</p>
                <div className="whitespace-pre-wrap break-words text-sm leading-6">
                  {highlightJobDescription(jobDescription, jdEvaluation.matches)}
                </div>
              </div>
              {jdEvaluation.missing.length > 0 && (
                <div className="mt-4 rounded-3xl border border-rose-500/20 bg-rose-500/5 p-4 text-sm text-rose-200">
                  Missing keywords: {jdEvaluation.missing.slice(0, 12).join(', ')}
                </div>
              )}
            </div>

            <div className="space-y-6">
              <div className="rounded-3xl bg-slate-900/80 p-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-semibold text-white">Experience</h2>
                    <p className="mt-1 text-sm text-slate-400">Auto-generate ATS-friendly bullet points from job titles.</p>
                  </div>
                  <button
                    onClick={addExperience}
                    className="rounded-full bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-100 transition hover:bg-slate-700"
                  >
                    Add role
                  </button>
                </div>

                <div className="mt-6 space-y-5">
                  {resume.experience.map((experience, index) => (
                    <div key={index} className="space-y-4 rounded-3xl border border-slate-700 bg-slate-900 p-4">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <label className="block text-sm text-slate-300">
                          <span className="mb-2 block text-xs uppercase tracking-[0.2em] text-slate-500">Job title</span>
                          <input
                            value={experience.title}
                            onChange={(event) => updateExperience(index, 'title', event.target.value)}
                            className="w-full rounded-3xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                          />
                        </label>
                        <label className="block text-sm text-slate-300">
                          <span className="mb-2 block text-xs uppercase tracking-[0.2em] text-slate-500">Company</span>
                          <input
                            value={experience.company}
                            onChange={(event) => updateExperience(index, 'company', event.target.value)}
                            className="w-full rounded-3xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                          />
                        </label>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <label className="block text-sm text-slate-300">
                          <span className="mb-2 block text-xs uppercase tracking-[0.2em] text-slate-500">Start date</span>
                          <input
                            value={experience.start}
                            onChange={(event) => updateExperience(index, 'start', event.target.value)}
                            className="w-full rounded-3xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                            placeholder="Jun 2022"
                          />
                        </label>
                        <label className="block text-sm text-slate-300">
                          <span className="mb-2 block text-xs uppercase tracking-[0.2em] text-slate-500">End date</span>
                          <input
                            value={experience.end}
                            onChange={(event) => updateExperience(index, 'end', event.target.value)}
                            className="w-full rounded-3xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                            placeholder="Present"
                          />
                        </label>
                      </div>

                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <label className="block w-full text-sm text-slate-300">
                          <span className="mb-2 block text-xs uppercase tracking-[0.2em] text-slate-500">Description</span>
                          <textarea
                            value={experience.description}
                            onChange={(event) => updateExperience(index, 'description', event.target.value)}
                            className="min-h-[120px] w-full rounded-3xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                            placeholder="- Developed a customer-facing dashboard..."
                          />
                        </label>
                        <div className="flex flex-col gap-3 sm:items-end">
                          <button
                            type="button"
                            onClick={() => generateAiBullets(index)}
                            disabled={loadingBulletIndex === index}
                            className="h-fit rounded-full bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:bg-slate-700"
                          >
                            {loadingBulletIndex === index ? 'Generating…' : 'Auto-generate with AI'}
                          </button>
                          <button
                            type="button"
                            onClick={() => polishBullet(index)}
                            disabled={polishLoadingIndex === index}
                            className="h-fit rounded-full border border-slate-600 bg-slate-800 px-4 py-3 text-sm font-semibold text-slate-200 transition hover:border-blue-500 hover:text-white disabled:cursor-not-allowed disabled:border-slate-700 disabled:text-slate-500"
                          >
                            {polishLoadingIndex === index ? 'Polishing…' : '✨ Polish with AI'}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                {aiStatus ? <p className="mt-3 text-sm text-rose-300">{aiStatus}</p> : null}
              </div>

              <div className="rounded-3xl bg-slate-950/80 p-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-semibold text-white">Education</h2>
                    <p className="mt-1 text-sm text-slate-400">One clean education entry per school or certification.</p>
                  </div>
                  <button
                    onClick={addEducation}
                    className="rounded-full bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-100 transition hover:bg-slate-700"
                  >
                    Add school
                  </button>
                </div>

                <div className="mt-6 space-y-5">
                  {resume.education.map((education, index) => (
                    <div key={index} className="grid gap-4 sm:grid-cols-3">
                      <label className="block text-sm text-slate-300">
                        <span className="mb-2 block text-xs uppercase tracking-[0.2em] text-slate-500">Degree</span>
                        <input
                          value={education.degree}
                          onChange={(event) => updateEducation(index, 'degree', event.target.value)}
                          className="w-full rounded-3xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                        />
                      </label>
                      <label className="block text-sm text-slate-300">
                        <span className="mb-2 block text-xs uppercase tracking-[0.2em] text-slate-500">School</span>
                        <input
                          value={education.school}
                          onChange={(event) => updateEducation(index, 'school', event.target.value)}
                          className="w-full rounded-3xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                        />
                      </label>
                      <label className="block text-sm text-slate-300">
                        <span className="mb-2 block text-xs uppercase tracking-[0.2em] text-slate-500">Year</span>
                        <input
                          value={education.year}
                          onChange={(event) => updateEducation(index, 'year', event.target.value)}
                          className="w-full rounded-3xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                        />
                      </label>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-3xl bg-slate-950/80 p-5">
                <h2 className="text-lg font-semibold text-white">Skills</h2>
                <p className="mt-1 text-sm text-slate-400">Add concise skills that match your target roles.</p>
                <div className="mt-4 space-y-3">
                  {resume.skills.map((skill, index) => (
                    <input
                      key={index}
                      value={skill}
                      onChange={(event) => updateSkill(index, event.target.value)}
                      className="w-full rounded-3xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                      placeholder="Product management, React, stakeholder communication"
                    />
                  ))}
                  <button
                    onClick={addSkill}
                    className="rounded-full bg-slate-800 px-4 py-3 text-sm font-semibold text-slate-100 transition hover:bg-slate-700"
                  >
                    Add skill
                  </button>
                </div>
              </div>
            </div>
          </section>

          <aside className={`rounded-3xl p-6 ${getTemplateClasses(template)}`}>
            <div className="space-y-6">
              <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="text-lg font-semibold">Save / Load resumes</h2>
                    <p className="mt-1 text-sm text-slate-600">Save drafts locally and reload them as needed.</p>
                  </div>
                  <button
                    type="button"
                    onClick={saveCurrentResume}
                    className="rounded-full bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-500"
                  >
                    Save current
                  </button>
                </div>
                <div className="mt-5 space-y-3">
                  <input
                    value={saveName}
                    onChange={(event) => setSaveName(event.target.value)}
                    className="w-full rounded-3xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                    placeholder="Name this resume"
                  />
                  {saveStatus ? <p className="text-sm text-emerald-700">{saveStatus}</p> : null}
                </div>
                <div className="mt-5 space-y-3">
                  {savedResumes.length === 0 ? (
                    <p className="text-sm text-slate-600">No saved resumes yet.</p>
                  ) : (
                    savedResumes.map((item) => (
                      <div key={item.name} className="flex items-center justify-between gap-3 rounded-3xl border border-slate-200 bg-slate-100 p-3">
                        <div>
                          <p className="text-sm font-medium text-slate-900">{item.name}</p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => loadSavedResume(item)}
                            className="rounded-full bg-slate-800 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-700"
                          >
                            Load
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteSavedResume(item.name)}
                            className="rounded-full bg-rose-500 px-3 py-2 text-xs font-semibold text-white transition hover:bg-rose-400"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">Available jobs</h3>
                    <p className="mt-1 text-sm text-slate-600">Explore private or government vacancies and autofill your target role.</p>
                  </div>
                  <div className="inline-flex rounded-full border border-slate-300 bg-white/90 p-1 text-xs font-semibold text-slate-700">
                    {JOB_SECTORS.map((sector) => (
                      <button
                        key={sector}
                        type="button"
                        onClick={() => setSelectedSector(sector)}
                        className={`rounded-full px-3 py-1 transition ${selectedSector === sector ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'}`}
                      >
                        {sector}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="mt-5 space-y-4">
                  {availableJobs.map((job) => (
                    <div key={job.title} className="rounded-3xl border border-slate-200 bg-white p-4 text-slate-900 shadow-sm">
                      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="text-sm font-semibold">{job.title}</p>
                          <p className="text-xs text-slate-500">{job.employer} • {job.location}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-xs text-slate-400">Match:</span>
                            <div className="flex items-center gap-1">
                              <div className="w-16 h-2 bg-slate-200 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-green-500 transition-all"
                                  style={{ width: `${Math.min(100, (job.matchScore / 50) * 100)}%` }}
                                ></div>
                              </div>
                              <span className="text-xs font-medium text-slate-600">{job.matchScore}</span>
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => applyJobListing(job)}
                          className="rounded-full bg-blue-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-500"
                        >
                          Use this job
                        </button>
                      </div>
                      <p className="mt-3 text-xs leading-5 text-slate-600">{job.description}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                <h3 className="text-base font-semibold text-slate-900">Contact</h3>
                <p className="mt-3 text-sm leading-6 text-slate-700">{resume.personal.name || 'Your Name'}</p>
                {resume.personal.email && <p className="text-sm leading-6 text-slate-700">{resume.personal.email}</p>}
                {resume.personal.phone && <p className="text-sm leading-6 text-slate-700">{resume.personal.phone}</p>}
                {resume.personal.address && <p className="text-sm leading-6 text-slate-700">{resume.personal.address}</p>}
                {resume.personal.summary && (
                  <div className="mt-4 rounded-3xl bg-white/90 p-4 text-sm leading-6 text-slate-700 shadow-sm">
                    <p className="font-semibold text-slate-900">Summary</p>
                    <p className="mt-2 whitespace-pre-line">{resume.personal.summary}</p>
                  </div>
                )}
              </div>

              <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                <h3 className="text-base font-semibold text-slate-900">Experience preview</h3>
                <div className="mt-4 space-y-4 text-sm leading-6 text-slate-700">
                  {resume.experience.length === 0 ? (
                    <p>Add one role and generate bullet points to see the preview.</p>
                  ) : (
                    resume.experience.map((experience, index) => (
                      <div key={index}>
                        <p className="font-semibold text-slate-900">{experience.title || 'Job Title'} at {experience.company || 'Company'}</p>
                        <p className="text-slate-500">{experience.start} — {experience.end}</p>
                        <div className="whitespace-pre-line text-slate-700">{experience.description || '- Add a concise summary for this role.'}</div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                <h3 className="text-base font-semibold text-slate-900">Education & skills</h3>
                <div className="mt-4 space-y-4 text-sm leading-6 text-slate-700">
                  {resume.education.length === 0 ? (
                    <p>Add one or more education entries.</p>
                  ) : (
                    resume.education.map((education, index) => (
                      <div key={index}>
                        <p className="font-semibold text-slate-900">{education.degree || 'Degree'}</p>
                        <p>{education.school || 'School'}, {education.year || 'Year'}</p>
                      </div>
                    ))
                  )}
                </div>
                {resume.skills.length > 0 && (
                  <div className="mt-4">
                    <h4 className="text-sm font-semibold text-slate-900">Skills</h4>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {resume.skills.filter(Boolean).map((skill, index) => (
                        <span key={index} className="rounded-full bg-slate-200 px-3 py-1 text-xs font-medium text-slate-700">{skill}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
