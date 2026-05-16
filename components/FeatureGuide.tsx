
import React from 'react';
import { Language } from '../types';

export interface FeatureGuideData {
  title: string;
  subtitle?: string;
  introductionTitle: string;
  introduction: string;
  benefitsTitle: string;
  benefits: string[];
  stepsTitle: string;
  steps: string[];
}

interface FeatureGuideProps {
  data: FeatureGuideData;
  icon?: React.ReactNode;
  language?: Language; // 新增属性以修复 TS2322 错误
}

export const FeatureGuide: React.FC<FeatureGuideProps> = ({ data, icon }) => {
  return (
    <div className="w-full max-w-3xl mx-auto p-6 animate-fade-in select-none">
      
      {/* Hero Icon - Visual Anchor */}
      {icon && (
        <div className="flex justify-center mb-8">
            <div className="w-24 h-24 bg-stone-50 dark:bg-stone-800/50 rounded-full flex items-center justify-center border border-dashed border-stone-200 dark:border-stone-700 shadow-sm">
                <div className="opacity-80 scale-110">
                    {icon}
                </div>
            </div>
        </div>
      )}

      {/* Header */}
      <div className="text-center mb-8 space-y-2">
        <h2 className="text-2xl md:text-3xl font-bold text-stone-500 dark:text-stone-400">
          {data.title}
        </h2>
        {data.subtitle && (
          <p className="text-stone-400 dark:text-stone-600 text-sm font-medium tracking-wide uppercase">
            {data.subtitle}
          </p>
        )}
      </div>

      <div className="space-y-4">
        {/* Introduction Card */}
        <div className="bg-stone-50 dark:bg-stone-900/50 border border-stone-100 dark:border-stone-800 rounded-xl p-6 shadow-sm">
          <h3 className="font-bold text-stone-500 dark:text-stone-400 mb-2 text-lg">
            {data.introductionTitle}
          </h3>
          <p className="text-stone-400 dark:text-stone-500 text-sm leading-relaxed">
            {data.introduction}
          </p>
        </div>

        {/* Benefits Card */}
        <div className="bg-stone-50 dark:bg-stone-900/50 border border-stone-100 dark:border-stone-800 rounded-xl p-6 shadow-sm">
          <h3 className="font-bold text-stone-500 dark:text-stone-400 mb-4 text-lg">
            {data.benefitsTitle}
          </h3>
          <ul className="space-y-3">
            {data.benefits.map((benefit, index) => (
              <li key={index} className="flex items-start gap-3 text-sm text-stone-400 dark:text-stone-500">
                <span className="mt-0.5 text-stone-300 dark:text-stone-600 font-bold text-lg leading-none">✓</span>
                <span>{benefit}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Steps Card */}
        <div className="bg-stone-50 dark:bg-stone-900/50 border border-stone-100 dark:border-stone-800 rounded-xl p-6 shadow-sm">
          <h3 className="font-bold text-stone-500 dark:text-stone-400 mb-4 text-lg">
            {data.stepsTitle}
          </h3>
          <div className="space-y-3">
            {data.steps.map((step, index) => (
              <div key={index} className="text-sm text-stone-400 dark:text-stone-500 leading-relaxed">
                {step}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
