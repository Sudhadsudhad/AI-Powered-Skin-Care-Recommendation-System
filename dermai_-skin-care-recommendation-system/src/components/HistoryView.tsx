import React, { useState } from 'react';
import { History, Calendar, ArrowRight, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { motion } from 'motion/react';
import { auth, db } from '../lib/firebase';
import { doc, deleteDoc } from 'firebase/firestore';
import { cn } from '../lib/utils';

interface HistoryViewProps {
  history: any[];
  onRefresh: () => void;
  onRemove: (id: string) => void;
}

export default function HistoryView({ history, onRefresh, onRemove }: HistoryViewProps) {
  const [selected, setSelected] = useState<any | null>(null);

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!auth.currentUser) {
      alert("You must be logged in to delete records.");
      return;
    }

    if (confirm("Permanently delete this scan from your history?")) {
      try {
        const response = await fetch('/api/analysis/delete', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            id: id,
            userId: auth.currentUser.uid
          }),
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || result.details || 'Failed to delete record');
        }

        // Instant removal from state
        onRemove(id);
        
        // Deselect if viewing
        if (selected?.id === id) setSelected(null);
        
        // Sync with server (with a tiny delay to allow for indexing consistency)
        setTimeout(() => {
          onRefresh();
        }, 500);

      } catch (err: any) {
        console.error("Delete operation failed:", err);
        alert(`Error: ${err.message}`);
        // Refresh to ensure UI matches DB state if something went wrong
        onRefresh();
      }
    }
  };

  const handleClearAll = async () => {
    if (history.length === 0 || !auth.currentUser) return;
    
    if (confirm(`Are you sure you want to delete all ${history.length} records? This action cannot be undone.`)) {
      try {
        const deletePromises = history.map(item => 
          fetch('/api/analysis/delete', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              id: item.id,
              userId: auth.currentUser!.uid
            }),
          })
        );
        
        const results = await Promise.all(deletePromises);
        const failed = results.find(r => !r.ok);
        if (failed) {
          throw new Error('Some records failed to delete');
        }
        
        onRefresh();
      } catch (err: any) {
        console.error("Error clearing history:", err);
        alert(`Failed to clear all history: ${err.message}`);
      }
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Analysis History</h1>
          <p className="text-slate-500">Review your past skin checks and tracked changes.</p>
        </div>
        {history.length > 0 && (
          <button
            onClick={handleClearAll}
            className="flex items-center gap-2 rounded-xl bg-rose-50 px-4 py-2 text-sm font-bold text-rose-600 transition-colors hover:bg-rose-100"
          >
            <Trash2 size={16} />
            Clear All History
          </button>
        )}
      </header>

      {history.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-20 bg-white rounded-3xl border border-dashed border-slate-200">
           <History size={48} className="text-slate-200 mb-4" />
           <p className="text-slate-500 font-medium">No skin analyses yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
           {history.map((item) => (
             <div 
               key={item.id}
               className="group flex items-center gap-6 rounded-2xl bg-white p-4 border border-slate-100 shadow-sm hover:border-teal-200 transition-all cursor-pointer"
               onClick={() => setSelected(item)}
             >
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-slate-50 border border-slate-200">
                   <img src={item.imageUrl} alt="Scan" className="h-full w-full object-cover" />
                </div>
                
                <div className="flex-1 min-w-0">
                   <div className="flex items-center gap-2 mb-1">
                      <span className={cn(
                        "rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-tight",
                        item.skinType === 'Oily' ? "bg-amber-100 text-amber-700" :
                        item.skinType === 'Dry' ? "bg-sky-100 text-sky-700" :
                        item.skinType === 'Acne' ? "bg-rose-100 text-rose-700" :
                        "bg-emerald-100 text-emerald-700"
                      )}>
                        {item.skinType}
                      </span>
                      <span className="text-[10px] text-slate-400 font-medium flex items-center gap-1">
                        <Calendar size={10} />
                        {format(
                          item.createdAt?.toDate ? item.createdAt.toDate() : new Date(item.createdAt), 
                          'MMM d, yyyy'
                        )}
                      </span>
                   </div>
                   <h4 className="font-bold text-slate-800 flex items-center gap-2">
                     Analysis on {format(
                       item.createdAt?.toDate ? item.createdAt.toDate() : new Date(item.createdAt), 
                       'h:mm a'
                     )}
                   </h4>
                   <div className="flex gap-2 mt-2">
                      {item.concerns?.slice(0, 3).map((c: string) => (
                        <span key={c} className="text-[10px] text-slate-500 bg-slate-50 px-2 py-0.5 rounded border border-slate-100 capitalize">
                          {c}
                        </span>
                      ))}
                   </div>
                </div>

                <div className="flex items-center gap-4 opacity-0 group-hover:opacity-100 transition-opacity">
                   <button 
                     onClick={(e) => handleDelete(item.id, e)}
                     className="p-2 rounded-full text-slate-300 hover:text-rose-500 hover:bg-rose-50 transition-colors"
                   >
                      <Trash2 size={20} />
                   </button>
                   <div className="h-10 w-10 flex items-center justify-center rounded-full bg-slate-50 text-slate-400">
                      <ArrowRight size={20} />
                   </div>
                </div>
             </div>
           ))}
        </div>
      )}
    </div>
  );
}
