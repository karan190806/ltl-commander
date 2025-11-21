import React, { useState, useRef, useEffect } from 'react';
import { Play, RotateCcw, Command, Terminal, BrainCircuit, Info, CheckCircle2, AlertTriangle, Loader2, Settings2, ChevronDown, Zap, Map, Trash, Box } from 'lucide-react';
import World3D from './components/World3D';
import { EXAMPLES, DATASETS, SUGGESTIONS } from './constants';
import { generateMission } from './services/mockEngine';
import { ExecutionPlan, LTLResult, SimulationStatus, Dataset } from './types';

function App() {
  const [inputText, setInputText] = useState("Go to blue room, but first swing by landmark 1");
  const [status, setStatus] = useState<SimulationStatus>(SimulationStatus.IDLE);
  const [ltlResult, setLtlResult] = useState<LTLResult | null>(null);
  const [executionPlan, setExecutionPlan] = useState<ExecutionPlan | null>(null);
  const [currentDataset, setCurrentDataset] = useState<Dataset>(Dataset.DRONE_NAV);
  const [simSpeed, setSimSpeed] = useState(1);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleTranslateAndExecute = async () => {
    if (!inputText.trim()) return;

    setStatus(SimulationStatus.TRANSLATING);
    setLtlResult(null);
    setExecutionPlan(null);

    try {
      // Call Gemini for the full mission generation (Translation + Planning)
      const { ltl, plan } = await generateMission(inputText);
      
      // Step 1: Show Translation Result
      setLtlResult(ltl);
      
      // Transition to Planning (Visual effect)
      setStatus(SimulationStatus.PLANNING);
      await new Promise(resolve => setTimeout(resolve, 800)); // Brief pause for UX to let user see the LTL

      // Step 2: Show Plan & Execute
      setExecutionPlan(plan);
      setStatus(SimulationStatus.EXECUTING);
      
      // Auto-finish based on duration and speed
      const totalDuration = (plan.estimatedDuration * 1000) / simSpeed;
      
      // Safety timeout to ensure completion state is reached
      setTimeout(() => {
        setStatus(prev => prev === SimulationStatus.EXECUTING ? SimulationStatus.COMPLETED : prev);
      }, totalDuration + 1500);

    } catch (e) {
      console.error("Mission Generation Failed:", e);
      setStatus(SimulationStatus.FAILED);
    }
  };

  const handleReset = () => {
    setStatus(SimulationStatus.IDLE);
    setExecutionPlan(null);
  };

  const insertToken = (token: string) => {
    if (!textareaRef.current) return;
    const start = textareaRef.current.selectionStart;
    const end = textareaRef.current.selectionEnd;
    const text = inputText;
    const newText = text.substring(0, start) + token + text.substring(end);
    setInputText(newText);
    
    // Re-focus
    setTimeout(() => {
        textareaRef.current?.focus();
        textareaRef.current?.setSelectionRange(start + token.length, start + token.length);
    }, 10);
  };

  return (
    <div className="h-screen max-h-screen bg-black text-zinc-200 flex flex-col font-sans overflow-hidden selection:bg-white selection:text-black">
      {/* Header */}
      <header className="h-14 border-b border-zinc-800 bg-black flex items-center justify-between px-6 shrink-0 z-20">
        <div className="flex items-center gap-3">
          <div className="p-1.5 bg-zinc-800 rounded-lg border border-zinc-700">
            <BrainCircuit className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-base tracking-tight text-white">Linear Temporal Logic Simulation</h1>
          </div>
        </div>
        
        {/* Dataset Switcher */}
        <div className="flex items-center bg-zinc-900 p-1 rounded-lg border border-zinc-800">
            {DATASETS.map(ds => {
                const Icon = ds.icon === 'Trash' ? Trash : ds.icon === 'Box' ? Box : Map;
                return (
                    <button
                        key={ds.id}
                        onClick={() => setCurrentDataset(ds.id)}
                        className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                            currentDataset === ds.id 
                            ? 'bg-zinc-800 text-white shadow-sm border border-zinc-700' 
                            : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50'
                        }`}
                    >
                        <Icon className="w-3 h-3" />
                        {ds.label}
                    </button>
                )
            })}
        </div>
      </header>

      {/* Main Layout */}
      <main className="flex-1 flex flex-col lg:flex-row overflow-hidden relative">
        
        {/* Left Panel: Controls & Logic */}
        <div className="w-full lg:w-[480px] flex flex-col border-r border-zinc-800 bg-black z-10 shadow-2xl">
          <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6 custom-scrollbar">
            
            {/* Input Section */}
            <div className="space-y-3">
                <div className="flex justify-between items-center">
                    <label className="text-xs font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-2">
                        <Command className="w-3 h-3" /> Mission Command
                    </label>
                </div>

                <div className="relative group">
                    <textarea 
                        ref={textareaRef}
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        onFocus={() => setShowSuggestions(true)}
                        className="w-full h-32 bg-zinc-900/50 border border-zinc-800 rounded-xl p-4 text-sm focus:ring-1 focus:ring-white focus:border-white outline-none transition-all resize-none font-medium text-white placeholder:text-zinc-600 leading-relaxed"
                        placeholder="Describe the drone's mission in natural language (e.g. 'Inspect the red room then fly to the roof')..."
                    />
                    
                    {/* Action Bar */}
                    <div className="absolute bottom-3 right-3 flex gap-2">
                        <button 
                            onClick={handleTranslateAndExecute}
                            disabled={status === SimulationStatus.TRANSLATING || status === SimulationStatus.PLANNING || status === SimulationStatus.EXECUTING}
                            className="flex items-center gap-2 bg-white hover:bg-zinc-200 disabled:bg-zinc-800 disabled:text-zinc-500 disabled:cursor-not-allowed text-black px-4 py-2 rounded-lg text-xs font-bold transition-all shadow-lg shadow-white/5 active:scale-95"
                        >
                            {status === SimulationStatus.TRANSLATING || status === SimulationStatus.PLANNING ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                                <Play className="w-3 h-3 fill-current" />
                            )}
                            {status === SimulationStatus.IDLE || status === SimulationStatus.COMPLETED || status === SimulationStatus.FAILED ? 'EXECUTE' : 'PROCESSING'}
                        </button>
                    </div>
                </div>

                {/* Smart Suggestions Bar */}
                <div className="relative">
                    <div className="text-[10px] font-bold text-zinc-600 mb-2 uppercase">Context Objects</div>
                    <div className="flex flex-wrap gap-1.5">
                        {SUGGESTIONS.map((s, i) => (
                            <button
                                key={i}
                                onClick={() => insertToken(s.text)}
                                className={`px-2 py-1 rounded text-[10px] border transition-colors flex items-center gap-1 ${
                                    s.type === 'room' ? 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800 hover:text-white' :
                                    s.type === 'landmark' ? 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800 hover:text-white' :
                                    'border-zinc-800 bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-white'
                                }`}
                            >
                                {s.text}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

             {/* Examples */}
             <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Load Example</label>
                <div className="grid grid-cols-1 gap-2">
                    {EXAMPLES.map((ex, i) => (
                        <button 
                            key={i}
                            onClick={() => setInputText(ex.text)}
                            className="text-left p-3 rounded-lg border border-zinc-800 hover:border-zinc-600 bg-zinc-900/30 hover:bg-zinc-900 transition-all group"
                        >
                            <div className="text-xs text-zinc-300 group-hover:text-white font-medium truncate">"{ex.text}"</div>
                            <div className="flex justify-between mt-1">
                                <span className="text-[10px] text-zinc-500">{ex.description}</span>
                                <span className={`text-[10px] px-1.5 rounded ${
                                    ex.complexity === 'Basic' ? 'bg-zinc-800 text-zinc-400' : 
                                    ex.complexity === 'Intermediate' ? 'bg-zinc-800 text-zinc-300' : 
                                    'bg-zinc-800 text-white border border-zinc-700'
                                }`}>{ex.complexity}</span>
                            </div>
                        </button>
                    ))}
                </div>
            </div>

            {/* Logic Visualizer */}
            <div className="flex-1 flex flex-col min-h-[200px]">
                <label className="text-xs font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-2 mb-3">
                    <Terminal className="w-3 h-3" /> LTL Logic & Proof
                </label>
                
                <div className="flex-1 bg-black rounded-xl border border-zinc-800 p-4 relative font-mono text-sm overflow-hidden">
                    {(!ltlResult && status === SimulationStatus.IDLE) && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-zinc-700 gap-2">
                            <Settings2 className="w-8 h-8 opacity-20" />
                            <span className="text-xs italic">Gemini Agent Ready...</span>
                        </div>
                    )}

                    {(status === SimulationStatus.TRANSLATING || status === SimulationStatus.PLANNING) && (
                         <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-black/80 backdrop-blur-sm z-10">
                            <Loader2 className="w-8 h-8 text-white animate-spin" />
                            <div className="text-center">
                                <div className="text-xs font-bold text-white">{status === SimulationStatus.TRANSLATING ? 'ANALYZING REQUEST...' : 'OPTIMIZING TRAJECTORY...'}</div>
                                <div className="text-[10px] text-zinc-500 mt-1">Generating constraints & path</div>
                            </div>
                         </div>
                    )}

                    {ltlResult && (
                        <div className="space-y-5 animate-in fade-in slide-in-from-bottom-2 duration-500">
                             <div>
                                <div className="text-[10px] text-zinc-500 mb-1 uppercase tracking-wider">Interpretation (Canonical)</div>
                                <div className="text-zinc-300 text-sm leading-relaxed border-l-2 border-zinc-700 pl-3">
                                    {ltlResult.canonical}
                                </div>
                            </div>

                            <div>
                                <div className="flex justify-between items-center mb-2">
                                    <div className="text-[10px] text-zinc-400 font-bold uppercase">Linear Temporal Logic Formula</div>
                                    <div className="text-[10px] bg-zinc-900 text-zinc-300 px-1.5 py-0.5 rounded border border-zinc-800">
                                        {(ltlResult.confidence * 100).toFixed(1)}% Confidence
                                    </div>
                                </div>
                                
                                {/* Interactive LTL Tokens */}
                                <div className="flex flex-wrap gap-1.5 p-3 bg-zinc-900/30 rounded-lg border border-zinc-800">
                                    {ltlResult.tokens.map((t, idx) => (
                                        <div key={idx} className="relative group cursor-help">
                                            <span className={`px-1.5 py-0.5 rounded text-xs border ${
                                                t.type === 'operator' ? 'text-white bg-zinc-800 border-zinc-600 font-bold' :
                                                t.type === 'atom' ? 'text-zinc-300 bg-zinc-900 border-zinc-800' :
                                                'text-zinc-500 border-transparent'
                                            }`}>
                                                {t.value}
                                            </span>
                                            {t.desc && (
                                                <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 w-max max-w-[150px] bg-zinc-900 text-white text-[10px] p-2 rounded shadow-xl border border-zinc-700 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                                                    {t.desc}
                                                    <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 border-4 border-transparent border-t-zinc-900"></div>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
          </div>
        </div>

        {/* Right Panel: 3D Visualization */}
        <div className="flex-1 bg-black relative flex flex-col h-full border-l border-zinc-800">
            
            {/* 3D Scene */}
            <div className="flex-1 h-full">
                <World3D 
                    status={status} 
                    waypoints={executionPlan?.waypoints || []} 
                    speed={simSpeed}
                />
            </div>

            {/* Simulation Overlay Controls */}
            <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-4 bg-black/80 backdrop-blur border border-zinc-800 p-2 rounded-2xl shadow-2xl z-10">
                <button 
                  onClick={handleReset}
                  className="w-10 h-10 flex items-center justify-center rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 transition-colors"
                  title="Reset"
                >
                  <RotateCcw className="w-5 h-5" />
                </button>
                
                <div className="h-8 w-px bg-zinc-800 mx-1"></div>
                
                <div className="flex items-center gap-3 px-2">
                    <span className="text-[10px] font-bold text-zinc-500 uppercase">Speed</span>
                    <input 
                        type="range" 
                        min="0.5" 
                        max="3" 
                        step="0.5" 
                        value={simSpeed}
                        onChange={(e) => setSimSpeed(parseFloat(e.target.value))}
                        className="w-24 h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-white"
                    />
                    <span className="text-xs font-mono text-white w-8">{simSpeed}x</span>
                </div>
            </div>

            {/* Status Toast */}
            {(status === SimulationStatus.COMPLETED || status === SimulationStatus.FAILED) && (
                <div className="absolute top-8 left-1/2 -translate-x-1/2 z-20">
                   <div className={`px-6 py-3 rounded-xl border shadow-2xl backdrop-blur-md flex items-center gap-3 animate-in fade-in slide-in-from-top-4 duration-300 ${
                     status === SimulationStatus.COMPLETED 
                      ? 'bg-zinc-900/90 border-zinc-700 text-white' 
                      : 'bg-zinc-900/90 border-red-900 text-red-200'
                   }`}>
                      {status === SimulationStatus.COMPLETED ? (
                        <CheckCircle2 className="w-5 h-5 text-white" />
                      ) : (
                        <AlertTriangle className="w-5 h-5 text-red-500" />
                      )}
                      <div>
                        <div className="font-bold text-sm">
                            {status === SimulationStatus.COMPLETED ? 'Mission Accomplished' : 'Plan Execution Failed'}
                        </div>
                        <div className="text-[10px] opacity-60">
                            {status === SimulationStatus.COMPLETED ? 'Constraints satisfied.' : 'The AI could not generate a valid plan.'}
                        </div>
                      </div>
                   </div>
                </div>
             )}

             {/* Legend */}
             <div className="absolute top-8 right-8 bg-black/80 backdrop-blur p-3 rounded-lg border border-zinc-800 text-[10px] text-zinc-400 hidden xl:block">
                <div className="font-bold mb-2 text-zinc-300">ENV LEGEND</div>
                <div className="space-y-1.5">
                    <div className="flex items-center gap-2"><div className="w-2 h-2 bg-white rounded-full"></div> Drone (12D Model)</div>
                    <div className="flex items-center gap-2"><div className="w-2 h-2 bg-orange-500 rounded-full"></div> Landmark</div>
                    <div className="flex items-center gap-2"><div className="w-2 h-2 border border-emerald-500"></div> Room Boundary</div>
                    <div className="flex items-center gap-2"><div className="w-2 h-2 bg-zinc-600 opacity-50"></div> Floor Level</div>
                </div>
             </div>
        </div>

      </main>
    </div>
  );
}

export default App;