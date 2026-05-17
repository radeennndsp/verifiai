import { useState, useRef, useEffect } from "react";
import { 
  ShieldCheck, 
  ShieldAlert, 
  ShieldX, 
  Upload, 
  MessageSquare, 
  Image as ImageIcon, 
  Trash2, 
  Search, 
  Volume2, 
  Share2, 
  Loader2,
  CheckCircle2,
  AlertTriangle,
  AlertOctagon,
  Copy,
  Check
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast, Toaster } from "sonner";
import confetti from "canvas-confetti";

interface AnalysisResult {
  verdict: "Safe" | "Caution" | "Danger";
  score: number;
  summary: string;
  reasoning: string;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<string>("text");
  const [inputText, setInputText] = useState("");
  const [image, setImage] = useState<{ base64: string; mimeType: string } | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [isCopied, setIsCopied] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith("image/")) {
        toast.error("Please upload an image file");
        return;
      }
      
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = (reader.result as string).split(",")[1];
        setImage({ base64: base64String, mimeType: file.type });
        setPreviewUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const clearImage = () => {
    setImage(null);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleAnalyze = async () => {
    if (!inputText && !image) {
      toast.error("Please provide text or an image to analyze");
      return;
    }

    setIsAnalyzing(true);
    setResult(null);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: inputText,
          imageBase64: image?.base64,
          mimeType: image?.mimeType
        })
      });

      if (!response.ok) throw new Error("Analysis failed");

      const data = await response.json();
      setResult(data);
      
      if (data.verdict === "Safe") {
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
          colors: ["#3b82f6", "#60a5fa", "#93c5fd"]
        });
      }
    } catch (error) {
      toast.error("Failed to analyze. Please try again.");
      console.error(error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleListen = () => {
    if (!result) return;
    const speech = new SpeechSynthesisUtterance();
    speech.text = `Verdict is ${result.verdict}. Risk score is ${result.score} percent. ${result.summary}. ${result.reasoning}`;
    window.speechSynthesis.speak(speech);
  };

  const handleShare = async () => {
    if (!result) return;
    
    const shareText = `VerifiAI Analysis:\nVerdict: ${result.verdict}\nRisk Score: ${result.score}%\nSummary: ${result.summary}\n\nCheck your digital content at VerifiAI.`;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: "VerifiAI Analysis Result",
          text: shareText,
          url: window.location.href
        });
      } catch (err) {
        copyToClipboard(shareText);
      }
    } else {
      copyToClipboard(shareText);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setIsCopied(true);
    toast.success("Result copied to clipboard!");
    setTimeout(() => setIsCopied(false), 2000);
  };

  const getVerdictClass = (verdict: string) => {
    switch (verdict) {
      case "Safe": return "verdict-safe";
      case "Caution": return "verdict-caution";
      case "Danger": return "verdict-danger";
      default: return "";
    }
  };

  const getVerdictColor = (verdict: string) => {
    switch (verdict) {
      case "Safe": return "text-emerald-400";
      case "Caution": return "text-amber-400";
      case "Danger": return "text-red-500";
      default: return "";
    }
  };

  const getVerdictScoreColor = (score: number) => {
    if (score > 70) return "bg-red-500";
    if (score > 30) return "bg-amber-500";
    return "bg-emerald-500";
  };

  const getVerdictIcon = (verdict: string) => {
    switch (verdict) {
      case "Safe": return <ShieldCheck className="w-8 h-8 text-emerald-400" />;
      case "Caution": return <AlertTriangle className="w-8 h-8 text-amber-400" />;
      case "Danger": return <ShieldX className="w-8 h-8 text-red-500" />;
      default: return null;
    }
  };

  return (
    <div className="flex flex-col min-h-screen text-slate-200">
      <Toaster position="top-center" richColors />
      
      {/* Navigation */}
      <nav className="w-full px-8 py-5 flex justify-between items-center border-b border-white/5">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center shadow-lg shadow-blue-500/20">
            <ShieldCheck className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight text-white italic">VerifiAI</span>
        </div>
        <div className="flex items-center gap-6 text-sm font-medium text-slate-400">
          <a href="#" className="hover:text-white transition-colors">Dashboard</a>
          <a href="#" className="hover:text-white transition-colors">History</a>
          <a href="#" className="hover:text-white transition-colors">Settings</a>
          <div className="h-8 w-[1px] bg-white/10 mx-2"></div>
          <div className="flex items-center gap-2 text-white">
            <div className="w-8 h-8 rounded-full bg-slate-800 border border-white/10 flex items-center justify-center">
              <Search className="w-4 h-4 text-slate-400" />
            </div>
            <span>Dr. Sarah Collins</span>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        <div className="max-w-[1400px] mx-auto grid grid-cols-12 gap-8 p-8 h-full">
          {/* Left Column: Input (col-span-5) */}
          <div className="col-span-12 lg:col-span-5 flex flex-col gap-6">
            <motion.div 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="glass rounded-2xl p-6 flex-1 flex flex-col shadow-2xl relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-blue-500/50 to-transparent" />
              
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 text-white">
                <Search className="w-5 h-5 text-blue-500" />
                New Security Analysis
              </h2>

              <Tabs defaultValue="text" value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
                <TabsList className="grid w-full grid-cols-2 bg-slate-900/50 p-1 mb-4 border border-white/5">
                  <TabsTrigger value="text" className="data-[state=active]:bg-blue-600/20">
                    <MessageSquare className="w-4 h-4 mr-2" />
                    Text
                  </TabsTrigger>
                  <TabsTrigger value="image" className="data-[state=active]:bg-blue-600/20">
                    <ImageIcon className="w-4 h-4 mr-2" />
                    Image
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="text" className="flex-1 flex m-0">
                  <Textarea 
                    placeholder="Paste message content, URL, or suspicious text here..."
                    className="flex-1 bg-slate-900/50 border border-white/10 rounded-xl p-4 text-sm resize-none focus:outline-none focus:ring-0 focus-visible:ring-2 focus-visible:ring-blue-500/50 border-none transition-all placeholder:text-slate-500 min-h-[300px]"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                  />
                </TabsContent>

                <TabsContent value="image" className="flex-1 m-0">
                  <div 
                    onClick={() => !previewUrl && fileInputRef.current?.click()}
                    className={`
                      relative group border-2 border-dashed rounded-xl transition-all duration-300
                      ${previewUrl ? 'border-blue-500/50' : 'border-white/10 hover:border-blue-500/20'}
                      ${!previewUrl ? 'cursor-pointer hover:bg-white/5' : ''}
                      flex-1 min-h-[300px] flex flex-col items-center justify-center p-4 overflow-hidden bg-slate-900/50
                    `}
                  >
                    {previewUrl ? (
                      <>
                        <img src={previewUrl} alt="Preview" className="w-full h-full object-contain rounded-lg" />
                        <div className="absolute inset-0 bg-slate-900/80 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4">
                          <Button variant="outline" size="icon" onClick={() => fileInputRef.current?.click()}>
                            <Upload className="w-4 h-4" />
                          </Button>
                          <Button variant="destructive" size="icon" onClick={clearImage}>
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </>
                    ) : (
                      <div className="text-center space-y-4">
                        <div className="p-4 rounded-full bg-white/5 inline-block">
                          <Upload className="w-8 h-8 text-slate-500" />
                        </div>
                        <div>
                          <p className="text-lg font-medium text-slate-300">Upload Screenshot</p>
                          <p className="text-sm text-slate-500">Drag and drop or click to browse</p>
                        </div>
                      </div>
                    )}
                    <input 
                      type="file" 
                      ref={fileInputRef}
                      className="hidden" 
                      accept="image/*"
                      onChange={handleImageUpload}
                    />
                  </div>
                </TabsContent>
              </Tabs>

              <div className="mt-6 flex items-center gap-3">
                <Button 
                  onClick={handleAnalyze} 
                  disabled={isAnalyzing || (!inputText && !image)}
                  className="flex-1 h-12 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-semibold shadow-lg shadow-blue-600/20 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                >
                  {isAnalyzing ? (
                    <><Loader2 className="w-5 h-5 animate-spin" /> Processing...</>
                  ) : (
                    <>Analyze with Gemini <Search className="w-4 h-4" /></>
                  )}
                </Button>
              </div>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="glass rounded-2xl p-4 flex items-center justify-between shadow-xl"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-400">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs text-slate-400">Privacy Protocol</p>
                  <p className="text-sm font-medium text-white">Ephemeral Processing Active</p>
                </div>
              </div>
              <div className="px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-bold rounded-full uppercase tracking-wider">
                Secure
              </div>
            </motion.div>
          </div>

          {/* Right Column: Result (col-span-7) */}
          <div className="col-span-12 lg:col-span-7 flex flex-col gap-6 h-full">
            <AnimatePresence mode="wait">
              {!result && !isAnalyzing ? (
                <motion.div 
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="glass rounded-2xl p-8 flex-1 flex flex-col items-center justify-center text-center space-y-4 shadow-xl border border-dashed border-white/10"
                >
                  <div className="w-16 h-16 rounded-full bg-slate-900/50 flex items-center justify-center text-slate-500">
                    <ShieldCheck className="w-8 h-8" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-xl font-semibold text-white">Ready for Scan</h3>
                    <p className="text-sm text-slate-400 max-w-sm">Paste content on the left to begin deep security analysis using Gemini Intelligence.</p>
                  </div>
                </motion.div>
              ) : isAnalyzing ? (
                <motion.div 
                  key="analyzing"
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  className="glass rounded-2xl p-8 flex-1 flex flex-col items-center justify-center text-center space-y-6 shadow-xl"
                >
                  <div className="relative">
                    <div className="w-20 h-20 rounded-full border-4 border-blue-500/20 border-t-blue-500 animate-spin" />
                    <ShieldCheck className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 text-blue-500" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-xl font-semibold text-white animate-pulse italic">Scanning Network Fragments...</h3>
                    <p className="text-sm text-slate-400">Verifying security signatures and meta-patterns</p>
                  </div>
                  <div className="w-64 h-1 bg-slate-900 rounded-full overflow-hidden">
                    <motion.div 
                      className="h-full bg-blue-500"
                      initial={{ width: "0%" }}
                      animate={{ width: "100%" }}
                      transition={{ duration: 5, repeat: Infinity }}
                    />
                  </div>
                </motion.div>
              ) : (
                <motion.div 
                  key="result"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="glass rounded-2xl p-8 flex-1 flex flex-col shadow-2xl relative overflow-hidden"
                >
                  {/* Result Actions */}
                  <div className="absolute top-0 right-0 p-8 flex gap-2">
                    <Button 
                      variant="outline" 
                      size="icon" 
                      onClick={handleListen}
                      className="w-10 h-10 rounded-full bg-white/5 hover:bg-white/10 text-slate-300 border-white/10"
                      title="Listen"
                    >
                      <Volume2 className="w-4 h-4" />
                    </Button>
                    <Button 
                      variant="outline" 
                      size="icon" 
                      onClick={handleShare}
                      className="w-10 h-10 rounded-full bg-white/5 hover:bg-white/10 text-slate-300 border-white/10"
                      title="Share"
                    >
                      <Share2 className="w-4 h-4" />
                    </Button>
                  </div>

                  <div className="flex-1">
                    <div className={`${getVerdictClass(result.verdict)} px-4 py-2 mb-8`}>
                      <span className={`${getVerdictColor(result.verdict)} text-xs font-bold uppercase tracking-widest`}>
                        {result.verdict === 'Danger' ? 'High Risk Detected' : 
                         result.verdict === 'Caution' ? 'Potential Risk Identified' : 'Security Clearance Confirmed'}
                      </span>
                      <h3 className="text-5xl font-black mt-1 text-white italic">{result.verdict.toUpperCase()}</h3>
                    </div>

                    <div className="grid grid-cols-2 gap-8 mb-10">
                      <div className="space-y-3">
                        <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Threat Index Score</p>
                        <div className="flex items-center gap-4">
                          <span className={`text-4xl font-mono font-bold leading-none ${getVerdictColor(result.verdict)} italic`}>
                            {result.score}%
                          </span>
                          <div className="flex-1 h-2 bg-slate-900 rounded-full overflow-hidden">
                            <motion.div 
                              className={`h-full ${getVerdictScoreColor(result.score)}`}
                              initial={{ width: 0 }}
                              animate={{ width: `${result.score}%` }}
                              transition={{ duration: 1, ease: "easeOut" }}
                            />
                          </div>
                        </div>
                      </div>
                      <div className="space-y-3">
                        <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Analysis Profile</p>
                        <p className="text-xl font-medium text-white italic">
                          {result.verdict === 'Safe' ? 'Reputation: Verified' : 'Detection: Behavioral'}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-8">
                      <section className="space-y-3">
                        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
                          <Check className="w-3 h-3 text-blue-500" /> Analysis Summary
                        </h4>
                        <p className="text-slate-300 leading-relaxed text-lg font-medium italic">
                          "{result.summary}"
                        </p>
                      </section>

                      <section className="space-y-3">
                        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-[0.2em]">Detailed Reasoning</h4>
                        <ScrollArea className="h-[250px] w-full rounded-xl border border-white/5 bg-slate-900/30 p-5">
                          <div className="text-slate-400 leading-relaxed text-sm whitespace-pre-wrap">
                            {result.reasoning}
                          </div>
                        </ScrollArea>
                      </section>
                    </div>
                  </div>

                  <div className="mt-auto flex justify-between items-center pt-8 border-t border-white/5">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
                      <span className="text-[10px] text-slate-500 uppercase font-bold tracking-widest">
                        Live Gemini Reasoning Engine v1.5 Flash
                      </span>
                    </div>
                    <Button 
                      variant="link" 
                      className="text-xs font-bold text-blue-400 hover:text-blue-300 p-0 h-auto"
                      onClick={() => copyToClipboard(JSON.stringify(result, null, 2))}
                    >
                      Export Technical Report
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full px-8 py-6 border-t border-white/5 flex justify-between items-center text-[11px] text-slate-500 uppercase tracking-[0.2em] font-medium bg-[#020617]/50 backdrop-blur-sm">
        <span>&copy; 2026 VerifiAI Global Security</span>
        <div className="flex items-center gap-1">
          Powered by <span className="text-blue-400 font-black tracking-tight italic">Gemini Intelligence</span>
        </div>
        <div className="flex gap-6">
          <a href="#" className="hover:text-blue-400 transition-colors">Terms</a>
          <a href="#" className="hover:text-blue-400 transition-colors">Privacy</a>
          <a href="#" className="hover:text-blue-400 transition-colors">Threat Database</a>
        </div>
      </footer>
    </div>
  );
}
