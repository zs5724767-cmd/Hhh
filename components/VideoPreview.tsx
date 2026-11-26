
import React, { useRef, useEffect, useState } from 'react';

interface VideoPreviewProps {
  videoUrl: string;
  dubbedAudioBuffer: AudioBuffer | null;
  isMuted: boolean;
  onTimeUpdate?: (time: number) => void;
}

const VideoPreview: React.FC<VideoPreviewProps> = ({ 
  videoUrl, 
  dubbedAudioBuffer, 
  isMuted, 
  onTimeUpdate 
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    return () => {
      if (audioCtxRef.current) {
        audioCtxRef.current.close();
      }
    };
  }, []);

  const handlePlay = () => {
    if (!videoRef.current) return;

    if (dubbedAudioBuffer) {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }

      // Re-create source for every play since source nodes are one-time use
      if (sourceRef.current) {
        sourceRef.current.stop();
      }

      sourceRef.current = audioCtxRef.current.createBufferSource();
      sourceRef.current.buffer = dubbedAudioBuffer;
      sourceRef.current.connect(audioCtxRef.current.destination);
      
      const startTime = videoRef.current.currentTime;
      sourceRef.current.start(0, startTime);
    }
    
    videoRef.current.play();
    setIsPlaying(true);
  };

  const handlePause = () => {
    if (videoRef.current) {
      videoRef.current.pause();
    }
    if (sourceRef.current) {
      sourceRef.current.stop();
      sourceRef.current = null;
    }
    setIsPlaying(false);
  };

  const handleSeek = () => {
    if (isPlaying) {
      handlePause();
      handlePlay();
    }
  };

  return (
    <div className="relative rounded-xl overflow-hidden bg-black aspect-video shadow-2xl border border-slate-700">
      <video
        ref={videoRef}
        src={videoUrl}
        className="w-full h-full object-contain"
        muted={!!dubbedAudioBuffer || isMuted}
        onTimeUpdate={(e) => onTimeUpdate?.((e.target as HTMLVideoElement).currentTime)}
        onSeeked={handleSeek}
        onEnded={() => setIsPlaying(false)}
      />
      
      {!isPlaying && (
        <button 
          onClick={handlePlay}
          className="absolute inset-0 flex items-center justify-center bg-black/40 hover:bg-black/20 transition-all group"
        >
          <div className="w-20 h-20 bg-blue-600 rounded-full flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
            <svg className="w-10 h-10 text-white fill-current" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z" />
            </svg>
          </div>
        </button>
      )}

      {isPlaying && (
        <button 
          onClick={handlePause}
          className="absolute bottom-4 right-4 p-3 bg-slate-900/80 rounded-full hover:bg-slate-800 transition-all"
        >
          <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </button>
      )}

      {dubbedAudioBuffer && (
        <div className="absolute top-4 right-4 px-3 py-1 bg-green-500/90 text-white text-xs font-bold rounded-full flex items-center gap-2">
          <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
          AI DUBBING ACTIVE
        </div>
      )}
    </div>
  );
};

export default VideoPreview;
