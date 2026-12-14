import type { Metadata } from "next";
import { DeveloperAnalytics } from "@/types";
import { Star, GitFork, ExternalLink, ArrowLeft, MapPin, Globe, Sparkles } from "lucide-react";
import Link from "next/link";
import PrintResumeButton from "@/components/PrintResumeButton";

interface PersonaSummary {
  archetype: string;
  superpower: string;
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

async function getPortfolioBundle(username: string): Promise<{
  profileData: DeveloperAnalytics | null;
  persona: PersonaSummary | null;
}> {
  try {
    const [devRes, personaRes] = await Promise.all([
      fetch(`${API_BASE}/api/developer/${encodeURIComponent(username)}`, { cache: "no-store" }),
      fetch(`${API_BASE}/api/ai/persona/${encodeURIComponent(username)}`, { cache: "no-store" }).catch(() => null),
    ]);

    if (!devRes.ok) {
      return { profileData: null, persona: null };
    }

    const devJson = await devRes.json();
    let persona: PersonaSummary | null = null;
    if (personaRes && personaRes.ok) {
      const personaJson = await personaRes.json();
      if (personaJson.success) {
        persona = personaJson.persona;
      }
    }

    return { profileData: devJson.data, persona };
  } catch {
    return { profileData: null, persona: null };
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  return {
    title: `@${username} — GitVerse Developer Portfolio`,
    description: `Verified GitHub portfolio, core technologies, and top projects for @${username}.`,
  };
}

export default async function PublicPortfolioPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const { profileData: data, persona } = await getPortfolioBundle(username);

  if (!data) {
    return (
      <div className="min-h-screen bg-[#0b0c14] flex flex-col items-center justify-center text-gray-400 gap-4 px-4">
        <p className="text-lg text-center">
          Developer portfolio for <strong className="text-white">@{username}</strong> could not be loaded.
        </p>
        <p className="text-xs text-gray-500">Make sure the backend API is running and the GitHub username exists.</p>
        <Link href="/" className="text-indigo-400 hover:underline flex items-center gap-1.5 text-sm">
          <ArrowLeft className="w-4 h-4" /> Back to GitVerse Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b0c14] text-gray-200 py-10 px-4 print:bg-white print:text-black print:py-4">
      <div className="max-w-4xl mx-auto space-y-8 print:space-y-5">
        {/* Top Action Bar (Hidden in PDF Print) */}
        <div className="flex justify-between items-center print:hidden border-b border-gray-800/80 pb-4">
          <Link href="/" className="text-gray-400 hover:text-white flex items-center gap-1.5 text-xs transition">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Dashboard
          </Link>
          <PrintResumeButton />
        </div>

        {/* Hero Header */}
        <header className="flex flex-col sm:flex-row items-center sm:items-start gap-6 border-b border-gray-800/80 print:border-gray-300 pb-7 print:pb-4">
          <img
            src={data.profile.avatar_url}
            alt={data.profile.name}
            className="w-24 h-24 rounded-2xl border-2 border-indigo-500 shadow-lg shadow-indigo-500/10 print:w-20 print:h-20 print:border-gray-400"
          />
          <div className="text-center sm:text-left flex-1 space-y-2">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <h1 className="text-3xl font-extrabold text-white print:text-black">{data.profile.name}</h1>
              <a
                href={data.profile.html_url}
                target="_blank"
                rel="noreferrer"
                className="text-indigo-400 print:text-gray-700 text-sm font-medium hover:underline"
              >
                @{data.profile.login}
              </a>
            </div>

            {persona && (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-xs font-semibold print:border-gray-400 print:text-black print:bg-gray-100">
                <Sparkles className="w-3 h-3 print:hidden" />
                {persona.archetype}
              </div>
            )}

            <p className="text-gray-400 print:text-gray-800 text-sm max-w-2xl leading-relaxed">
              {data.profile.bio || persona?.superpower || "Software Engineer building scalable full-stack and AI applications."}
            </p>

            <div className="flex flex-wrap gap-4 pt-1 text-xs text-gray-400 print:text-gray-700 justify-center sm:justify-start">
              {data.profile.location && (
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" /> {data.profile.location}
                </span>
              )}
              {data.profile.blog && (
                <a href={data.profile.blog.startsWith("http") ? data.profile.blog : `https://${data.profile.blog}`} target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:text-indigo-400">
                  <Globe className="w-3.5 h-3.5" /> {data.profile.blog}
                </a>
              )}
              <span><strong className="text-white print:text-black">{data.metrics.total_repos}</strong> Repositories</span>
              <span><strong className="text-amber-400 print:text-black">{data.metrics.total_stars}</strong> Stars</span>
              <span><strong className="text-emerald-400 print:text-black">{data.metrics.followers}</strong> Followers</span>
            </div>
          </div>
        </header>

        {/* AI Engineering Profile Summary */}
        {persona && (
          <section className="bg-[#121320] border border-indigo-500/20 p-4 rounded-xl print:bg-white print:border-gray-300">
            <h2 className="text-xs font-bold uppercase tracking-wider text-indigo-400 print:text-black mb-1">
              Engineering Profile Summary
            </h2>
            <p className="text-xs text-gray-300 print:text-gray-800 leading-relaxed">{persona.superpower}</p>
          </section>
        )}

        {/* Core Technologies */}
        <section>
          <h2 className="text-base font-bold text-white print:text-black mb-3">Core Technical Skills</h2>
          <div className="flex flex-wrap gap-2">
            {Object.entries(data.languages)
              .sort((a, b) => b[1] - a[1])
              .map(([lang, count]) => (
                <span
                  key={lang}
                  className="bg-indigo-950/40 border border-indigo-500/30 text-indigo-300 text-xs px-3 py-1.5 rounded-lg print:border-gray-400 print:text-black print:bg-white"
                >
                  {lang} <span className="text-gray-400 print:text-gray-600">({count})</span>
                </span>
              ))}
          </div>
        </section>

        {/* Featured Projects */}
        <section>
          <h2 className="text-base font-bold text-white print:text-black mb-3">Featured Projects</h2>
          <div className="grid grid-cols-1 gap-3.5">
            {data.top_repositories.map((repo) => (
              <div
                key={repo.name}
                className="bg-[#121320] p-4 rounded-xl border border-gray-800/80 print:border-gray-300 print:bg-white break-inside-avoid"
              >
                <div className="flex justify-between items-start gap-4">
                  <div>
                    <h3 className="text-sm font-bold text-white print:text-black">{repo.name}</h3>
                    <p className="text-xs text-gray-400 print:text-gray-700 mt-1 leading-relaxed">
                      {repo.description || "Production-ready repository engineered with modular architecture."}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-xs shrink-0">
                    <span className="text-amber-400 print:text-black font-semibold flex items-center gap-1">
                      <Star className="w-3.5 h-3.5" /> {repo.stars}
                    </span>
                    <span className="text-emerald-400 print:text-black font-semibold flex items-center gap-1">
                      <GitFork className="w-3.5 h-3.5" /> {repo.forks}
                    </span>
                  </div>
                </div>
                <div className="mt-3 flex justify-between items-center text-xs pt-2 border-t border-gray-800/40 print:border-gray-200">
                  <span className="text-indigo-400 print:text-black font-medium">{repo.language || "Markdown"}</span>
                  <a
                    href={repo.html_url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-gray-400 hover:text-white flex items-center gap-1 print:text-gray-700"
                  >
                    {repo.html_url} <ExternalLink className="w-3 h-3 print:hidden" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Footer */}
        <footer className="text-center text-xs text-gray-500 border-t border-gray-800/60 print:border-gray-300 pt-5">
          Verified Developer Intelligence Portfolio generated by <strong>GitVerse 2.0</strong>
        </footer>
      </div>
    </div>
  );
}
