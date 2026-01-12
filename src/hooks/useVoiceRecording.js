import { useState, useRef, useCallback } from "react";
import { API_BASE_URL } from "../Chat";

export const useVoiceRecording = (onFileUpload, selectedContact) => {
  const [recordingVoice, setRecordingVoice] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);

  // Refs
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const streamRef = useRef(null);
  const recordingTimerRef = useRef(null);
  const recordingMimeTypeRef = useRef(null);

  // Format recording time
  const formatRecordingTime = useCallback((seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }, []);

  // Stop voice recording
  const stopVoiceRecording = useCallback(() => {
    console.log("=== Stop recording called ===");

    if (mediaRecorderRef.current) {
      const state = mediaRecorderRef.current.state;
      console.log("Current recorder state:", state);
      console.log("Chunks collected so far:", audioChunksRef.current.length);

      if (state === 'recording') {
        try {
          // Request final data chunk
          mediaRecorderRef.current.requestData();
          console.log("Requested final data chunk");

          // Stop after a brief delay to allow data collection
          setTimeout(() => {
            if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
              console.log("Stopping MediaRecorder...");
              mediaRecorderRef.current.stop();
            }
          }, 100);
        } catch (e) {
          console.error("Error stopping recorder:", e);
          // Force stop if requestData fails
          try {
            mediaRecorderRef.current.stop();
          } catch (e2) {
            console.error("Error force stopping:", e2);
          }
        }
      } else if (state === 'paused') {
        mediaRecorderRef.current.stop();
      } else {
        console.warn("Recorder is not in recording state:", state);
      }
    } else {
      console.warn("No MediaRecorder instance found");
    }

    // Stop timer immediately for UI feedback
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
  }, []);

  // Handle file upload (delegate to parent)
  const handleFileUpload = useCallback(async (file, messageType) => {
    if (!selectedContact) {
      console.error("No contact selected");
      return;
    }

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("messageType", messageType);

      const response = await fetch(`${API_BASE_URL}/api/media/upload`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${window.localStorage.getItem("wag_token")}`,
        },
        body: formData,
      });

      if (response.ok) {
        const mediaData = await response.json();
        console.log("Upload successful:", mediaData);
        await onFileUpload("", messageType, mediaData);
      } else {
        const errorText = await response.text();
        console.error("File upload failed:", response.status, errorText);
        alert(`Failed to upload file: ${errorText || "Unknown error"}`);
      }
    } catch (error) {
      console.error("Error uploading file:", error);
      alert(`Error uploading file: ${error.message}`);
    }
  }, [selectedContact, onFileUpload]);

  // Start voice recording
  const startVoiceRecording = useCallback(async () => {
    try {
      // Clear any previous recording data
      audioChunksRef.current = [];
      setRecordingTime(0);

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 44100
        }
      });

      if (!stream || !stream.getAudioTracks().length) {
        throw new Error("No audio track available");
      }

      streamRef.current = stream;

      // Determine best audio format - try webm first (most compatible)
      let mimeType = '';
      const types = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/ogg;codecs=opus',
        'audio/mp4',
        'audio/wav'
      ];

      for (const type of types) {
        if (MediaRecorder.isTypeSupported(type)) {
          mimeType = type;
          break;
        }
      }

      // If no specific type is supported, use browser default
      if (!mimeType) {
        console.warn("No specific audio format supported, using browser default");
      }

      // Store mimeType in ref for use in onstop callback
      recordingMimeTypeRef.current = mimeType;

      const options = mimeType ? { mimeType } : {};
      let mediaRecorder;

      try {
        mediaRecorder = new MediaRecorder(stream, options);
      } catch (e) {
        console.warn("Failed to create MediaRecorder with options, trying without:", e);
        mediaRecorder = new MediaRecorder(stream);
        recordingMimeTypeRef.current = '';
      }

      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        console.log("Data available event:", {
          size: event.data?.size,
          state: mediaRecorder.state,
          type: event.data?.type
        });

        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
          console.log(`Chunk ${audioChunksRef.current.length} added: ${event.data.size} bytes`);
        } else if (event.data) {
          console.warn("Received empty data chunk");
        }
      };

      mediaRecorder.onstop = async () => {
        console.log("=== Recording stopped ===");
        console.log("Total chunks collected:", audioChunksRef.current.length);
        console.log("Recorder state:", mediaRecorder.state);

        // Request any remaining data
        if (mediaRecorder.state !== 'inactive') {
          try {
            mediaRecorder.requestData();
          } catch (e) {
            console.warn("Could not request data:", e);
          }
        }

        // Wait for all data to be collected
        await new Promise(resolve => setTimeout(resolve, 500));

        const totalSize = audioChunksRef.current.reduce((sum, chunk) => sum + (chunk?.size || 0), 0);
        console.log("Total audio size:", totalSize, "bytes");

        if (totalSize > 0 && audioChunksRef.current.length > 0) {
          const mimeType = recordingMimeTypeRef.current || "audio/webm";
          const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
          console.log("Blob created:", {
            size: audioBlob.size,
            type: audioBlob.type,
            chunks: audioChunksRef.current.length
          });

          // Determine file extension
          let extension = '.webm';
          if (mimeType.includes('mp4')) extension = '.m4a';
          else if (mimeType.includes('ogg')) extension = '.ogg';
          else if (mimeType.includes('wav')) extension = '.wav';

          const audioFile = new File([audioBlob], `voice_${Date.now()}${extension}`, {
            type: mimeType || "audio/webm"
          });

          console.log("File created:", {
            name: audioFile.name,
            size: audioFile.size,
            type: audioFile.type
          });

          // Upload the file
          try {
            await handleFileUpload(audioFile, "voice");
          } catch (uploadError) {
            console.error("Upload error:", uploadError);
            alert("Failed to upload voice message. Please try again.");
          }
        } else {
          console.error("No valid audio data collected", {
            chunks: audioChunksRef.current.length,
            totalSize: totalSize
          });
          alert("No audio was recorded. Please ensure your microphone is working and try again.");
        }

        // Cleanup
        if (streamRef.current) {
          streamRef.current.getTracks().forEach(track => {
            track.stop();
            console.log("Track stopped:", track.kind);
          });
          streamRef.current = null;
        }

        if (recordingTimerRef.current) {
          clearInterval(recordingTimerRef.current);
          recordingTimerRef.current = null;
        }

        setRecordingTime(0);
        setRecordingVoice(false);
      };

      mediaRecorder.onerror = (event) => {
        console.error("MediaRecorder error:", event);
        console.error("Error details:", event.error);
        stopVoiceRecording();
        alert("An error occurred while recording: " + (event.error?.message || "Unknown error"));
      };

      // Start recording - use timeslice to get regular data chunks
      try {
        if (mediaRecorder.state === 'inactive') {
          mediaRecorder.start(1000); // Collect data every second
          console.log("Recording started with mimeType:", mimeType || "browser default");
        }
      } catch (e) {
        console.error("Error starting MediaRecorder:", e);
        throw e;
      }

      setRecordingVoice(true);

      // Start timer
      recordingTimerRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);

    } catch (error) {
      console.error("Error starting voice recording:", error);
      setRecordingVoice(false);
      setRecordingTime(0);

      if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
        alert("Microphone permission denied. Please allow microphone access and try again.");
      } else if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
        alert("No microphone found. Please connect a microphone and try again.");
      } else {
        alert("Could not access microphone: " + error.message);
      }
    }
  }, [stopVoiceRecording, handleFileUpload]);

  return {
    recordingVoice,
    recordingTime,
    startVoiceRecording,
    stopVoiceRecording,
    formatRecordingTime,
  };
};
