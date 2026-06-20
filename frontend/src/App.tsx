import { useState } from 'react';
import { Upload, AlertTriangle, ShieldAlert, Cpu, Users, UserMinus, FileText, CheckCircle, Activity } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const AGENT_CONFIGS = {
  PR_Nightmare: { icon: Users, color: 'text-purple-400', label: 'PR Nightmare' },
  Blackhat: { icon: ShieldAlert, color: 'text-red-500', label: 'Blackhat' },
  SRE: { icon: Cpu, color: 'text-blue-400', label: 'SRE' },
  Competitor: { icon: AlertTriangle, color: 'text-yellow-400', label: 'Competitor' },
  Churner: { icon: UserMinus, color: 'text-orange-400', label: 'Churner' },
};

function App() {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [documentId, setDocumentId] = useState<string | null>(null);
  const [agentsState, setAgentsState] = useState<Record<string, { status: string; text: string }>>({
    PR_Nightmare: { status: 'idle', text: '' },
    Blackhat: { status: 'idle', text: '' },
    SRE: { status: 'idle', text: '' },
    Competitor: { status: 'idle', text: '' },
    Churner: { status: 'idle', text: '' },
  });
  const [synthesis, setSynthesis] = useState<any>(null);
  const [attackStarted, setAttackStarted] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setConnectionError(null);
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    setConnectionError(null);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';
      const res = await fetch(`${apiUrl}/api/upload`, {
        method: 'POST',
        body: formData,
      });
      if (!res.ok) throw new Error('Failed to connect to backend server');
      const data = await res.json();
      setDocumentId(data.document_id);
    } catch (err: any) {
      console.error(err);
      setConnectionError(err.message || 'Upload failed. Is the backend running?');
    } finally {
      setUploading(false);
    }
  };

  const startAttack = () => {
    if (!documentId) return;
    setAttackStarted(true);
    
    // Reset states
    setAgentsState({
      PR_Nightmare: { status: 'idle', text: '' },
      Blackhat: { status: 'idle', text: '' },
      SRE: { status: 'idle', text: '' },
      Competitor: { status: 'idle', text: '' },
      Churner: { status: 'idle', text: '' },
    });
    setSynthesis(null);

    const apiUrl = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';
    const eventSource = new EventSource(`${apiUrl}/api/stream-attack/${documentId}`);
    
    eventSource.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.error) {
        console.error(data.error);
        eventSource.close();
        return;
      }
      
      if (data.agent === 'Synthesis') {
        if (data.status === 'thinking') {
          setSynthesis({ status: 'thinking' });
        } else if (data.status === 'done') {
          setSynthesis({ status: 'done', result: data.result });
          eventSource.close();
        }
      } else {
        setAgentsState((prev) => {
          const prevState = prev[data.agent];
          if (data.status === 'thinking') {
             return { ...prev, [data.agent]: { status: 'thinking', text: '' } };
          } else if (data.status === 'streaming') {
             return { ...prev, [data.agent]: { status: 'streaming', text: prevState.text + data.chunk } };
          } else if (data.status === 'done') {
             return { ...prev, [data.agent]: { status: 'done', text: data.full_response || prevState.text } };
          }
          return prev;
        });
      }
    };

    eventSource.onerror = (err) => {
      console.error("EventSource failed:", err);
      setConnectionError("Streaming connection lost. Backend might be down.");
      eventSource.close();
    };
  };

  return (
    <div className="min-h-screen bg-warroom-dark text-warroom-text font-mono p-8 overflow-hidden relative">
      {/* Background grid effect */}
      <div className="absolute inset-0 z-0 opacity-10 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]"></div>
      
      <div className="relative z-10">
        <header className="mb-12 text-center">
          <motion.h1 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-5xl font-bold flex items-center justify-center gap-4 uppercase tracking-widest text-red-500 drop-shadow-[0_0_15px_rgba(239,68,68,0.5)]"
          >
            <ShieldAlert size={48} />
            War Room Agent
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-slate-400 mt-4 text-lg"
          >
            The Product Pre-Mortem AI
          </motion.p>
        </header>

        <AnimatePresence mode="wait">
          {!documentId ? (
            <motion.div 
              key="upload"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-xl mx-auto bg-warroom-panel/80 backdrop-blur-sm p-8 rounded-xl border border-slate-700 shadow-2xl relative overflow-hidden"
            >
              {/* Scanline effect */}
              <div className="absolute inset-0 bg-[linear-gradient(transparent_50%,rgba(0,0,0,0.1)_50%)] bg-[length:100%_4px] pointer-events-none opacity-50"></div>
              
              <div className="flex flex-col items-center justify-center border-2 border-dashed border-slate-600 rounded-lg p-12 hover:border-red-500 transition-colors relative group z-10">
                <Upload className="w-16 h-16 text-slate-400 mb-6 group-hover:text-red-400 transition-colors" />
                <p className="text-slate-300 mb-2 text-lg text-center">Upload your PRD or Launch Plan</p>
                <p className="text-slate-500 text-sm mb-8">Supports PDF & Markdown</p>
                <input type="file" onChange={handleFileChange} className="hidden" id="file-upload" accept=".pdf,.md" />
                <label htmlFor="file-upload" className="cursor-pointer bg-slate-700 hover:bg-slate-600 px-8 py-3 rounded-md font-semibold transition-all hover:scale-105 active:scale-95 shadow-lg">
                  {file ? file.name : "Select Target File"}
                </label>
              </div>
              
              {connectionError && (
                <div className="mt-4 p-3 bg-red-900/50 border border-red-500 rounded text-red-200 text-sm text-center">
                  {connectionError}
                </div>
              )}
              
              <button 
                onClick={handleUpload}
                disabled={!file || uploading}
                className="w-full mt-6 bg-red-600 hover:bg-red-500 disabled:opacity-50 disabled:hover:bg-red-600 disabled:cursor-not-allowed py-4 rounded-md font-bold uppercase tracking-widest transition-all shadow-[0_0_20px_rgba(220,38,38,0.3)] hover:shadow-[0_0_30px_rgba(220,38,38,0.5)] z-10 relative"
              >
                {uploading ? (
                  <span className="flex items-center justify-center gap-2">
                    <Activity className="animate-spin" /> Parsing Document...
                  </span>
                ) : "Initialize War Room"}
              </button>
            </motion.div>
          ) : (
            <motion.div 
              key="dashboard"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="max-w-[95%] mx-auto flex flex-col gap-8"
            >
              {!attackStarted ? (
                 <motion.div 
                   initial={{ scale: 0.9, opacity: 0 }}
                   animate={{ scale: 1, opacity: 1 }}
                   className="text-center py-12"
                 >
                   <div className="inline-flex items-center gap-3 bg-warroom-green/10 text-warroom-green px-6 py-3 rounded-full mb-10 border border-warroom-green/30 shadow-[0_0_15px_rgba(34,197,94,0.2)]">
                     <CheckCircle size={20} />
                     <span className="font-semibold tracking-wide">Target Acquired & Indexed</span>
                   </div>
                   <br />
                   <button 
                     onClick={startAttack} 
                     className="bg-red-600 hover:bg-red-500 text-white px-12 py-5 rounded-xl font-bold text-2xl uppercase tracking-widest transition-all hover:scale-105 active:scale-95 shadow-[0_0_30px_rgba(220,38,38,0.6)] hover:shadow-[0_0_50px_rgba(220,38,38,0.8)] relative overflow-hidden group"
                   >
                     <span className="relative z-10">Launch Attack Simulation</span>
                     <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-in-out"></div>
                   </button>
                 </motion.div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-6">
                  {Object.entries(AGENT_CONFIGS).map(([agentId, config], index) => {
                    const state = agentsState[agentId];
                    const Icon = config.icon;
                    return (
                      <motion.div 
                        initial={{ opacity: 0, y: 50 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1 }}
                        key={agentId} 
                        className={`bg-warroom-panel/90 backdrop-blur-md p-5 rounded-xl border-2 flex flex-col h-[550px] transition-all duration-300 relative overflow-hidden
                          ${state.status === 'streaming' ? 'border-red-500 shadow-[0_0_25px_rgba(220,38,38,0.3)]' : 
                            state.status === 'done' ? 'border-slate-600 opacity-80' : 'border-slate-700'}`}
                      >
                        {/* Scanline overlay */}
                        <div className="absolute inset-0 bg-[linear-gradient(transparent_50%,rgba(0,0,0,0.1)_50%)] bg-[length:100%_4px] pointer-events-none opacity-30"></div>
                        
                        <div className="flex items-center gap-3 border-b border-slate-700 pb-4 mb-4 relative z-10">
                          <Icon className={`w-7 h-7 ${config.color}`} />
                          <h3 className="font-bold text-base tracking-wider">{config.label}</h3>
                          {state.status === 'thinking' && <span className="ml-auto text-xs font-bold text-slate-400 uppercase tracking-widest animate-pulse">Computing...</span>}
                          {state.status === 'streaming' && <span className="ml-auto text-xs font-bold text-red-400 uppercase tracking-widest animate-pulse flex items-center gap-1"><Activity size={12}/> Attacking</span>}
                          {state.status === 'done' && <span className="ml-auto text-xs font-bold text-warroom-green uppercase tracking-widest">Done</span>}
                        </div>
                        <div className="flex-1 overflow-y-auto text-[13px] text-slate-300 pr-3 leading-relaxed whitespace-pre-wrap relative z-10 font-mono">
                          {state.text}
                          {state.status === 'streaming' && <span className="inline-block w-2 h-4 bg-red-500 ml-1 animate-pulse"></span>}
                        </div>
                      </motion.div>
                    )
                  })}
                </div>
              )}

              {synthesis && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="mt-6 bg-slate-900 border-l-4 border-l-red-500 border-t border-r border-b border-slate-800 p-8 rounded-r-xl shadow-2xl relative overflow-hidden"
                >
                  <div className="absolute top-0 right-0 p-4 opacity-10">
                    <ShieldAlert size={100} className="text-red-500" />
                  </div>
                  <h2 className="text-3xl font-bold flex items-center gap-4 mb-8 text-red-400 relative z-10 tracking-wide uppercase">
                    <FileText size={32} />
                    Executive Synthesis Report
                  </h2>
                  {synthesis.status === 'thinking' ? (
                    <div className="flex items-center gap-4 text-slate-400 text-lg relative z-10 p-4 bg-slate-800/50 rounded-lg">
                      <div className="w-6 h-6 border-2 border-red-500 border-t-transparent rounded-full animate-spin"></div>
                      <span className="animate-pulse">Synthesizing findings and computing Risk Score...</span>
                    </div>
                  ) : (
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="text-slate-300 whitespace-pre-wrap text-base leading-loose relative z-10 bg-black/30 p-6 rounded-lg border border-slate-800"
                    >
                       {typeof synthesis.result === 'string' ? synthesis.result : JSON.stringify(synthesis.result, null, 2)}
                    </motion.div>
                  )}
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default App;
