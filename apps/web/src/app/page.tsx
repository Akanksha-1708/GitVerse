"use client";

import { useState } from "react";
import { DeveloperAnalytics } from "@/types";
import { 
  Search, Star, GitFork, Users, BookOpen, ExternalLink, Zap, ShieldCheck, 
  Sparkles, FileText, ShieldAlert, MessageSquare, BrainCircuit, Copy, Check 
} from "lucide-react";
import Link from "next/link";

export default function HomePage() {
  const [username, setUsername] = useState("");
  const [data, setData] = useState<DeveloperAnalytics | null>(null);
  const [loading, setLoading] = useState(false);
  const [latency, setLatency] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"overview" | "persona" | "bullets" | "audit" | "chat" | "interview">("overview");

  // AI Feature States
  const [persona, setPersona] = useState<any>(null);
  const [bullets, setBullets] = useState<string[]>([]);
  const [selectedRepo, setSelectedRepo] = useState<string>("");
  const [auditData, setAuditData] = useState<any>(null);
  const [chatQuery, setChatQuery] = useState("");
  const [chatMessages, setChatMessages] = useState<{sender: string, text: string}[]>([]);
  const [interviewQuestions, setInterviewQuestions] = useState<any[]>([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const fetchProfile = async () => {
    if (!username.trim()) return;
    setLoading(true);
    setError(null);
    const start = performance.now();

    try {
      const res = await fetch(`http://localhost:8000/api/developer/${encodeURIComponent(username.trim())}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.detail || "User not found");
      
      const elapsed = (performance.now() - start).toFixed(1);
      setLatency(elapsed);
      setData(json.data);
      setActiveTab("overview");

      // Auto-trigger persona load
      loadPersona(username.trim());
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // 💡 Feature 1 Handler: Load Persona
  const loadPersona = async (user: string) => {
    try {
      const res = await fetch(`http://localhost:8000/api/ai/persona/${user}`);
      const json = await res.json();
      if (json.success) setPersona(json.persona);
    } catch {}
  };

  // 💡 Feature 2 Handler: Generate Resume Bullets
  const generateBullets = async (repoName: string, desc: string, lang: string) => {
    setSelectedRepo(repoName);
    setAiLoading(true);
    try {
      const res = await fetch("http://localhost:8000/api/ai/resume-bullets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ repo_name: repoName, description: desc || "", language: lang || "TypeScript" })
      });
      const json = await res.json();
      if (json.success) {
        setBullets(json.bullets);
        setActiveTab("bullets");
      }
    } catch {}
    finally { setAiLoading(false); }
  };

  // 💡 Feature 3 Handler: Audit Repo
  const auditRepo = async (repo: any) => {
    setSelectedRepo(repo.name);
    setAiLoading(true);
    try {
      const res = await fetch("http://localhost:8000/api/ai/repo-audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          repo_name: repo.name,
          description: repo.description || "",
          language: repo.language || "TypeScript",
          stars: repo.stars,
          forks: repo.forks
        })
      });
      const json = await res.json();
      if (json.success) {
        setAuditData(json.audit);
        setActiveTab("audit");
      }
    } catch {}
    finally { setAiLoading(false); }
  };

  // 💡 Feature 4 Handler: Chat
  const handleChat = async () => {
    if (!chatQuery.trim() || !data) return;
    const query = chatQuery;
    setChatQuery("");
    setChatMessages(prev => [...prev, { sender: "You", text: query }]);
    setAiLoading(true);

    try {
      const res = await fetch("http://localhost:8000/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: data.username, query })
      });
      const json = await res.json();
      if (json.success) {
        setChatMessages(prev => [...prev, { sender: "GitVerse AI", text: json.reply }]);
      }
    } catch {
      setChatMessages(prev => [...prev, { sender: "GitVerse AI", text: "Unable to process query right now." }]);
    } finally {
      setAiLoading(false);
    }
  };

  // 💡 Feature 5 Handler: Interview Prep
  const loadInterviewPrep = async () => {
    if (!data) return;
    setAiLoading(true);
    try {
      const res = await fetch(`http://localhost:8000/api/ai/interview-prep/${data.username}`);
      const json = await res.json();
      if (json.success) setInterviewQuestions(json.questions);
    } catch {}
    finally { setAiLoading(false); }
  };

  const copyBullet = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(idx);
    setTimeout(() => setCopiedIndex(null), 1500);
  };

  return (
    <main className="max-w-6xl mx-auto px-4 py-10">
      {/* Header */}
      <div className="text-center mb-8">
        <h1 className="text-5xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
          GitVerse 2.0 🌌
        </h1>
        <p className="text-gray-400 mt-2 text-base">
          AI-Powered Developer Intelligence & Portfolio Platform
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
          <div className="glass px-4 py-2.5 rounded-xl flex items-center justify-between text-xs text-gray-400">
            <span className="flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-amber-400" />
              API Latency: <strong className="text-white">{latency} ms</strong>
            </span>
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Redis Cache: <strong className="text-white">{data._from_cache ? "HIT (Instant)" : "MISS (Fetched fresh)"}</strong>
            </span>
            <Link
              href={`/p/${data.username}`}
              target="_blank"
              className="text-indigo-400 hover:underline flex items-center gap-1 font-semibold"
            >
              Live Portfolio <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* ALL 5 TABS NAVIGATION */}
          <div className="flex flex-wrap gap-2 border-b border-gray-800 pb-3 text-xs">
            <button
              onClick={() => setActiveTab("overview")}
              className={`px-3 py-1.5 rounded-lg font-medium transition flex items-center gap-1.5 ${activeTab === 'overview' ? 'bg-indigo-600 text-white' : 'text-gray-400 hover:text-white bg-[#151624]'}`}
            >
              <BookOpen className="w-3.5 h-3.5" /> Overview & Repos
            </button>
            <button
              onClick={() => setActiveTab("persona")}
              className={`px-3 py-1.5 rounded-lg font-medium transition flex items-center gap-1.5 ${activeTab === 'persona' ? 'bg-indigo-600 text-white' : 'text-gray-400 hover:text-white bg-[#151624]'}`}
            >
              <Sparkles className="w-3.5 h-3.5 text-purple-400" /> AI Persona & AST
            </button>
            <button
              onClick={() => setActiveTab("bullets")}
              className={`px-3 py-1.5 rounded-lg font-medium transition flex items-center gap-1.5 ${activeTab === 'bullets' ? 'bg-indigo-600 text-white' : 'text-gray-400 hover:text-white bg-[#151624]'}`}
            >
              <FileText className="w-3.5 h-3.5 text-emerald-400" /> STAR Resume Bullets
            </button>
            <button
              onClick={() => setActiveTab("audit")}
              className={`px-3 py-1.5 rounded-lg font-medium transition flex items-center gap-1.5 ${activeTab === 'audit' ? 'bg-indigo-600 text-white' : 'text-gray-400 hover:text-white bg-[#151624]'}`}
            >
              <ShieldAlert className="w-3.5 h-3.5 text-amber-400" /> Repo Security Audit
            </button>
            <button
              onClick={() => setActiveTab("chat")}
              className={`px-3 py-1.5 rounded-lg font-medium transition flex items-center gap-1.5 ${activeTab === 'chat' ? 'bg-indigo-600 text-white' : 'text-gray-400 hover:text-white bg-[#151624]'}`}
            >
              <MessageSquare className="w-3.5 h-3.5 text-pink-400" /> "Ask My GitHub" Chat
            </button>
            <button
              onClick={() => { setActiveTab("interview"); loadInterviewPrep(); }}
              className={`px-3 py-1.5 rounded-lg font-medium transition flex items-center gap-1.5 ${activeTab === 'interview' ? 'bg-indigo-600 text-white' : 'text-gray-400 hover:text-white bg-[#151624]'}`}
            >
              <BrainCircuit className="w-3.5 h-3.5 text-cyan-400" /> AI Interview Simulator
            </button>
          </div>

          {/* TAB 1: OVERVIEW */}
          {activeTab === "overview" && (
            <div className="space-y-6">
              {/* Profile Card */}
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

              {/* Repositories with AI Action Buttons */}
              <div className="glass p-6 rounded-2xl">
                <h3 className="text-base font-bold text-white mb-4">Top Repositories (Click AI Actions)</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {data.top_repositories.map((repo) => (
                    <div key={repo.name} className="bg-[#151626] p-4 rounded-xl border border-white/5 space-y-3">
                      <div className="flex justify-between items-start">
                        <span className="font-bold text-sm text-white">{repo.name}</span>
                        <span className="text-xs text-amber-400">⭐ {repo.stars}</span>
                      </div>
                      <p className="text-xs text-gray-400 line-clamp-2">{repo.description || "Project built with clean architecture."}</p>
                      <div className="flex gap-2 pt-2 border-t border-gray-800/60">
                        <button
                          onClick={() => generateBullets(repo.name, repo.description || "", repo.language || "TypeScript")}
                          className="px-2.5 py-1 rounded bg-indigo-600/20 text-indigo-300 hover:bg-indigo-600 hover:text-white transition text-[11px] font-medium"
                        >
                          📄 STAR Bullets
                        </button>
                        <button
                          onClick={() => auditRepo(repo)}
                          className="px-2.5 py-1 rounded bg-amber-600/20 text-amber-300 hover:bg-amber-600 hover:text-white transition text-[11px] font-medium"
                        >
                          🛡️ Audit Quality
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: AI PERSONA & AST */}
          {activeTab === "persona" && (
            <div className="space-y-4">
              {persona ? (
                <div className="glass p-6 rounded-2xl space-y-4 border border-indigo-500/30">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400">Gemini 2.0 Archetype</span>
                      <h3 className="text-2xl font-extrabold text-white mt-1">{persona.archetype}</h3>
                    </div>
                    <span className="text-3xl">✨</span>
                  </div>
                  <p className="text-sm text-gray-300 leading-relaxed"><strong className="text-indigo-400">Superpower:</strong> {persona.superpower}</p>
                  <div>
                    <h4 className="text-xs font-bold text-gray-400 uppercase mb-2">Growth Recommendations:</h4>
                    <ul className="list-disc list-inside text-xs text-gray-300 space-y-1">
                      {persona.growth_areas?.map((g: string, i: number) => <li key={i}>{g}</li>)}
                    </ul>
                  </div>
                  <div className="p-4 rounded-xl bg-[#0e0f1a] border border-gray-800 text-xs font-mono text-purple-300 whitespace-pre">
                    <div className="text-[10px] text-gray-500 mb-2 font-sans font-bold">MERMAID AST ARCHITECTURE</div>
                    {persona.mermaid_diagram}
                  </div>
                </div>
              ) : (
                <div className="text-center py-10 text-gray-400 text-xs">Loading AI Persona analysis...</div>
              )}
            </div>
          )}

          {/* TAB 3: STAR RESUME BULLETS */}
          {activeTab === "bullets" && (
            <div className="glass p-6 rounded-2xl space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-white">STAR Resume Bullets: {selectedRepo}</h3>
                  <p className="text-xs text-gray-400">FAANG-optimized Action + Context + Quantifiable Result</p>
                </div>
              </div>
              <div className="space-y-3">
                {bullets.map((bullet, idx) => (
                  <div key={idx} className="p-3.5 rounded-xl bg-[#151624] border border-gray-800 text-xs text-gray-200 flex justify-between items-start gap-4 leading-relaxed">
                    <span>{bullet}</span>
                    <button
                      onClick={() => copyBullet(bullet, idx)}
                      className="px-2.5 py-1 rounded bg-[#202138] hover:bg-indigo-600 text-white transition text-[10px] shrink-0 flex items-center gap-1"
                    >
                      {copiedIndex === idx ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      {copiedIndex === idx ? "Copied" : "Copy"}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: REPO SECURITY & HEALTH AUDIT */}
          {activeTab === "audit" && auditData && (
            <div className="glass p-6 rounded-2xl space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-white">Repository Audit: {selectedRepo}</h3>
                  <p className="text-xs text-gray-400">{auditData.summary}</p>
                </div>
                <div className="text-center bg-[#19192d] p-3 rounded-xl border border-indigo-500/30">
                  <div className="text-2xl font-extrabold text-emerald-400">{auditData.health_score}/100</div>
                  <div className="text-[10px] text-gray-400">Health Score</div>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-gray-300 uppercase mb-2">Security Checks</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {auditData.security_checklist?.map((item: any, i: number) => (
                    <div key={i} className="p-2.5 rounded-lg bg-[#141525] border border-gray-800 flex items-center gap-2">
                      <span className={item.passed ? "text-emerald-400" : "text-amber-400"}>{item.passed ? "✓" : "⚠"}</span>
                      <span className="text-gray-300">{item.check}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: "ASK MY GITHUB" CHAT */}
          {activeTab === "chat" && (
            <div className="glass p-6 rounded-2xl space-y-4">
              <h3 className="text-lg font-bold text-white">"Ask My GitHub" RAG Recruiter Bot</h3>
              <p className="text-xs text-gray-400">Ask any question about @{data.username}'s skills, projects, and architecture.</p>

              <div className="h-60 overflow-y-auto space-y-3 bg-[#0f101d] p-4 rounded-xl border border-gray-800 text-xs">
                {chatMessages.length === 0 && (
                  <div className="text-center text-gray-500 py-12">
                    Try asking: "Did {data.username} use Docker or LangChain?" or "Summarize her top projects."
                  </div>
                )}
                {chatMessages.map((msg, i) => (
                  <div key={i} className={`p-2.5 rounded-lg max-w-[85%] ${msg.sender === 'You' ? 'bg-indigo-600/30 ml-auto text-indigo-100' : 'bg-[#18192d] text-gray-200'}`}>
                    <strong className="block text-[10px] text-gray-400 mb-1">{msg.sender}</strong>
                    {msg.text}
                  </div>
                ))}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={chatQuery}
                  onChange={(e) => setChatQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleChat()}
                  placeholder="Ask about this developer's codebase..."
                  className="flex-1 bg-[#151625] border border-[#2d2d48] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
                <button
                  onClick={handleChat}
                  disabled={aiLoading}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition"
                >
                  Send
                </button>
              </div>
            </div>
          )}

          {/* TAB 6: AI INTERVIEW SIMULATOR */}
          {activeTab === "interview" && (
            <div className="glass p-6 rounded-2xl space-y-4">
              <h3 className="text-lg font-bold text-white">Code-Aware Technical Interview Prep</h3>
              <p className="text-xs text-gray-400">Questions derived specifically from @{data.username}'s repositories.</p>

              <div className="space-y-3">
                {interviewQuestions.map((q, i) => (
                  <div key={i} className="p-4 rounded-xl bg-[#141525] border border-gray-800 space-y-2 text-xs">
                    <div className="flex justify-between items-start">
                      <span className="font-bold text-white">Q{i+1}: {q.question}</span>
                      <span className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 text-[10px] shrink-0">{q.project}</span>
                    </div>
                    <p className="text-[11px] text-gray-400"><strong className="text-indigo-400">Hint:</strong> {q.hint}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      )}
    </main>
  );
}