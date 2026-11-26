
export enum AppStatus {
  IDLE = 'IDLE',
  UPLOADING = 'UPLOADING',
  ANALYZING = 'ANALYZING',
  TRANSLATING = 'TRANSLATING',
  GENERATING_AUDIO = 'GENERATING_AUDIO',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR'
}

export interface DubbingSession {
  originalFile: File | null;
  originalUrl: string | null;
  transcription: string;
  translation: string;
  dubbedAudioBuffer: AudioBuffer | null;
  targetLanguage: string;
  targetVoice: string;
}

export const SUPPORTED_LANGUAGES = [
  { label: 'English', value: 'English' },
  { label: 'Spanish', value: 'Spanish' },
  { label: 'French', value: 'French' },
  { label: 'German', value: 'German' },
  { label: 'Japanese', value: 'Japanese' },
  { label: 'Korean', value: 'Korean' },
  { label: 'Chinese', value: 'Chinese' },
  { label: 'Portuguese', value: 'Portuguese' },
  { label: 'Italian', value: 'Italian' }
];

export const AVAILABLE_VOICES = [
  { name: 'Kore', gender: 'Female', description: 'Clear and professional' },
  { name: 'Puck', gender: 'Male', description: 'Warm and friendly' },
  { name: 'Charon', gender: 'Male', description: 'Deep and authoritative' },
  { name: 'Fenrir', gender: 'Male', description: 'Energetic and bright' },
  { name: 'Zephyr', gender: 'Female', description: 'Soft and calm' }
];
