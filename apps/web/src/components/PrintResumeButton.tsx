"use client";

import { useState } from "react";
import { Printer, Share2, Check } from "lucide-react";

export default function PrintResumeButton() {
  const [copied, setCopied] = useState(false);

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="flex items-center gap-2 print:hidden">
      <button
        onClick={handleShare}
        className="bg-[#18192c] hover:bg-[#232542] border border-gray-700 text-gray-200 text-xs font-medium px-3.5 py-2 rounded-lg flex items-center gap-1.5 transition"
      >
        {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5" />}
        {copied ? "Link Copied!" : "Share URL"}
      </button>
      <button
        onClick={() => window.print()}
        className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-4 py-2 rounded-lg flex items-center gap-1.5 transition"
      >
        <Printer className="w-3.5 h-3.5" /> Export ATS PDF
      </button>
    </div>
  );
}
