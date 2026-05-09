/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Sprout, 
  Droplets, 
  FlaskConical, 
  Leaf, 
  ChevronRight, 
  Search, 
  Info,
  CheckCircle2,
  AlertCircle,
  Loader2,
  TreePine,
  Wind,
  Compass,
  ArrowRight,
  Sparkles,
  Zap,
  Bot,
  MapPin,
  Calendar,
  History,
  Download,
  Copy,
  Trash2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { getAgriculturalAdvice, SoilData, AgriculturalAdvice } from './services/geminiService';
import { ChatAssistant } from './components/ChatAssistant';

const InputField = ({ label, icon: Icon, value, onChange, min, max, step, placeholder, unit }: {
  label: string;
  icon: any;
  value: number;
  onChange: (val: number) => void;
  min: number;
  max: number;
  step: number;
  placeholder: string;
  unit?: string;
}) => (
  <div className="flex flex-col gap-2">
    <label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
      <Icon size={16} className="text-emerald-600" />
      {label} {unit && <span className="text-slate-400 font-normal italic">({unit})</span>}
    </label>
    <div className="relative">
      <input
        type="number"
        value={value || ''}
        onChange={(e) => {
          const val = e.target.value === '' ? 0 : parseFloat(e.target.value);
          onChange(isNaN(val) ? 0 : val);
        }}
        min={min}
        max={max}
        step={step}
        placeholder={placeholder}
        className="input-field"
      />
    </div>
  </div>
);

const SkeletonResults = () => (
  <div className="space-y-12 w-full">
    {/* Summary Skeleton */}
    <div className="bg-slate-100 p-10 rounded-[2.5rem] space-y-4">
      <div className="h-3 w-32 shimmer rounded-full" />
      <div className="h-8 w-full shimmer rounded-xl" />
      <div className="h-8 w-3/4 shimmer rounded-xl" />
    </div>

    {/* Crops Skeleton */}
    <div className="space-y-6">
      <div className="h-4 w-40 shimmer rounded-full" />
      {[1, 2, 3].map((i) => (
        <div key={i} className="bg-white border border-slate-100 p-8 rounded-3xl flex flex-col md:flex-row justify-between gap-6">
          <div className="space-y-4 flex-1">
            <div className="h-8 w-48 shimmer rounded-lg" />
            <div className="h-4 w-full shimmer rounded-md" />
            <div className="flex gap-2">
              <div className="h-6 w-20 shimmer rounded-xl" />
              <div className="h-6 w-24 shimmer rounded-xl" />
            </div>
          </div>
          <div className="h-24 w-24 shimmer rounded-2xl shrink-0" />
        </div>
      ))}
    </div>
  </div>
);

export default function App() {
  const [data, setData] = useState<SoilData>({
    n: 50,
    p: 50,
    k: 50,
    ph: 6.5,
    moisture: 30,
    region: 'Temperate',
    season: 'Spring'
  });
  const [advice, setAdvice] = useState<AgriculturalAdvice | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const [history, setHistory] = useState<(SoilData & { id: string, date: string, status?: string })[]>(() => {
    const saved = localStorage.getItem('agrowise_history');
    return saved ? JSON.parse(saved) : [];
  });

  const saveToHistory = (newData: SoilData, status: string) => {
    const item = { ...newData, id: Math.random().toString(36).substr(2, 9), date: new Date().toLocaleDateString(), status };
    const updatedHistory = [item, ...history].slice(0, 5);
    setHistory(updatedHistory);
    localStorage.setItem('agrowise_history', JSON.stringify(updatedHistory));
  };

  const clearHistory = () => {
    setHistory([]);
    localStorage.removeItem('agrowise_history');
  };

  const resetAll = () => {
    setData({
      n: 50,
      p: 50,
      k: 50,
      ph: 6.5,
      moisture: 30,
      region: 'Temperate',
      season: 'Spring'
    });
    setAdvice(null);
    setError(null);
    setHistory([]);
    setResetKey(prev => prev + 1);
    localStorage.removeItem('agrowise_history');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const downloadReport = () => {
    if (!advice) return;
    const text = `AgroWise Soil Analysis Report - ${new Date().toLocaleDateString()}\n\n` +
      `SOIL PROFILE:\n` +
      `N: ${data.n} mg/kg, P: ${data.p} mg/kg, K: ${data.k} mg/kg\n` +
      `pH: ${data.ph}, Moisture: ${data.moisture}%\n` +
      `Region: ${data.region}, Season: ${data.season}\n\n` +
      `EXECUTIVE SUMMARY:\n${advice.generalAdvice}\n\n` +
      `SOIL HEALTH STATUS: ${advice.soilHealthStatus}\n\n` +
      `RECOMMENDED CROPS:\n` +
      advice.crops.map(c => `- ${c.cropName}: ${c.description}\n  Tips: ${c.growingTips.join(', ')}`).join('\n\n') +
      `\n\nFERTILIZERS:\n` +
      advice.fertilizers.map(f => `- ${f.fertilizerName}: ${f.reason}\n  Guide: ${f.applicationGuide}`).join('\n\n');
    
    const element = document.createElement("a");
    const file = new Blob([text], {type: 'text/plain'});
    element.href = URL.createObjectURL(file);
    element.download = "agrowise_report.txt";
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Simple validation for NPK and pH
    if (data.n < 0 || data.p < 0 || data.k < 0) {
      setError('NPK values cannot be negative.');
      return;
    }
    if (data.ph < 0 || data.ph > 14) {
      setError('Soil pH must be between 0 and 14.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const result = await getAgriculturalAdvice(data);
      setAdvice(result);
      saveToHistory(data, result.soilHealthStatus);
      
      setTimeout(() => {
        const element = document.getElementById('results-section');
        if (element) {
          const headerOffset = 100;
          const elementPosition = element.getBoundingClientRect().top;
          const offsetPosition = elementPosition + window.scrollY - headerOffset;

          window.scrollTo({
            top: offsetPosition,
            behavior: 'smooth'
          });
        }
      }, 100);
    } catch (err) {
      setError('Communication error with AI advisor. Please verify your connection.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen">
      {/* Background Decor - Simplified */}
      <div className="fixed inset-0 pointer-events-none -z-10 bg-slate-50">
        <div className="absolute top-0 right-0 w-1/3 h-1/3 bg-emerald-100/20 rounded-full blur-[80px]" />
      </div>

      <main className="max-w-6xl mx-auto px-6 pt-12 pb-24 relative z-0">
        {/* Header */}
        <nav className="flex items-center justify-between mb-12">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-emerald-600 rounded-lg flex items-center justify-center text-white shadow-lg shadow-emerald-600/20">
              <Sprout size={20} />
            </div>
            <h1 className="text-xl font-black tracking-tight text-slate-900 uppercase">Agro<span className="text-emerald-600">Wise</span></h1>
          </div>
          <div className="hidden md:flex items-center gap-6 text-[10px] font-black uppercase tracking-widest text-slate-400">
            <span className="flex items-center gap-2"><Sparkles size={14} className="text-emerald-500" /> AI-Driven</span>
            <span className="flex items-center gap-2"><CheckCircle2 size={14} className="text-emerald-500" /> Scientific</span>
          </div>
        </nav>

        <header className="mb-16 text-center space-y-4">
          <motion.h2 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-6xl font-black text-slate-900 tracking-tight max-w-3xl mx-auto leading-none"
          >
            Sustainable <span className="gradient-text">Yields</span> Optimized.
          </motion.h2>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="text-lg text-slate-500 max-w-xl mx-auto font-medium"
          >
            Enter soil metrics for precision-engineered crop strategies.
          </motion.p>
        </header>

        {/* Input & Form */}
        <div id="analyze-form" className="grid lg:grid-cols-[400px,1fr] gap-12 items-start mb-24 relative">
          <motion.section 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="glass-card rounded-[2rem] p-6 lg:p-8 lg:sticky lg:top-12 z-20 shadow-xl shadow-emerald-900/5 h-fit"
          >
            <div className="flex items-center gap-3 mb-8">
              <FlaskConical size={20} className="text-emerald-600" />
              <h3 className="text-lg font-bold text-slate-800">Soil Parameters</h3>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <InputField label="Nitrogen" icon={Leaf} value={data.n} unit="N"
                  onChange={(n) => setData(prev => ({ ...prev, n }))} min={0} max={500} step={1} placeholder="50" />
                <InputField label="Phosphorus" icon={Droplets} value={data.p} unit="P"
                  onChange={(p) => setData(prev => ({ ...prev, p }))} min={0} max={500} step={1} placeholder="50" />
                <InputField label="Potassium" icon={Zap} value={data.k} unit="K"
                  onChange={(k) => setData(prev => ({ ...prev, k }))} min={0} max={500} step={1} placeholder="50" />
                <InputField label="Soil pH" icon={FlaskConical} value={data.ph}
                  onChange={(ph) => setData(prev => ({ ...prev, ph }))} min={0} max={14} step={0.1} placeholder="6.5" />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                    <MapPin size={16} className="text-emerald-600" />
                    Region
                  </label>
                  <select 
                    value={data.region}
                    onChange={(e) => setData(prev => ({ ...prev, region: e.target.value }))}
                    className="input-field py-2.5"
                  >
                    <option value="Temperate">Temperate</option>
                    <option value="Tropical">Tropical</option>
                    <option value="Arid">Arid</option>
                    <option value="Mediterranean">Mediterranean</option>
                    <option value="Subtropical">Subtropical</option>
                  </select>
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                    <Calendar size={16} className="text-emerald-600" />
                    Season
                  </label>
                  <select 
                    value={data.season}
                    onChange={(e) => setData(prev => ({ ...prev, season: e.target.value }))}
                    className="input-field py-2.5"
                  >
                    <option value="Spring">Spring</option>
                    <option value="Summer">Summer</option>
                    <option value="Autumn">Autumn</option>
                    <option value="Winter">Winter</option>
                    <option value="Monsoon">Monsoon</option>
                  </select>
                </div>
              </div>

              <InputField label="Moisture" icon={Droplets} value={data.moisture} unit="%"
                onChange={(moisture) => setData(prev => ({ ...prev, moisture }))} min={0} max={100} step={1} placeholder="30" />

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-slate-900 hover:bg-emerald-600 text-white font-bold py-4 rounded-xl shadow-lg hover:shadow-emerald-600/20 transition-all duration-300 flex items-center justify-center gap-3 active:scale-[0.98] disabled:opacity-50"
                >
                  {loading ? <Loader2 className="animate-spin" /> : "Analyze Soil Profile"}
                </button>

                {advice && (
                  <button
                    type="button"
                    onClick={resetAll}
                    className="w-full mt-3 text-slate-400 hover:text-red-500 font-bold py-2 rounded-xl transition-all text-xs flex items-center justify-center gap-2"
                  >
                    <Trash2 size={14} /> Clear All Parameters & Results
                  </button>
                )}
              </div>

              {error && (
                <div className="p-4 bg-red-50 text-red-600 rounded-xl text-xs font-bold border border-red-100 flex items-center gap-2">
                  <AlertCircle size={16} /> {error}
                </div>
              )}
            </form>

            {history.length > 0 && (
              <div className="mt-12 pt-8 border-t border-slate-100">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                    <History size={16} /> Recent Scans
                  </h4>
                  <button onClick={clearHistory} className="text-slate-400 hover:text-red-500 transition-colors">
                    <Trash2 size={14} />
                  </button>
                </div>
                <div className="space-y-3">
                  {history.map((item) => (
                    <button 
                      key={item.id}
                      onClick={() => setData(item)}
                      className="w-full text-left p-3 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-100 transition-all group"
                    >
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-medium text-slate-600">{item.date} • {item.region}</span>
                        <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                          item.status === 'Excellent' ? 'bg-emerald-100 text-emerald-700' :
                          item.status === 'Good' ? 'bg-blue-100 text-blue-700' :
                          item.status === 'Fair' ? 'bg-amber-100 text-amber-700' :
                          'bg-red-100 text-red-700'
                        }`}>
                          {item.status || 'Scanned'}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono mt-1 group-hover:text-emerald-500 transition-colors">
                        N:{item.n} P:{item.p} K:{item.k} pH:{item.ph}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </motion.section>

          {/* Results Area */}
          <section id="results-section" className="relative min-h-[300px]">
            <AnimatePresence mode="wait">
              {loading ? (
                <motion.div
                  key="loading"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="w-full"
                >
                  <SkeletonResults />
                </motion.div>
              ) : !advice ? (
                <motion.div 
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="w-full flex flex-col items-center justify-center py-20 bg-slate-50/10 rounded-[2rem] border border-dashed border-slate-200"
                >
                  <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center mb-4 shadow-xs border border-slate-100">
                    <Compass size={20} className="text-slate-300" />
                  </div>
                  <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 mb-1">System Idle</h3>
                  <p className="text-slate-400 text-[10px] font-medium text-center max-w-[180px]">Fill in the soil parameters to activate the advisory module.</p>
                </motion.div>
              ) : (
                <motion.div 
                  key="results"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ type: 'spring', damping: 25, stiffness: 120 }}
                  className="space-y-12 w-full"
                >
                   <div className="flex justify-end -mb-8">
                     <button 
                       onClick={resetAll}
                       className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-400 hover:text-red-500 hover:border-red-100 rounded-xl text-xs font-bold transition-all shadow-sm active:scale-95"
                     >
                       <Trash2 size={14} /> Clear Analysis
                     </button>
                   </div>

                   {/* Summary */}
                   <div className="bg-emerald-950 text-white p-6 md:p-10 rounded-[2rem] md:rounded-[2.5rem] shadow-xl relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
                      <Sparkles size={120} />
                    </div>
                    <div className="relative z-10">
                      <div className="flex justify-between items-start mb-6">
                        <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400 block pt-1">Strategic Executive Summary</span>
                        <div className="flex gap-2">
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              const text = `AgroWise Analysis: ${advice.generalAdvice}`;
                              navigator.clipboard.writeText(text);
                            }}
                            className="p-2.5 hover:bg-white/10 rounded-xl transition-all text-emerald-400 border border-white/5 active:scale-90"
                            title="Copy Summary"
                          >
                            <Copy size={18} />
                          </button>
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              downloadReport();
                            }}
                            className="p-2.5 hover:bg-white/10 rounded-xl transition-all text-emerald-400 border border-white/5 active:scale-90"
                            title="Download Full Report"
                          >
                            <Download size={18} />
                          </button>
                        </div>
                      </div>
                      <p className="text-xl md:text-2xl font-medium leading-relaxed italic pr-4">"{advice.generalAdvice}"</p>
                      <div className="mt-6 flex items-center gap-3">
                        <span className="text-[10px] font-black uppercase text-emerald-500/50">Soil Health:</span>
                        <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase ${
                          advice.soilHealthStatus === 'Excellent' ? 'bg-emerald-500/20 text-emerald-400' :
                          advice.soilHealthStatus === 'Good' ? 'bg-blue-500/20 text-blue-400' :
                          advice.soilHealthStatus === 'Fair' ? 'bg-amber-500/20 text-amber-400' :
                          'bg-red-500/20 text-red-400'
                        }`}>
                          {advice.soilHealthStatus}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Crops */}
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-black uppercase tracking-widest text-slate-400">Crop Suitability Index</h3>
                      <div className="h-[1px] flex-1 mx-6 bg-slate-100" />
                    </div>
                    <div className="grid gap-6">
                      {advice.crops.map((crop, idx) => (
                        <motion.div 
                          key={crop.cropName}
                          initial={{ opacity: 0, scale: 0.98 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: idx * 0.1 }}
                          className="glass-card glass-card-hover p-8 rounded-3xl"
                        >
                          <div className="flex flex-col md:flex-row justify-between gap-6">
                            <div className="space-y-4 flex-1">
                              <div className="flex items-center gap-4">
                                <h4 className="text-3xl font-black tracking-tight text-slate-900">{crop.cropName}</h4>
                                <div className="px-3 py-1 bg-emerald-50 text-emerald-700 text-[10px] font-black rounded-lg">SUITABLE</div>
                              </div>
                              <p className="text-slate-500 font-medium leading-relaxed">{crop.description}</p>
                              <div className="flex flex-wrap gap-2">
                                {crop.growingTips.map((tip, tIdx) => (
                                  <div key={tIdx} className="bg-slate-50 text-slate-600 px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-2 border border-slate-100">
                                    <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full" /> {tip}
                                  </div>
                                ))}
                              </div>
                            </div>
                            <div className="flex flex-col items-center justify-center p-6 bg-slate-50 rounded-2xl min-w-[120px]">
                               <div className="text-[10px] font-black text-slate-400 uppercase mb-1">Match Grade</div>
                               <div className="text-4xl font-black text-slate-900 tabular-nums">{crop.suitabilityScore}%</div>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>

                  {/* Fertilizers */}
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-black uppercase tracking-widest text-slate-400">Soil Amendment Strategy</h3>
                      <div className="h-[1px] flex-1 mx-6 bg-slate-100" />
                    </div>
                    <div className="grid md:grid-cols-2 gap-6">
                      {advice.fertilizers.map((fert, idx) => (
                        <div key={idx} className="glass-card p-6 rounded-3xl bg-emerald-50/20 border-emerald-100/50">
                           <h4 className="text-xl font-bold text-emerald-900 mb-2 flex items-center gap-2">
                             <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-600">
                               <Info size={16} />
                             </div>
                             {fert.fertilizerName}
                           </h4>
                           <p className="text-sm text-emerald-800/70 font-medium mb-4">{fert.reason}</p>
                           <div className="bg-white p-4 rounded-2xl text-xs leading-relaxed font-medium text-slate-500 shadow-xs border border-emerald-100/30">
                              <span className="text-emerald-700 font-bold block mb-1 uppercase tracking-tighter text-[9px]">Implementation Protocol</span>
                              {fert.applicationGuide}
                           </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </section>
        </div>
      </main>

      <ChatAssistant key={resetKey} soilContext={data} />

      <footer className="bg-white border-t border-slate-100 py-12">
        <div className="max-w-6xl mx-auto px-6 text-center">
          <h1 className="text-xl font-bold tracking-tight text-slate-300 uppercase mb-2">AgroWise Intelligence</h1>
          <p className="text-xs font-medium text-slate-400 uppercase tracking-[0.2em]">© 2026 Modern Agricultural Solutions Hub</p>
        </div>
      </footer>
    </div>
  );
}
