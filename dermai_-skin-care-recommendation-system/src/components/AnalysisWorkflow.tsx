import React, { useState, useRef, useEffect } from 'react';
import { Camera, Upload, RefreshCw, CheckCircle2, ChevronRight, Wind, Sun, Moon, Info, ShoppingBag, Leaf, Loader2, Play, Circle, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { analyzeSkin, AnalysisResult } from '../services/geminiService';
import { db } from '../lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { cn } from '../lib/utils';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null, user: any) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: user?.uid,
      email: user?.email,
      emailVerified: user?.emailVerified,
      isAnonymous: user?.isAnonymous,
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

interface AnalysisWorkflowProps {
  user: any;
  onComplete: () => void;
}

export default function AnalysisWorkflow({ user, onComplete }: AnalysisWorkflowProps) {
  const [step, setStep] = useState<'select' | 'camera' | 'processing' | 'results'>('select');
  const [image, setImage] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setIsCameraActive(true);
        setStep('camera');
      }
    } catch (err) {
      alert("Please allow camera access to use this feature.");
    }
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg');
        setImage(dataUrl);
        stopCamera();
        processImage(dataUrl);
      }
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      setIsCameraActive(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const dataUrl = reader.result as string;
        setImage(dataUrl);
        processImage(dataUrl);
      };
      reader.readAsDataURL(file);
    }
  };

  const processImage = async (dataUrl: string) => {
    setStep('processing');
    try {
      // Mock weather data for analysis context
      const weatherData = { temp: 28, condition: 'Sunny', humidity: 'High' };
      const analysis = await analyzeSkin(dataUrl, weatherData);
      setResult(analysis);
      
      // Save to Firebase
      const path = 'analysis';
      try {
        await addDoc(collection(db, path), {
          userId: user.uid,
          imageUrl: dataUrl,
          ...analysis,
          weather: weatherData,
          createdAt: serverTimestamp()
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path, user);
      }

      setStep('results');
      onComplete();
    } catch (err) {
      console.error("Analysis failed:", err);
      alert("Analysis failed. Please try again.");
      setStep('select');
    }
  };

  return (
    <div className="max-w-4xl mx-auto pb-20">
      <AnimatePresence mode="wait">
        {step === 'select' && (
          <motion.div 
            key="select"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="flex flex-col items-center justify-center min-h-[60vh] space-y-8"
          >
            <div className="text-center space-y-2">
              <h1 className="text-4xl font-black text-slate-900 tracking-tight">Ready for your skin scan?</h1>
              <p className="text-slate-500 max-w-sm mx-auto">Get insights into your skin health using our advanced vision models.</p>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 w-full max-w-xl">
              <button 
                onClick={startCamera}
                className="group relative flex flex-col items-center gap-4 rounded-3xl border-2 border-dashed border-slate-200 bg-white p-8 transition-all hover:border-teal-500 hover:bg-teal-50"
              >
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-100 text-teal-600 transition-transform group-hover:scale-110">
                  <Camera size={32} />
                </div>
                <div className="text-center">
                  <p className="font-bold text-slate-800">Use Camera</p>
                  <p className="text-xs text-slate-500 mt-1">Live scan your face</p>
                </div>
              </button>

              <label className="group relative cursor-pointer flex flex-col items-center gap-4 rounded-3xl border-2 border-dashed border-slate-200 bg-white p-8 transition-all hover:border-indigo-500 hover:bg-indigo-50">
                <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} />
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600 transition-transform group-hover:scale-110">
                  <Upload size={32} />
                </div>
                <div className="text-center">
                  <p className="font-bold text-slate-800">Upload Photo</p>
                  <p className="text-xs text-slate-500 mt-1">Select from gallery</p>
                </div>
              </label>
            </div>
          </motion.div>
        )}

        {step === 'camera' && (
          <motion.div 
            key="camera"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center min-h-[70vh] bg-black rounded-3xl overflow-hidden relative shadow-2xl"
          >
            <video ref={videoRef} autoPlay playsInline className="h-full w-full object-cover" />
            <canvas ref={canvasRef} className="hidden" />
            
            <div className="absolute bottom-10 flex items-center gap-8">
              <button 
                onClick={() => { stopCamera(); setStep('select'); }}
                className="h-12 w-12 flex items-center justify-center rounded-full bg-white/20 backdrop-blur-md text-white border border-white/30"
              >
                 <RefreshCw size={24} />
              </button>
              <button 
                onClick={capturePhoto}
                className="h-20 w-20 flex items-center justify-center rounded-full bg-white shadow-xl shadow-white/20 active:scale-95 transition-transform"
              >
                <div className="h-16 w-16 rounded-full border-4 border-slate-100" />
              </button>
              <div className="h-12 w-12" /> {/* Spacer */}
            </div>
            
            <div className="absolute top-6 left-6 text-white bg-black/40 backdrop-blur-md px-4 py-2 rounded-full border border-white/20 flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-rose-500 animate-pulse" />
              <span className="text-xs font-bold uppercase tracking-widest">Live View</span>
            </div>
          </motion.div>
        )}

        {step === 'processing' && (
          <motion.div 
            key="processing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col items-center justify-center min-h-[60vh] space-y-6"
          >
            <div className="relative">
              <motion.div 
                animate={{ rotate: 360 }}
                transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                className="h-32 w-32 rounded-full border-4 border-slate-100 border-t-teal-600"
              />
              <div className="absolute inset-0 flex items-center justify-center">
                 <Loader2 className="animate-spin text-teal-600" size={32} />
              </div>
            </div>
            <div className="text-center space-y-2">
              <h2 className="text-2xl font-bold text-slate-800">Analyzing Your Skin...</h2>
              <p className="text-slate-500 max-w-xs">Our AI is detecting skin type, concerns, and building your personalized routine.</p>
            </div>
            {image && (
              <div className="h-40 w-40 rounded-2xl overflow-hidden border-2 border-teal-100 p-1 bg-white">
                <img src={image} alt="Process" className="h-full w-full object-cover rounded-xl" />
              </div>
            )}
          </motion.div>
        )}

        {step === 'results' && result && (
          <motion.div 
            key="results"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
          >
            <div className="flex flex-col md:flex-row gap-8 items-start">
               <div className="w-full md:w-1/3 sticky top-4">
                  <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
                    <img src={image!} alt="Your result" className="w-full aspect-square object-cover" />
                    <div className="p-6 space-y-4">
                       <div className="flex items-center justify-between">
                          <h3 className="text-sm font-bold text-slate-500 uppercase tracking-widest leading-none">Detection Result</h3>
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-700">
                             <CheckCircle2 size={12} />
                             Verified
                          </span>
                       </div>
                       <div>
                          <p className="text-3xl font-black text-slate-900">{result.skinType}</p>
                          <p className="text-slate-500 text-sm">Skin Type Detected</p>
                       </div>
                       <div className="space-y-2">
                         <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Main Concerns</p>
                         <div className="flex flex-wrap gap-2">
                           {result.concerns.map(c => (
                             <span key={c} className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 capitalize">
                               {c}
                             </span>
                           ))}
                         </div>
                       </div>
                    </div>
                  </div>
                  
                  <button 
                    onClick={() => setStep('select')}
                    className="mt-6 w-full flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-6 py-4 text-white font-bold transition-all hover:bg-slate-800"
                  >
                    <RefreshCw size={20} />
                    New Analysis
                  </button>
               </div>

               <div className="flex-1 space-y-10">
                  {/* Routine Section */}
                  <section className="space-y-6">
                    <h2 className="text-2xl font-bold text-slate-900">Your Personalized Routine</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                       <div className="rounded-3xl bg-amber-50/50 border border-amber-100 p-6 space-y-4">
                          <div className="flex items-center gap-3 text-amber-600">
                             <Sun size={24} />
                             <h3 className="font-bold text-lg">Morning (AM)</h3>
                          </div>
                          <ul className="space-y-3">
                             {result.morningRoutine.map((step, idx) => (
                               <li key={idx} className="flex gap-3 text-sm text-slate-700">
                                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-200 text-[10px] font-bold text-amber-800">
                                    {idx + 1}
                                  </span>
                                  {step}
                               </li>
                             ))}
                          </ul>
                       </div>

                       <div className="rounded-3xl bg-indigo-50/50 border border-indigo-100 p-6 space-y-4">
                          <div className="flex items-center gap-3 text-indigo-600">
                             <Moon size={24} />
                             <h3 className="font-bold text-lg">Night (PM)</h3>
                          </div>
                          <ul className="space-y-3">
                             {result.nightRoutine.map((step, idx) => (
                               <li key={idx} className="flex gap-3 text-sm text-slate-700">
                                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-200 text-[10px] font-bold text-indigo-800">
                                    {idx + 1}
                                  </span>
                                  {step}
                               </li>
                             ))}
                          </ul>
                       </div>
                    </div>
                  </section>

                  {/* Recommendations */}
                  <section className="space-y-6">
                    <div className="flex items-center justify-between">
                      <h2 className="text-2xl font-bold text-slate-900">Product Recommendations</h2>
                      <ShoppingBag className="text-slate-400" />
                    </div>
                    <div className="space-y-4">
                       {result.recommendations.map((prod, idx) => (
                         <div key={idx} className="group flex flex-col sm:flex-row items-start sm:items-center gap-4 rounded-3xl bg-white border border-slate-100 p-5 shadow-sm transition-all hover:border-teal-200 hover:shadow-md">
                            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
                               <Sparkles size={24} />
                            </div>
                            <div className="flex-1 min-w-0">
                               <div className="flex items-center justify-between">
                                  <h4 className="font-bold text-slate-800 truncate">{prod.name}</h4>
                                  <span className="text-xs font-bold text-teal-600">{prod.brand}</span>
                               </div>
                               <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{prod.description}</p>
                               <div className="flex items-center gap-2 mt-2">
                                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600 uppercase tracking-tighter">
                                    {prod.type}
                                  </span>
                                  <span className="text-[10px] font-bold text-slate-400">{prod.price}</span>
                               </div>
                            </div>
                            <div className="flex flex-row sm:flex-col gap-2 w-full sm:w-auto">
                               <a 
                                 href={`https://www.amazon.in/s?k=${encodeURIComponent(prod.brand + ' ' + prod.name)}`}
                                 target="_blank"
                                 rel="noreferrer"
                                 className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-3 py-2 text-[10px] font-bold text-amber-900 transition-colors hover:bg-amber-500"
                               >
                                 <ShoppingBag size={14} />
                                 Amazon
                               </a>
                               <a 
                                 href={`https://www.flipkart.com/search?q=${encodeURIComponent(prod.brand + ' ' + prod.name)}`}
                                 target="_blank"
                                 rel="noreferrer"
                                 className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-[10px] font-bold text-white transition-colors hover:bg-blue-700"
                               >
                                 <ShoppingBag size={14} />
                                 Flipkart
                               </a>
                            </div>
                         </div>
                       ))}
                    </div>
                  </section>

                  {/* Indian & Weather Tips */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                     <section className="space-y-4">
                        <div className="flex items-center gap-3 text-emerald-600">
                          <Leaf size={20} />
                          <h2 className="text-xl font-bold uppercase tracking-tight">Ancient Wisdom</h2>
                        </div>
                        <div className="rounded-3xl border border-emerald-100 bg-emerald-50/20 p-6 space-y-4">
                           <div className="space-y-2">
                              <p className="text-xs font-bold text-emerald-800/60 uppercase">Home Remedy</p>
                              <p className="text-sm font-medium text-slate-700 italic">" {result.indianSkincare.homeRemedies[0]} "</p>
                           </div>
                           <div className="space-y-2">
                              <p className="text-xs font-bold text-emerald-800/60 uppercase">Ayurvedic Tip</p>
                              <ul className="space-y-2">
                                 {result.indianSkincare.ayurvedicTips.map((tip, idx) => (
                                   <li key={idx} className="text-xs text-slate-600 flex gap-2">
                                      <div className="mt-1 h-1 w-1 shrink-0 rounded-full bg-emerald-400" />
                                      {tip}
                                   </li>
                                 ))}
                              </ul>
                           </div>
                        </div>
                     </section>

                     <section className="space-y-4">
                        <div className="flex items-center gap-3 text-sky-600">
                          <Wind size={20} />
                          <h2 className="text-xl font-bold uppercase tracking-tight">Weather Guard</h2>
                        </div>
                        <div className="rounded-3xl border border-sky-100 bg-sky-50/20 p-6 space-y-4">
                           {result.weatherTips.map((tip, idx) => (
                             <div key={idx} className="flex gap-4 items-start">
                                <div className="p-2 rounded-xl bg-sky-100 text-sky-600 shrink-0">
                                   <Info size={16} />
                                </div>
                                <p className="text-xs font-medium text-slate-700 leading-relaxed">{tip}</p>
                             </div>
                           ))}
                        </div>
                     </section>
                  </div>
               </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
