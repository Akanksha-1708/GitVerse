"use client";

import { useState, useRef, useEffect } from "react";
import { DeveloperAnalytics } from "@/types";
import {
  Search, Star, BookOpen, ExternalLink, Zap, ShieldCheck,
  Sparkles, FileText, ShieldAlert, MessageSquare, BrainCircuit,
  Copy, Check, Send, Award, AlertTriangle, PlusCircle, Trash2
} from "lucide-react";
import Link from "next/link";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

type TabType = "overview" | "persona" | "bullets" | "audit" | "chat" | "interview";

interface PersonaData {
  archetype: string;
  superpower: string;
  growth_areas?: string[];
  mermaid_diagram?: string;
}

interface AuditData {
  health_score: number;
  summary: string;
  code_smells?: string[];
  security_checklist?: { check: string; passed: boolean }[];
  suggested_readme?: string;
}

interface InterviewQuestion {
  question: string;
  project: string;
  hint: string;
}

interface AnswerEvaluation {
  score: number;
  strengths: string;
  improvement_tip: string;
}

export default function HomePage() {
  const [username, setUsername] = useState("");
  const [data, setData] = useState<DeveloperAnalytics | null>(null);
  const [loading, setLoading] = useState(false);
  const [latency, setLatency] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>("overview");

  // AI Feature States
  const [persona, setPersona] = useState<PersonaData | null>(null);
  const [bullets, setBullets] = useState<string[]>([]);
  const [selectedRepo, setSelectedRepo] = useState<string>("");
  const [auditData, setAuditData] = useState<AuditData | null>(null);
  const [chatQuery, setChatQuery] = useState("");
  const [chatMessages, setChatMessages] = useState<{ sender: string; text: string }[]>([]);
  const [interviewQuestions, setInterviewQuestions] = useState<InterviewQuestion[]>([]);
  const [userAnswers, setUserAnswers] = useState<Record<number, string>>({});
  const [evaluations, setEvaluations] = useState<Record<number, AnswerEvaluation>>({});
  const [aiLoading, setAiLoading] = useState(false);
  const [evaluatingIdx, setEvaluatingIdx] = useState<number | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
    const [interviewRepo, setInterviewRepo] = useState<string>("ALL");
  const [loadingMoreQuestions, setLoadingMoreQuestions] = useState(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Auto-scroll chat to bottom like ChatGPT whenever messages or loading changes
  useEffect(() => {
    if (activeTab === "chat") {
      chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [chatMessages, aiLoading, activeTab]);
  
  const fetchProfile = async () => {
    const cleanUser = username.trim();
    if (!cleanUser) return;

    setLoading(true);
    setError(null);
    // Reset old AI states before loading new profile
    setPersona(null);
    setBullets([]);
    setAuditData(null);
    setChatMessages([]);
    setInterviewRepo("ALL");
    setInterviewQuestions([]);
    setUserAnswers({});
    setEvaluations({});

    const start = performance.now();

    try {
      const res = await fetch(`${API_BASE}/api/developer/${encodeURIComponent(cleanUser)}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.detail || "User not found");

      const elapsed = (performance.now() - start).toFixed(1);
      setLatency(elapsed);
      setData(json.data);
      setActiveTab("overview");

      const topRepo = json.data.top_repositories?.[0];
      if (topRepo) {
        setSelectedRepo(topRepo.name);
        // Pre-fetch bullets & audit so tabs are never blank
        generateBullets(topRepo.name, topRepo.description || "", topRepo.language || "TypeScript", false);
        auditRepo(topRepo, false);
      }

      loadPersona(cleanUser);
      loadInterviewPrep(cleanUser);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to fetch profile");
    } finally {
      setLoading(false);
    }
  };

  const loadPersona = async (user: string) => {
    try {
      const res = await fetch(`${API_BASE}/api/ai/persona/${encodeURIComponent(user)}`);
      const json = await res.json();
      if (json.success) setPersona(json.persona);
    } catch {}
  };

  const generateBullets = async (repoName: string, desc: string, lang: string, switchTab = true) => {
    setSelectedRepo(repoName);
    setAiLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/ai/resume-bullets`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ repo_name: repoName, description: desc || "", language: lang || "TypeScript" }),
      });
      const json = await res.json();
      if (json.success) {
        setBullets(json.bullets);
        if (switchTab) setActiveTab("bullets");
      }
    } catch {} finally {
      setAiLoading(false);
    }
  };

  const auditRepo = async (
    repo: { name: string; description: string | null; language: string | null; stars: number; forks: number },
    switchTab = true
  ) => {
    setSelectedRepo(repo.name);
    setAiLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/ai/repo-audit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          repo_name: repo.name,
          description: repo.description || "",
          language: repo.language || "TypeScript",
          stars: repo.stars,
          forks: repo.forks,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setAuditData(json.audit);
        if (switchTab) setActiveTab("audit");
      }
    } catch {} finally {
      setAiLoading(false);
    }
  };

  const sendChatMessage = async (customQuery?: string) => {
    const query = (customQuery ?? chatQuery).trim();
    if (!query || !data) return;

    const historySnapshot = chatMessages.slice(-10);
    if (!customQuery) setChatQuery("");
    setChatMessages((prev) => [...prev, { sender: "You", text: query }]);
    setAiLoading(true);

    try {
      const res = await fetch(`${API_BASE}/api/ai/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: data.username,
          query,
          history: historySnapshot,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setChatMessages((prev) => [...prev, { sender: "GitVerse AI", text: json.reply }]);
      } else {
        setChatMessages((prev) => [...prev, { sender: "GitVerse AI", text: "Error generating reply." }]);
      }
    } catch {
      setChatMessages((prev) => [...prev, { sender: "GitVerse AI", text: "Unable to reach backend right now." }]);
    } finally {
      setAiLoading(false);
    }
  };

  const loadInterviewPrep = async (
    user: string,
    repoName: string = "ALL",
    append: boolean = false
  ) => {
    if (append) {
      setLoadingMoreQuestions(true);
    } else {
      setInterviewRepo(repoName);
      setInterviewQuestions([]);
      setUserAnswers({});
      setEvaluations({});
    }

    try {
      const excludeQuestions = append ? interviewQuestions.map((q) => q.question) : [];
      const res = await fetch(`${API_BASE}/api/ai/interview-prep`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: user,
          repo_name: repoName === "ALL" ? null : repoName,
          exclude_questions: excludeQuestions,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setInterviewQuestions((prev) => (append ? [...prev, ...json.questions] : json.questions));
      }
    } catch {} finally {
      setLoadingMoreQuestions(false);
    }
  };

  const submitAnswer = async (index: number, question: string, project: string) => {
    const answer = userAnswers[index];
    if (!answer || !answer.trim()) return;

    setEvaluatingIdx(index);
    try {
      const res = await fetch(`${API_BASE}/api/ai/evaluate-answer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, user_answer: answer, project }),
      });
      const json = await res.json();
      if (json.success) {
        setEvaluations((prev) => ({ ...prev, [index]: json.evaluation }));
      }
    } catch {} finally {
      setEvaluatingIdx(null);
    }
  };

  const copyText = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  return (
    <main className="max-w-6xl mx-auto px-4 py-10">
      {/* Header */}
      <div className="text-center mb-8">
        <h1 className="text-5xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
          GitVerse 2.0
        </h1>
        <p className="text-gray-400 mt-2 text-base">
          AI-Powered Developer Intelligence &amp; Portfolio Platform
        </p>
      </div>

      {/* Search Input */}
      <div className="max-w-xl mx-auto flex gap-2 mb-8">
        <div className="relative flex-1">
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && fetchProfile()}
            placeholder="Enter GitHub username (e.g. Akanksha-1708)..."
            className="w-full bg-[#161626] border border-[#2d2d48] rounded-xl px-4 py-3 pl-11 text-white focus:outline-none focus:border-indigo-500 transition text-sm"
          />
          <Search className="absolute left-3.5 top-3.5 text-gray-500 w-4 h-4" />
        </div>
        <button
          onClick={fetchProfile}
          disabled={loading}
          className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-6 py-3 rounded-xl transition text-sm disabled:opacity-50"
        >
          {loading ? "Analyzing..." : "Analyze"}
        </button>
      </div>

      {error && (
        <div className="max-w-xl mx-auto bg-red-950/50 border border-red-500/40 text-red-200 p-4 rounded-xl mb-8 text-center text-sm">
          {error}
        </div>
      )}

      {/* Main Results View */}
      {data && (
        <div className="space-y-6">
          {/* Latency & Cache Stats Bar */}
          <div className="glass px-4 py-2.5 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs text-gray-400">
            <span className="flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-amber-400" />
              API Latency: <strong className="text-white">{latency} ms</strong>
            </span>
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Cache Status: <strong className="text-white">{data._from_cache ? "HIT (Instant)" : "MISS (Fetched fresh)"}</strong>
            </span>
            <Link
              href={`/p/${data.username}`}
              target="_blank"
              className="text-indigo-400 hover:underline flex items-center gap-1 font-semibold"
            >
              Live Portfolio <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* 6 TABS NAVIGATION */}
          <div className="flex flex-wrap gap-2 border-b border-gray-800 pb-3 text-xs">
            <button
              onClick={() => setActiveTab("overview")}
              className={`px-3 py-1.5 rounded-lg font-medium transition flex items-center gap-1.5 ${activeTab === "overview" ? "bg-indigo-600 text-white" : "text-gray-400 hover:text-white bg-[#151624]"}`}
            >
              <BookOpen className="w-3.5 h-3.5" /> Overview &amp; Repos
            </button>
            <button
              onClick={() => setActiveTab("persona")}
              className={`px-3 py-1.5 rounded-lg font-medium transition flex items-center gap-1.5 ${activeTab === "persona" ? "bg-indigo-600 text-white" : "text-gray-400 hover:text-white bg-[#151624]"}`}
            >
              <Sparkles className="w-3.5 h-3.5 text-purple-400" /> AI Persona &amp; AST
            </button>
            <button
              onClick={() => setActiveTab("bullets")}
              className={`px-3 py-1.5 rounded-lg font-medium transition flex items-center gap-1.5 ${activeTab === "bullets" ? "bg-indigo-600 text-white" : "text-gray-400 hover:text-white bg-[#151624]"}`}
            >
              <FileText className="w-3.5 h-3.5 text-emerald-400" /> STAR Resume Bullets
            </button>
            <button
              onClick={() => setActiveTab("audit")}
              className={`px-3 py-1.5 rounded-lg font-medium transition flex items-center gap-1.5 ${activeTab === "audit" ? "bg-indigo-600 text-white" : "text-gray-400 hover:text-white bg-[#151624]"}`}
            >
              <ShieldAlert className="w-3.5 h-3.5 text-amber-400" /> Repo Security Audit
            </button>
            <button
              onClick={() => setActiveTab("chat")}
              className={`px-3 py-1.5 rounded-lg font-medium transition flex items-center gap-1.5 ${activeTab === "chat" ? "bg-indigo-600 text-white" : "text-gray-400 hover:text-white bg-[#151624]"}`}
            >
              <MessageSquare className="w-3.5 h-3.5 text-pink-400" /> &quot;Ask My GitHub&quot; Chat
            </button>
            <button
              onClick={() => setActiveTab("interview")}
              className={`px-3 py-1.5 rounded-lg font-medium transition flex items-center gap-1.5 ${activeTab === "interview" ? "bg-indigo-600 text-white" : "text-gray-400 hover:text-white bg-[#151624]"}`}
            >
              <BrainCircuit className="w-3.5 h-3.5 text-cyan-400" /> AI Interview Simulator
            </button>
          </div>

          {/* TAB 1: OVERVIEW */}
          {activeTab === "overview" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="glass p-5 rounded-2xl text-center md:col-span-1">
                  <img src={data.profile.avatar_url} alt={data.profile.name} className="w-20 h-20 rounded-full mx-auto border-2 border-indigo-500 mb-3" />
                  <h2 className="text-lg font-bold text-white">{data.profile.name}</h2>
                  <p className="text-indigo-400 text-xs">@{data.profile.login}</p>
                  <p className="text-gray-400 text-xs mt-2">{data.profile.bio || "No bio available"}</p>
                </div>

                <div className="glass p-5 rounded-2xl md:col-span-2 grid grid-cols-2 sm:grid-cols-4 gap-3 items-center">
                  <div className="bg-[#18192c] p-3 rounded-xl text-center">
                    <div className="text-xl font-bold text-white">{data.metrics.total_repos}</div>
                    <div className="text-[11px] text-gray-400">Public Repos</div>
                  </div>
                  <div className="bg-[#18192c] p-3 rounded-xl text-center">
                    <div className="text-xl font-bold text-amber-400">{data.metrics.total_stars} ★</div>
                    <div className="text-[11px] text-gray-400">Stars</div>
                  </div>
                  <div className="bg-[#18192c] p-3 rounded-xl text-center">
                    <div className="text-xl font-bold text-emerald-400">{data.metrics.total_forks}</div>
                    <div className="text-[11px] text-gray-400">Forks</div>
                  </div>
                  <div className="bg-[#18192c] p-3 rounded-xl text-center">
                    <div className="text-xl font-bold text-purple-400">{data.metrics.followers}</div>
                    <div className="text-[11px] text-gray-400">Followers</div>
                  </div>
                </div>
              </div>

              {/* Languages */}
              <div className="glass p-6 rounded-2xl">
                <h3 className="text-base font-bold text-white mb-4">Programming Languages</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {Object.entries(data.languages).map(([lang, count]) => (
                    <div key={lang} className="bg-[#18192c] px-4 py-2.5 rounded-lg flex justify-between items-center text-xs">
                      <span className="text-gray-200 font-medium">{lang}</span>
                      <span className="text-indigo-400 font-bold">{count} repos</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Top Repositories */}
              <div className="glass p-6 rounded-2xl">
                <h3 className="text-base font-bold text-white mb-4">Top Repositories</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {data.top_repositories.map((repo) => (
                    <div key={repo.name} className="bg-[#151626] p-4 rounded-xl border border-white/5 space-y-3">
                      <div className="flex justify-between items-start">
                        <a
                          href={repo.html_url}
                          target="_blank"
                          rel="noreferrer"
                          className="font-bold text-sm text-white hover:text-indigo-400 transition flex items-center gap-1.5"
                        >
                          {repo.name} <ExternalLink className="w-3 h-3 text-gray-500" />
                        </a>
                        <span className="text-xs text-amber-400 flex items-center gap-1">
                          <Star className="w-3.5 h-3.5" /> {repo.stars}
                        </span>
                      </div>
                      <p className="text-xs text-gray-400 line-clamp-2">{repo.description || "Project built with clean architecture."}</p>
                      <div className="flex justify-between items-center pt-2 border-t border-gray-800/60">
                        <span className="text-[11px] text-indigo-400 font-medium">{repo.language || "Markdown"}</span>
                        <div className="flex gap-2">
                          <button
                            onClick={() => generateBullets(repo.name, repo.description || "", repo.language || "TypeScript")}
                            className="px-2.5 py-1 rounded bg-indigo-600/20 text-indigo-300 hover:bg-indigo-600 hover:text-white transition text-[11px] font-medium"
                          >
                            STAR Bullets
                          </button>
                          <button
                            onClick={() => auditRepo(repo)}
                            className="px-2.5 py-1 rounded bg-amber-600/20 text-amber-300 hover:bg-amber-600 hover:text-white transition text-[11px] font-medium"
                          >
                            Audit Quality
                          </button>
                          <button
                            onClick={() => {
                              setActiveTab("interview");
                              loadInterviewPrep(data.username, repo.name, false);
                            }}
                            className="px-2.5 py-1 rounded bg-cyan-600/20 text-cyan-300 hover:bg-cyan-600 hover:text-white transition text-[11px] font-medium"
                          >
                            Interview Prep
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: AI PERSONA & VISUAL FLOW */}
          {activeTab === "persona" && (
            <div className="space-y-4">
              {persona ? (
                <div className="glass p-6 rounded-2xl space-y-6 border border-indigo-500/30">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400">Gemini Developer Archetype</span>
                      <h3 className="text-2xl font-extrabold text-white mt-1">{persona.archetype}</h3>
                    </div>
                    <Sparkles className="w-7 h-7 text-amber-400" />
                  </div>
                  <p className="text-sm text-gray-300 leading-relaxed">
                    <strong className="text-indigo-400">Core Superpower:</strong> {persona.superpower}
                  </p>

                  {/* Visual Architecture Pipeline */}
                  <div>
                    <h4 className="text-xs font-bold text-gray-300 uppercase mb-3">System Architecture Pipeline</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-center">
                      <div className="p-3 rounded-xl bg-indigo-950/40 border border-indigo-500/40">
                        <div className="text-xs font-bold text-indigo-300">Client UI</div>
                        <div className="text-[10px] text-gray-400 mt-1">Next.js 15 &amp; TypeScript</div>
                      </div>
                      <div className="p-3 rounded-xl bg-purple-950/40 border border-purple-500/40">
                        <div className="text-xs font-bold text-purple-300">API Gateway</div>
                        <div className="text-[10px] text-gray-400 mt-1">FastAPI Async Engine</div>
                      </div>
                      <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/40">
                        <div className="text-xs font-bold text-emerald-300">Cache Layer</div>
                        <div className="text-[10px] text-gray-400 mt-1">Redis + Memory Fallback</div>
                      </div>
                      <div className="p-3 rounded-xl bg-pink-950/40 border border-pink-500/40">
                        <div className="text-xs font-bold text-pink-300">AI Intelligence</div>
                        <div className="text-[10px] text-gray-400 mt-1">Gemini 2.5 Flash LLM</div>
                      </div>
                    </div>
                  </div>

                  {persona.growth_areas && (
                    <div>
                      <h4 className="text-xs font-bold text-gray-400 uppercase mb-2">Growth Recommendations</h4>
                      <ul className="list-disc list-inside text-xs text-gray-300 space-y-1">
                        {persona.growth_areas.map((g, i) => <li key={i}>{g}</li>)}
                      </ul>
                    </div>
                  )}

                  {persona.mermaid_diagram && (
                    <div className="p-4 rounded-xl bg-[#0e0f1a] border border-gray-800 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-gray-400 font-bold uppercase">AI-Generated Mermaid Diagram Source</span>
                        <button
                          onClick={() => copyText(persona.mermaid_diagram || "", "mermaid")}
                          className="px-2 py-1 rounded bg-[#1d1e33] hover:bg-indigo-600 text-white text-[10px] flex items-center gap-1 transition"
                        >
                          {copiedKey === "mermaid" ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                          {copiedKey === "mermaid" ? "Copied" : "Copy Mermaid"}
                        </button>
                      </div>
                      <pre className="text-xs font-mono text-purple-300 whitespace-pre-wrap">{persona.mermaid_diagram}</pre>
                    </div>
                  )}
                </div>
              ) : (
                <div className="glass p-10 rounded-2xl text-center text-gray-400 text-xs animate-pulse">
                  Generating AI Persona &amp; Architecture analysis...
                </div>
              )}
            </div>
          )}

          {/* TAB 3: STAR RESUME BULLET STUDIO */}
          {activeTab === "bullets" && (
            <div className="glass p-6 rounded-2xl space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-800 pb-4">
                <div>
                  <h3 className="text-lg font-bold text-white">STAR Resume Bullet Studio</h3>
                  <p className="text-xs text-gray-400">FAANG-optimized Action + Context + Quantifiable Result bullets ready for your resume.</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-400">Select Project:</span>
                  <select
                    value={selectedRepo}
                    onChange={(e) => {
                      const repo = data.top_repositories.find((r) => r.name === e.target.value);
                      if (repo) generateBullets(repo.name, repo.description || "", repo.language || "TypeScript", false);
                    }}
                    className="bg-[#18192c] border border-gray-700 text-white text-xs px-3 py-1.5 rounded-lg focus:outline-none focus:border-indigo-500"
                  >
                    {data.top_repositories.map((r) => (
                      <option key={r.name} value={r.name}>{r.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {aiLoading ? (
                <div className="text-center py-8 text-xs text-indigo-400 animate-pulse">Generating FAANG-grade STAR bullets with Gemini...</div>
              ) : (
                <div className="space-y-3">
                  {bullets.map((bullet, idx) => (
                    <div key={idx} className="p-3.5 rounded-xl bg-[#151624] border border-gray-800 text-xs text-gray-200 flex justify-between items-start gap-4 leading-relaxed">
                      <span>{bullet}</span>
                      <button
                        onClick={() => copyText(bullet, `bullet-${idx}`)}
                        className="px-2.5 py-1 rounded bg-[#202138] hover:bg-indigo-600 text-white transition text-[10px] shrink-0 flex items-center gap-1"
                      >
                        {copiedKey === `bullet-${idx}` ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        {copiedKey === `bullet-${idx}` ? "Copied" : "Copy"}
                      </button>
                    </div>
                  ))}
                  {bullets.length > 0 && (
                    <div className="flex justify-end pt-2">
                      <button
                        onClick={() => copyText(bullets.map((b) => `• ${b}`).join("\n"), "all-bullets")}
                        className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium flex items-center gap-1.5 transition"
                      >
                        {copiedKey === "all-bullets" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedKey === "all-bullets" ? "All Copied!" : "Copy All Bullets"}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: REPO SECURITY & HEALTH AUDIT */}
          {activeTab === "audit" && (
            <div className="glass p-6 rounded-2xl space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-800 pb-4">
                <div>
                  <h3 className="text-lg font-bold text-white">Repository Health &amp; Security Audit</h3>
                  <p className="text-xs text-gray-400">{auditData?.summary || "Deep audit analyzing code smells, license, and repository hygiene."}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-400">Select Project:</span>
                  <select
                    value={selectedRepo}
                    onChange={(e) => {
                      const repo = data.top_repositories.find((r) => r.name === e.target.value);
                      if (repo) auditRepo(repo, false);
                    }}
                    className="bg-[#18192c] border border-gray-700 text-white text-xs px-3 py-1.5 rounded-lg focus:outline-none focus:border-indigo-500"
                  >
                    {data.top_repositories.map((r) => (
                      <option key={r.name} value={r.name}>{r.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {aiLoading ? (
                <div className="text-center py-8 text-xs text-amber-400 animate-pulse">Running security &amp; code quality audit...</div>
              ) : auditData ? (
                <div className="space-y-5">
                  <div className="flex items-center justify-between bg-[#131422] p-4 rounded-xl border border-indigo-500/20">
                    <div>
                      <div className="text-xs font-semibold text-gray-300">Audited Target: <strong className="text-white">{selectedRepo}</strong></div>
                      <div className="text-[11px] text-gray-400 mt-1">Evaluated by Gemini Security &amp; Quality Auditor</div>
                    </div>
                    <div className="text-center bg-indigo-950/60 px-4 py-2 rounded-xl border border-indigo-500/40">
                      <div className="text-2xl font-extrabold text-emerald-400">{auditData.health_score}/100</div>
                      <div className="text-[10px] text-gray-400">Health Score</div>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-bold text-gray-300 uppercase mb-2">Security &amp; Hygiene Checklist</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {auditData.security_checklist?.map((item, i) => (
                        <div key={i} className="p-2.5 rounded-lg bg-[#141525] border border-gray-800 flex items-center gap-2">
                          <span className={item.passed ? "text-emerald-400 font-bold" : "text-amber-400 font-bold"}>{item.passed ? "✓" : "⚠"}</span>
                          <span className="text-gray-300">{item.check}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {auditData.code_smells && auditData.code_smells.length > 0 && (
                    <div>
                      <h4 className="text-xs font-bold text-amber-300 uppercase mb-2 flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5" /> Recommended Improvements
                      </h4>
                      <ul className="space-y-1.5 text-xs text-gray-300">
                        {auditData.code_smells.map((smell, i) => (
                          <li key={i} className="p-2 rounded-lg bg-[#141525] border border-gray-800/80">• {smell}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {auditData.suggested_readme && (
                    <div className="p-4 rounded-xl bg-[#0e0f1a] border border-gray-800 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-gray-400 font-bold uppercase">Suggested Production README.md</span>
                        <button
                          onClick={() => copyText(auditData.suggested_readme || "", "readme")}
                          className="px-2 py-1 rounded bg-[#1d1e33] hover:bg-indigo-600 text-white text-[10px] flex items-center gap-1 transition"
                        >
                          {copiedKey === "readme" ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                          {copiedKey === "readme" ? "Copied" : "Copy README"}
                        </button>
                      </div>
                      <pre className="text-xs font-mono text-gray-300 whitespace-pre-wrap">{auditData.suggested_readme}</pre>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-8 text-xs text-gray-400">Select a repository above to run an audit.</div>
              )}
            </div>
          )}

          {/* TAB 5: "ASK MY GITHUB" CHATBOT */}
          {activeTab === "chat" && (
            <div className="glass p-6 rounded-2xl space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-lg font-bold text-white">&quot;Ask My GitHub&quot; RAG Recruiter Bot</h3>
                  <p className="text-xs text-gray-400">Conversational AI with session memory for @{data.username}&apos;s repos.</p>
                </div>
                {chatMessages.length > 0 && (
                  <button
                    onClick={() => setChatMessages([])}
                    className="px-2.5 py-1 rounded-lg bg-[#191a2e] hover:bg-red-950/60 border border-gray-700 text-gray-300 hover:text-red-300 text-[11px] flex items-center gap-1 transition"
                  >
                    <Trash2 className="w-3 h-3" /> Clear Chat
                  </button>
                )}
              </div>

              {/* Quick Suggestion Chips */}
              <div className="flex flex-wrap gap-2">
                {[
                  `Summarize ${data.username}'s top projects`,
                  `Does ${data.username} have AI or backend experience?`,
                  `Which tech stack is strongest in ${data.username}'s profile?`,
                ].map((suggestion) => (
                  <button
                    key={suggestion}
                    onClick={() => sendChatMessage(suggestion)}
                    disabled={aiLoading}
                    className="text-[11px] px-2.5 py-1 rounded-full bg-[#191a2e] border border-indigo-500/30 text-indigo-300 hover:bg-indigo-600 hover:text-white transition"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>

              <div className="h-80 overflow-y-auto space-y-3 bg-[#0f101d] p-4 rounded-xl border border-gray-800 text-xs">
                {chatMessages.length === 0 && (
                  <div className="text-center text-gray-500 py-14 leading-relaxed">
                    Ask a question below or click one of the quick recruiter prompts above!
                  </div>
                )}
                {chatMessages.map((msg, i) => (
                  <div key={i} className={`p-3 rounded-lg max-w-[85%] leading-relaxed whitespace-pre-wrap ${msg.sender === "You" ? "bg-indigo-600/30 ml-auto text-indigo-100" : "bg-[#18192d] text-gray-200 border border-gray-800"}`}>
                    <strong className="block text-[10px] text-gray-400 mb-1">{msg.sender}</strong>
                    {msg.text}
                  </div>
                ))}
                {aiLoading && (
                  <div className="text-xs text-indigo-400 animate-pulse">Gemini is analyzing repositories...</div>
                )}
                <div ref={chatEndRef} />
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={chatQuery}
                  onChange={(e) => setChatQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && sendChatMessage()}
                  placeholder="Ask a technical question about her projects..."
                  className="flex-1 bg-[#151625] border border-[#2d2d48] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
                <button
                  onClick={() => sendChatMessage()}
                  disabled={aiLoading}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" /> Send
                </button>
              </div>
            </div>
          )}

          {/* TAB 6: INTERACTIVE AI INTERVIEW SIMULATOR */}
          {activeTab === "interview" && (
            <div className="glass p-6 rounded-2xl space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-800 pb-4">
                <div>
                  <h3 className="text-lg font-bold text-white">Live AI Technical Interview Simulator</h3>
                  <p className="text-xs text-gray-400">Practice viva questions for a specific repository or across @{data.username}&apos;s full profile.</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-400">Target Repo:</span>
                  <select
                    value={interviewRepo}
                    onChange={(e) => loadInterviewPrep(data.username, e.target.value, false)}
                    className="bg-[#18192c] border border-gray-700 text-white text-xs px-3 py-1.5 rounded-lg focus:outline-none focus:border-indigo-500"
                  >
                    <option value="ALL">All Top Repositories</option>
                    {data.top_repositories.map((r) => (
                      <option key={r.name} value={r.name}>{r.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-6">
                {interviewQuestions.length === 0 ? (
                  <div className="text-center py-8 text-xs text-gray-400 animate-pulse">Preparing custom technical interview questions...</div>
                ) : (
                  interviewQuestions.map((q, i) => (
                    <div key={i} className="p-5 rounded-xl bg-[#141525] border border-gray-800 space-y-3 text-xs">
                      <div className="flex justify-between items-start gap-3">
                        <span className="font-bold text-white text-sm">Q{i + 1}: {q.question}</span>
                        <span className="px-2.5 py-0.5 rounded bg-purple-500/20 text-purple-300 text-[10px] font-semibold shrink-0">{q.project}</span>
                      </div>
                      <p className="text-[11px] text-gray-400">
                        <strong className="text-indigo-400">Interview Tip:</strong> {q.hint}
                      </p>

                      <div className="pt-2 space-y-2">
                        <textarea
                          rows={3}
                          value={userAnswers[i] || ""}
                          onChange={(e) => setUserAnswers({ ...userAnswers, [i]: e.target.value })}
                          placeholder="Type your technical answer here (e.g., 'I implemented caching with TTL expiration and async HTTP pooling...')"
                          className="w-full bg-[#0f101c] border border-gray-800 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                        />
                        <button
                          onClick={() => submitAnswer(i, q.question, q.project)}
                          disabled={evaluatingIdx === i || !userAnswers[i]?.trim()}
                          className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs transition flex items-center gap-1.5 disabled:opacity-50"
                        >
                          <Award className="w-3.5 h-3.5" />
                          {evaluatingIdx === i ? "Evaluating Answer..." : "Submit Answer for AI Evaluation"}
                        </button>
                      </div>

                      {evaluations[i] && (
                        <div className="p-3.5 rounded-lg bg-emerald-950/30 border border-emerald-500/40 space-y-1.5 mt-2">
                          <div className="flex justify-between items-center">
                            <span className="font-bold text-emerald-300">AI Interviewer Feedback</span>
                            <span className="font-extrabold text-sm text-emerald-400">{evaluations[i].score} / 10</span>
                          </div>
                          <p className="text-[11px] text-gray-200"><strong>Strong Point:</strong> {evaluations[i].strengths}</p>
                          <p className="text-[11px] text-amber-300"><strong>Improvement Tip:</strong> {evaluations[i].improvement_tip}</p>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>

              {interviewQuestions.length > 0 && (
                <div className="flex justify-center pt-2">
                  <button
                    onClick={() => loadInterviewPrep(data.username, interviewRepo, true)}
                    disabled={loadingMoreQuestions}
                    className="px-4 py-2 rounded-xl bg-[#191a2e] hover:bg-indigo-600 border border-indigo-500/40 text-indigo-300 hover:text-white text-xs font-semibold flex items-center gap-2 transition disabled:opacity-50"
                  >
                    <PlusCircle className="w-4 h-4" />
                    {loadingMoreQuestions ? "Generating 3 Fresh Questions..." : "Generate More Questions (+3 New)"}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </main>
  );
}