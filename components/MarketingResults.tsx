
import React from 'react';
import { Language, MarketingHistoryItem } from '../types';
import { translations } from '../utils/translations';
import { RadarChart } from './RadarChart';
import { Spinner } from './Spinner';
import { FeatureGuide } from './FeatureGuide';
import { Timer } from './Timer';

interface MarketingResultsProps {
  language: Language;
  isProcessing: boolean;
  currentResult: MarketingHistoryItem | null;
  elapsedTime?: number;
  startTime?: number;
}

const ScoreRing: React.FC<{ score: number }> = ({ score }) => {
    const radius = 30;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (score / 100) * circumference;
    
    const color = score >= 80 ? 'text-green-500' : score >= 60 ? 'text-amber-500' : 'text-red-500';

    return (
        <div className="relative w-20 h-20 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 80 80">
                <circle cx="40" cy="40" r={radius} stroke="currentColor" strokeWidth="6" fill="transparent" className="text-stone-200 dark:text-stone-700" />
                <circle cx="40" cy="40" r={radius} stroke="currentColor" strokeWidth="6" fill="transparent" strokeDasharray={circumference} strokeDashoffset={strokeDashoffset} className={`${color} transition-all duration-1000 ease-out`} strokeLinecap="round" />
            </svg>
            <span className={`absolute text-xl font-bold ${color}`}>{score}</span>
        </div>
    );
};

export const MarketingResults: React.FC<MarketingResultsProps> = ({
  language,
  isProcessing,
  currentResult,
  startTime
}) => {
  const t = translations[language];
  const result = currentResult?.analysisResult;

  // Icon: Analysis Report
  const marketingIcon = (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="w-12 h-12 text-stone-300 dark:text-stone-600">
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
    </svg>
  );

  // Helper to localize dimension names if API returns English
  const getLocalizedDimName = (name: string) => {
      if (language !== 'zh') return name;
      const lower = name.toLowerCase();
      if (lower.includes('attraction')) return t.marketing.dimAttraction;
      if (lower.includes('clarity')) return t.marketing.dimClarity;
      if (lower.includes('trust')) return t.marketing.dimTrust;
      if (lower.includes('desire')) return t.marketing.dimDesire;
      if (lower.includes('action')) return t.marketing.dimAction;
      return name;
  };

  // Helper to localize platform names if needed
  const getLocalizedPlatformName = (name: string) => {
      if (language !== 'zh') return name;
      const lower = name.toLowerCase();
      if (lower.includes('instagram')) return '小红书 (RedNote)';
      if (lower.includes('tiktok')) return '抖音 (Douyin)';
      if (lower.includes('amazon')) return '淘宝/京东';
      if (lower.includes('facebook')) return '微信朋友圈';
      return name;
  };

  if (isProcessing) {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center p-6">
            <div className="bg-stone-50 dark:bg-stone-800 p-8 rounded-2xl border border-stone-100 dark:border-stone-700 shadow-lg flex flex-col items-center gap-4">
                <Spinner />
                <div className="text-center space-y-1">
                    <h3 className="font-bold text-stone-700 dark:text-stone-200">{t.marketing.analyzing}</h3>
                    <p className="text-xs text-stone-500 dark:text-stone-400">Querying Market Data & Visual Analysis...</p>
                    <Timer startTime={startTime} className="text-[10px] font-mono text-stone-400 pt-2" />
                </div>
            </div>
        </div>
      );
  }

  if (!result) {
      return (
          <div className="h-full overflow-y-auto custom-scrollbar">
              <div className="min-h-full flex flex-col justify-end pb-6">
                  <FeatureGuide data={t.marketingGuide} icon={marketingIcon} />
              </div>
          </div>
      );
  }

  const radarLabels = {
      attraction: t.marketing.dimAttraction,
      clarity: t.marketing.dimClarity,
      trust: t.marketing.dimTrust,
      desire: t.marketing.dimDesire,
      action: t.marketing.dimAction
  };

  return (
    <div className="h-full overflow-y-auto p-6 custom-scrollbar">
        <div className="max-w-4xl mx-auto space-y-6">
            
            {/* Header Section: Score & Radar */}
            <div className="bg-white dark:bg-stone-800 rounded-2xl shadow-sm border border-stone-200 dark:border-stone-700 p-6 flex flex-col md:flex-row gap-8 items-center">
                <div className="flex flex-col items-center gap-2 min-w-[120px]">
                    <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">{t.marketing.overallScore}</span>
                    <ScoreRing score={result.overallScore} />
                </div>
                <div className="flex-1 w-full flex justify-center">
                    <RadarChart data={result.radarData} labels={radarLabels} size={240} />
                </div>
            </div>

            {/* Insights Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Strengths */}
                <div className="bg-green-50 dark:bg-green-900/10 rounded-xl p-5 border border-green-100 dark:border-green-900/30">
                    <h4 className="flex items-center gap-2 font-bold text-green-700 dark:text-green-400 mb-3">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" clipRule="evenodd" /></svg>
                        {t.marketing.strengths}
                    </h4>
                    <ul className="space-y-2">
                        {result.strengths.map((s, i) => (
                            <li key={i} className="text-sm text-stone-700 dark:text-stone-300 flex gap-2 items-start">
                                <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-green-500 shrink-0"></span>
                                {s}
                            </li>
                        ))}
                    </ul>
                </div>

                {/* Weaknesses */}
                <div className="bg-rose-50 dark:bg-rose-900/10 rounded-xl p-5 border border-rose-100 dark:border-rose-900/30">
                    <h4 className="flex items-center gap-2 font-bold text-rose-700 dark:text-rose-400 mb-3">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-5a.75.75 0 01.75.75v4.5a.75.75 0 01-1.5 0v-4.5A.75.75 0 0110 5zm0 10a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" /></svg>
                        {t.marketing.improvements}
                    </h4>
                    <ul className="space-y-2">
                        {result.weaknesses.map((w, i) => (
                            <li key={i} className="text-sm text-stone-700 dark:text-stone-300 flex gap-2 items-start">
                                <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0"></span>
                                {w}
                            </li>
                        ))}
                    </ul>
                </div>
            </div>

            {/* Dimensions Breakdown */}
            <div className="bg-white dark:bg-stone-900 rounded-xl border border-stone-200 dark:border-stone-700 overflow-hidden">
                <div className="px-6 py-4 border-b border-stone-100 dark:border-stone-800 bg-stone-50 dark:bg-stone-800/50">
                    <h4 className="font-bold text-stone-800 dark:text-stone-100">{t.marketing.detailedAnalysis}</h4>
                </div>
                <div className="divide-y divide-stone-100 dark:divide-stone-800">
                    {result.dimensions.map((dim, i) => (
                        <div key={i} className="p-4 flex gap-4 items-start">
                            <div className="w-12 text-center shrink-0">
                                <div className="text-lg font-bold text-blue-600 dark:text-blue-400">{dim.score}</div>
                            </div>
                            <div>
                                <h5 className="text-sm font-bold text-stone-900 dark:text-stone-100">{getLocalizedDimName(dim.name)}</h5>
                                <p className="text-sm text-stone-600 dark:text-stone-400 mt-1 leading-relaxed">{dim.comment}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Market Insights */}
            <div className="bg-indigo-50 dark:bg-indigo-900/10 rounded-xl p-6 border border-indigo-100 dark:border-indigo-900/30 space-y-6">
                <div>
                    <h4 className="text-sm font-bold text-indigo-800 dark:text-indigo-300 uppercase tracking-wide mb-2">{t.marketing.targetAudience}</h4>
                    <p className="text-sm text-stone-700 dark:text-stone-300 leading-relaxed">{result.targetAudience}</p>
                </div>
                
                <div>
                    <h4 className="text-sm font-bold text-indigo-800 dark:text-indigo-300 uppercase tracking-wide mb-2">{t.marketing.keywords}</h4>
                    <div className="flex flex-wrap gap-2">
                        {result.marketKeywords.map((kw, i) => (
                            <span key={i} className="px-2.5 py-1 bg-white dark:bg-stone-800 text-stone-600 dark:text-stone-300 text-xs rounded-md border border-stone-200 dark:border-stone-700 shadow-sm">
                                # {kw}
                            </span>
                        ))}
                    </div>
                </div>

                <div>
                    <h4 className="text-sm font-bold text-indigo-800 dark:text-indigo-300 uppercase tracking-wide mb-3">{t.marketing.platformSuggestions}</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {result.platformSuggestions.map((p, i) => (
                            <div key={i} className="bg-white dark:bg-stone-800 p-3 rounded-lg border border-stone-200 dark:border-stone-700">
                                <div className="font-bold text-xs text-stone-900 dark:text-white mb-1">{getLocalizedPlatformName(p.platform)}</div>
                                <div className="text-xs text-stone-500 dark:text-stone-400 leading-snug">{p.suggestion}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

        </div>
    </div>
  );
};
