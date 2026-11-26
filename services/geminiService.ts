
import { GoogleGenAI, Modality } from "@google/genai";
import { decode, decodeAudioData } from "../utils/audio-utils";

const API_KEY = process.env.API_KEY || "";

export const analyzeVideo = async (videoBase64: string, mimeType: string) => {
  const ai = new GoogleGenAI({ apiKey: API_KEY });
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: mimeType,
            data: videoBase64,
          },
        },
        {
          text: `Please transcribe exactly what is being said in this video. 
          Return only the transcription text. If there are multiple speakers, label them. 
          If there is no speech, say "No speech detected".`,
        },
      ],
    },
  });
  return response.text;
};

export const translateText = async (text: string, targetLanguage: string) => {
  const ai = new GoogleGenAI({ apiKey: API_KEY });
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Translate the following transcription into ${targetLanguage}. 
    Ensure it feels natural and keeps the same emotional tone. 
    Return only the translated text.\n\n"${text}"`,
  });
  return response.text;
};

export const generateDubbedAudio = async (
  text: string, 
  voiceName: string, 
  audioContext: AudioContext
): Promise<AudioBuffer | null> => {
  const ai = new GoogleGenAI({ apiKey: API_KEY });
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text: text }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: voiceName },
        },
      },
    },
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) return null;

  const audioBytes = decode(base64Audio);
  return await decodeAudioData(audioBytes, audioContext, 24000, 1);
};
