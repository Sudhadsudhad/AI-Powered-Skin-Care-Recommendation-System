import React from 'react';
import { Camera, ArrowRight, History, Sparkles, TrendingUp, ShieldCheck } from 'lucide-react';
import { motion } from 'motion/react';
import { format } from 'date-fns';

interface DashboardHomeProps {
  history: any[];
  onStartAnalysis: () => void;
}

export default function DashboardHome({ history, onStartAnalysis }: DashboardHomeProps) {
  const lastAnalysis = history[0];

  return (
    <div className="max-w-6xl mx-auto space-y-10">
      <header>
        <h1 className="text-3xl font-bold text-slate-900">Welcome to DermAI</h1>
        <p className="text-slate-500">Your personal AI dermatologist companion.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          {/* Main Action Card */}
          <div className="relative overflow-hidden rounded-3xl bg-teal-600 p-8 text-white shadow-xl">
            <div className="relative z-10 max-w-sm space-y-4">
              <h2 className="text-2xl font-bold">New Skin Analysis</h2>
              <p className="text-teal-50 opacity-90">
                Upload a photo to detect your skin type and get a personalized routine in seconds.
              </p>
              <button
                onClick={onStartAnalysis}
                className="group flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-teal-700 transition-all hover:bg-teal-50 active:scale-95"
              >
                Scan Now
                <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
              </button>
            </div>
            {/* Abstract Background Shapes */}
            <div className="absolute -right-10 -top-10 h-64 w-64 rounded-full bg-teal-500/30 blur-3xl"></div>
            <div className="absolute bottom-0 right-0 p-4 opacity-20">
               <Camera size={140} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
             <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                  <TrendingUp size={20} />
                </div>
                <h3 className="font-semibold text-slate-800">Track Progress</h3>
                <p className="text-sm text-slate-500 mt-1">Monitor how your skin changes over time with our history tracking.</p>
             </div>
             <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
                  <ShieldCheck size={20} />
                </div>
                <h3 className="font-semibold text-slate-800">Expert Guidance</h3>
                <p className="text-sm text-slate-500 mt-1">Get recommendations based on the latest dermatological science.</p>
             </div>
          </div>
        </div>

        {/* Sidebar Mini-History / Stats */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
              <History size={18} className="text-teal-600" />
              Recent Analysis
            </h3>
            {lastAnalysis ? (
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                   <div className="h-16 w-16 overflow-hidden rounded-xl border border-slate-100 shadow-sm">
                     <img src={lastAnalysis.imageUrl} alt="Analysis" className="h-full w-full object-cover" />
                   </div>
                   <div>
                     <p className="font-bold text-slate-800">{lastAnalysis.skinType} Skin</p>
                     <p className="text-xs text-slate-500">
                       {format(
                         lastAnalysis.createdAt?.toDate ? lastAnalysis.createdAt.toDate() : new Date(lastAnalysis.createdAt), 
                         'MMM d, h:mm a'
                       )}
                     </p>
                   </div>
                </div>
                <div className="flex flex-wrap gap-2">
                   {lastAnalysis.concerns?.slice(0, 3).map((c: string) => (
                     <span key={c} className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                       {c}
                     </span>
                   ))}
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-400 text-center py-4 italic">No history yet. Start your first analysis!</p>
            )}
          </div>
          
          <div className="rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 p-6 text-white shadow-lg">
             <div className="flex items-center gap-2 mb-2 text-teal-400">
                <Sparkles size={16} />
                <span className="text-[10px] font-bold uppercase tracking-widest leading-none">Smart Tip</span>
             </div>
             <p className="text-sm font-medium leading-relaxed">
               Always apply sunscreen even on cloudy days. UV rays can penetrate through clouds and cause premature aging.
             </p>
          </div>
        </div>
      </div>
    </div>
  );
}
