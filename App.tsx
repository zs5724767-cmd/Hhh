
import React, { useState, useCallback, useRef } from 'react';
import { AppStatus, SUPPORTED_LANGUAGES, AVAILABLE_VOICES } from './types';
import { analyzeVideo, translateText, generateDubbedAudio } from './services/geminiService';
import { blobToBase64 } from './utils/audio-utils';
import VideoPreview from './components/VideoPreview';

const App: React.FC = () => {
  const [status, setStatus] = useState<AppStatus>(AppStatus.IDLE);
  const [error, setError] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [transcription, setTranscription] = useState('');
  const [translation, setTranslation] = useState('');
  const [targetLanguage, setTargetLanguage] = useState('Spanish');
  const [targetVoice, setTargetVoice] = useState('Kore');
  const [dubbedBuffer, setDubbedBuffer] = useState<AudioBuffer | null>(null);
  const [progress, setProgress] = useState(0);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 20 * 1024 * 1024) {
        setError("File size exceeds 20MB. Please use a shorter clip.");
        return;
      }
      setVideoFile(file);
      setVideoUrl(URL.createObjectURL(file));
      setStatus(AppStatus.IDLE);
      setTranscription('');
      setTranslation('');
      setDubbedBuffer(null);
      setError(null);
    }
  };

  const startDubbing = async () => {
    if (!videoFile) return;
    
    try {
      setError(null);
      setProgress(10);
      setStatus(AppStatus.ANALYZING);
      
      const base64 = await blobToBase64(videoFile);
      
      // Step 1: Analyze
      const originalText = await analyzeVideo(base64, videoFile.type);
      setTranscription(originalText || "No speech detected.");
      setProgress(40);
      
      // Step 2: Translate
      setStatus(AppStatus.TRANSLATING);
      const translated = await translateText(originalText || "", targetLanguage);
      setTranslation(translated || "");
      setProgress(70);
      
      // Step 3: Generate Audio
      setStatus(AppStatus.GENERATING_AUDIO);
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const buffer = await generateDubbedAudio(translated || "", targetVoice, audioCtx);
      setDubbedBuffer(buffer);
      
      setProgress(100);
      setStatus(AppStatus.COMPLETED);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An unexpected error occurred during processing.");
      setStatus(AppStatus.ERROR);
    }
  };

  const reset = () => {
    setVideoUrl(null);
    setVideoFile(null);
    setTranscription('');
    setTranslation('');
    setDubbedBuffer(null);
    setStatus(AppStatus.IDLE);
    setError(null);
  };

  return (
    <div className="min-h-screen p-4 md:p-8 flex flex-col items-center">
      {/* Header */}
      <header className="max-w-6xl w-full mb-8 flex flex-col md:flex-row justify-between items-center gap-4">
        <div>
          <h1 className="text-4xl font-extrabold bg-gradient-to-r from-blue-400 to-indigo-500 bg-clip-text text-transparent">
            Gemini DubStudio
          </h1>
          <p className="text-slate-400">Professional video dubbing powered by AI</p>
        </div>
        
        {videoUrl && (
          <button 
            onClick={reset}
            className="px-4 py-2 text-sm bg-slate-800 hover:bg-slate-700 rounded-lg border border-slate-700 transition-colors"
          >
            New Project
          </button>
        )}
      </header>

      <main className="max-w-6xl w-full grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Video and Basic Controls */}
        <div className="lg:col-span-2 space-y-6">
          {!videoUrl ? (
            <div 
              onClick={() => fileInputRef.current?.click()}
              className="w-full aspect-video border-2 border-dashed border-slate-700 rounded-2xl flex flex-col items-center justify-center cursor-pointer hover:border-blue-500 hover:bg-slate-800/50 transition-all group"
            >
              <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <svg className="w-8 h-8 text-slate-400 group-hover:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
              </div>
              <p className="text-lg font-medium">Upload a video to get started</p>
              <p className="text-sm text-slate-500 mt-2">MP4, WebM (Max 20MB / ~30s for best results)</p>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                className="hidden" 
                accept="video/*" 
              />
            </div>
          ) : (
            <div className="space-y-4">
              <VideoPreview videoUrl={videoUrl} dubbedAudioBuffer={dubbedBuffer} isMuted={false} />
              
              {/* Progress Bar */}
              {status !== AppStatus.IDLE && status !== AppStatus.COMPLETED && (
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-blue-400 font-medium">
                      {status.replace('_', ' ')}...
                    </span>
                    <span>{progress}%</span>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-2">
                    <div 
                      className="bg-blue-500 h-2 rounded-full transition-all duration-500 ease-out" 
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              )}

              {error && (
                <div className="bg-red-500/10 border border-red-500/50 rounded-lg p-4 text-red-400 text-sm flex items-start gap-3">
                  <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  {error}
                </div>
              )}
            </div>
          )}

          {/* Transcript Sections */}
          {(transcription || translation) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in slide-in-from-bottom-4 duration-700">
              <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4">
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">Original Transcription</h3>
                <div className="max-h-48 overflow-y-auto pr-2 text-sm leading-relaxed text-slate-300">
                  {transcription}
                </div>
              </div>
              <div className="bg-blue-900/20 border border-blue-800/30 rounded-xl p-4">
                <h3 className="text-xs font-bold text-blue-500 uppercase tracking-widest mb-3">{targetLanguage} Translation</h3>
                <div className="max-h-48 overflow-y-auto pr-2 text-sm leading-relaxed text-blue-100">
                  {translation}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Settings */}
        <div className="space-y-6">
          <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-6 h-full">
            <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
              <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
              </svg>
              Dubbing Settings
            </h2>

            <div className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-2">Target Language</label>
                <select 
                  value={targetLanguage}
                  onChange={(e) => setTargetLanguage(e.target.value)}
                  disabled={status !== AppStatus.IDLE && status !== AppStatus.COMPLETED && status !== AppStatus.ERROR}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none disabled:opacity-50"
                >
                  {SUPPORTED_LANGUAGES.map(lang => (
                    <option key={lang.value} value={lang.value}>{lang.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-400 mb-2">AI Voice Artist</label>
                <div className="space-y-2">
                  {AVAILABLE_VOICES.map(voice => (
                    <div 
                      key={voice.name}
                      onClick={() => status === AppStatus.IDLE || status === AppStatus.COMPLETED ? setTargetVoice(voice.name) : null}
                      className={`p-3 rounded-lg border cursor-pointer transition-all ${
                        targetVoice === voice.name 
                          ? 'bg-blue-600/20 border-blue-500 text-blue-100' 
                          : 'bg-slate-900 border-slate-700 text-slate-400 hover:border-slate-500'
                      } ${status !== AppStatus.IDLE && status !== AppStatus.COMPLETED ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      <div className="flex justify-between items-center mb-1">
                        <span className="font-bold">{voice.name}</span>
                        <span className="text-[10px] uppercase font-bold px-2 py-0.5 bg-slate-700 rounded text-slate-300">
                          {voice.gender}
                        </span>
                      </div>
                      <p className="text-xs opacity-70">{voice.description}</p>
                    </div>
                  ))}
                </div>
              </div>

              <button
                disabled={!videoFile || (status !== AppStatus.IDLE && status !== AppStatus.COMPLETED && status !== AppStatus.ERROR)}
                onClick={startDubbing}
                className={`w-full py-4 rounded-xl font-bold flex items-center justify-center gap-3 transition-all ${
                  !videoFile || (status !== AppStatus.IDLE && status !== AppStatus.COMPLETED && status !== AppStatus.ERROR)
                    ? 'bg-slate-700 text-slate-500 cursor-not-allowed'
                    : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-lg shadow-blue-500/20 active:scale-[0.98]'
                }`}
              >
                {status === AppStatus.IDLE || status === AppStatus.COMPLETED || status === AppStatus.ERROR ? (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Start AI Dubbing
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Processing...
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </main>

      <footer className="mt-12 text-slate-500 text-sm pb-8">
        Built with Google Gemini 3 Flash & 2.5 TTS
      </footer>
    </div>
  );
};

export default App;
