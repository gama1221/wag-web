import { useState, useRef, useEffect, useCallback } from "react";

export const useVoiceCall = (sendCallSignal, username) => {
  const [callState, setCallState] = useState("idle"); // idle, calling, ringing, in-call, ended
  const [callWith, setCallWith] = useState(null);
  const [isCallInitiator, setIsCallInitiator] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [callStartTime, setCallStartTime] = useState(null);

  // WebRTC refs
  const peerConnectionRef = useRef(null);
  const localStreamRef = useRef(null);
  const remoteStreamRef = useRef(null);
  const callTimerRef = useRef(null);
  const callTimeoutRef = useRef(null);

  // Ringtone refs
  const ringtoneAudioContextRef = useRef(null);
  const ringtoneGainNodeRef = useRef(null);
  const ringtoneOscillatorsRef = useRef([]);
  const ringtoneIntervalRef = useRef(null);

  // WebRTC Configuration
  const getRTCConfiguration = useCallback(() => {
    const config = {
      iceServers: [
        // STUN servers for basic NAT traversal
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        // ExpressTURN TURN servers for relay when direct connection fails
        {
          urls: 'turn:turn.expressturn.com:3478',
          username: '000000002083506543',
          credential: 'o8CcyJPirS+g1uljSP0lbCZnlvk='
        },
        {
          urls: 'turn:turn.expressturn.com:443',
          username: '000000002083506543',
          credential: 'o8CcyJPirS+g1uljSP0lbCZnlvk='
        }
      ]
    };
    console.log('🧊 Using WebRTC ICE servers:', config.iceServers);
    return config;
  }, []);

  // Initialize WebRTC peer connection
  const initializePeerConnection = useCallback(async (isInitiator) => {
    try {
      // Close existing connection if any
      if (peerConnectionRef.current) {
        try {
          peerConnectionRef.current.close();
        } catch (e) {
          // Ignore errors when closing
        }
        peerConnectionRef.current = null;
      }

      const configuration = getRTCConfiguration();
      const pc = new RTCPeerConnection(configuration);
      peerConnectionRef.current = pc;

      // Add local stream tracks if available
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach(track => {
          try {
            pc.addTrack(track, localStreamRef.current);
          } catch (e) {
            console.warn("Error adding track:", e);
          }
        });
      }

      // Handle remote stream
      pc.ontrack = (event) => {
        console.log("🎧 Received remote stream:", event.streams);
        if (event.streams && event.streams.length > 0) {
          const remoteStream = event.streams[0];
          console.log("📻 Remote stream tracks:", remoteStream.getTracks().length);
          remoteStream.getTracks().forEach((track, index) => {
            console.log(`🎵 Remote track ${index}:`, track.kind, track.label, "enabled:", track.enabled, "readyState:", track.readyState);
          });

          remoteStreamRef.current = remoteStream;
          const remoteAudio = document.getElementById('remote-audio');
          if (remoteAudio) {
            console.log("🔊 Setting remote audio source");
            remoteAudio.srcObject = remoteStream;
            remoteAudio.play().catch(err => {
              console.error("❌ Error playing remote audio:", err);
            });
            console.log("✅ Remote audio element updated and playing");
          }
        }

        // Ensure call state is 'in-call' when we receive the stream
        setTimeout(() => {
          if (callState === 'calling' || callState === 'ringing') {
            setCallState('in-call');
            setCallStartTime(prev => prev || Date.now());
          }
        }, 100);
      };

      // Handle ICE candidates
      pc.onicecandidate = (event) => {
        if (event.candidate && callWith) {
          console.log("🧊 Sending ICE candidate:", event.candidate.type, event.candidate.protocol);
          sendCallSignal({
            type: 'ice-candidate',
            to: callWith,
            iceCandidate: JSON.stringify(event.candidate)
          });
        } else if (!event.candidate) {
          console.log("🧊 ICE candidate gathering completed - TURN servers available if needed");
        }
      };

      // Handle connection state changes
      pc.onconnectionstatechange = () => {
        console.log("Connection state:", pc.connectionState);
        const state = pc.connectionState;

        if (state === 'failed') {
          console.error("Peer connection failed - but keeping call active for signaling");
          console.warn("💡 WebRTC Connection Issue: Audio may not transmit due to network restrictions");
          console.warn("💡 TURN servers (ExpressTURN) should help with connectivity - check console for ICE server logs");
        } else if (state === 'connected') {
          console.log("🎉 WebRTC connection established successfully!");
          console.log("✅ Audio should now transmit in both directions");
        } else if (state === 'disconnected') {
          setTimeout(() => {
            setCallState(currentState => {
              if (currentState === 'in-call') {
                console.warn("Connection disconnected during call");
                setTimeout(() => {
                  if (peerConnectionRef.current && peerConnectionRef.current.connectionState === 'disconnected') {
                    console.error("Connection failed to recover");
                    endCall();
                  }
                }, 3000);
              }
              return currentState;
            });
          }, 100);
        }
      };

      return pc;
    } catch (error) {
      console.error("Error initializing peer connection:", error);
      throw error;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [getRTCConfiguration, callState, callWith, sendCallSignal]);

  // Get user media for call
  const getLocalStream = useCallback(async () => {
    try {
      console.log("🎤 Requesting microphone access...");
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 48000
        },
        video: false
      });
      localStreamRef.current = stream;
      console.log("✅ Local stream captured:", stream.getTracks().length, "tracks");

      // Play local audio for feedback (optional)
      const localAudio = document.getElementById('local-audio');
      if (localAudio) {
        localAudio.srcObject = stream;
        localAudio.volume = 0; // Mute local audio to prevent feedback
        console.log("🎤 Local audio element set up for feedback monitoring");
      }

      return stream;
    } catch (error) {
      console.error("Error getting user media:", error);
      throw error;
    }
  }, []);

  // Play professional ringtone
  const playRingtone = useCallback(async () => {
    try {
      // Create audio context if it doesn't exist
      if (!ringtoneAudioContextRef.current) {
        ringtoneAudioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
        ringtoneGainNodeRef.current = ringtoneAudioContextRef.current.createGain();
        ringtoneGainNodeRef.current.connect(ringtoneAudioContextRef.current.destination);
        ringtoneGainNodeRef.current.gain.value = 0.5; // Volume level
      }

      const ctx = ringtoneAudioContextRef.current;
      const gainNode = ringtoneGainNodeRef.current;

      // Resume audio context if suspended (browser autoplay policy)
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      // Clear any existing oscillators
      stopRingtone();

      // Telegram-style ringtone pattern
      const playRingSequence = (startTime) => {
        const tone1Freq = 425;
        const tone2Freq = 500;
        const toneDuration = 0.4;
        const gap = 0.1;

        // First ring (tone1-tone2)
        const osc1 = ctx.createOscillator();
        const gain1 = ctx.createGain();
        osc1.type = 'sine';
        osc1.frequency.value = tone1Freq;
        gain1.gain.setValueAtTime(0, startTime);
        gain1.gain.linearRampToValueAtTime(0.5, startTime + 0.01);
        gain1.gain.linearRampToValueAtTime(0, startTime + toneDuration);
        osc1.connect(gain1);
        gain1.connect(gainNode);
        osc1.start(startTime);
        osc1.stop(startTime + toneDuration);
        ringtoneOscillatorsRef.current.push(osc1);

        // Second tone in first ring
        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.type = 'sine';
        osc2.frequency.value = tone2Freq;
        gain2.gain.setValueAtTime(0, startTime + toneDuration + gap);
        gain2.gain.linearRampToValueAtTime(0.5, startTime + toneDuration + gap + 0.01);
        gain2.gain.linearRampToValueAtTime(0, startTime + toneDuration * 2 + gap);
        osc2.connect(gain2);
        gain2.connect(gainNode);
        osc2.start(startTime + toneDuration + gap);
        osc2.stop(startTime + toneDuration * 2 + gap);
        ringtoneOscillatorsRef.current.push(osc2);

        // Second ring (tone1-tone2)
        const secondRingStart = startTime + toneDuration * 2 + gap + 0.2;
        const osc3 = ctx.createOscillator();
        const gain3 = ctx.createGain();
        osc3.type = 'sine';
        osc3.frequency.value = tone1Freq;
        gain3.gain.setValueAtTime(0, secondRingStart);
        gain3.gain.linearRampToValueAtTime(0.5, secondRingStart + 0.01);
        gain3.gain.linearRampToValueAtTime(0, secondRingStart + toneDuration);
        osc3.connect(gain3);
        gain3.connect(gainNode);
        osc3.start(secondRingStart);
        osc3.stop(secondRingStart + toneDuration);
        ringtoneOscillatorsRef.current.push(osc3);

        const osc4 = ctx.createOscillator();
        const gain4 = ctx.createGain();
        osc4.type = 'sine';
        osc4.frequency.value = tone2Freq;
        gain4.gain.setValueAtTime(0, secondRingStart + toneDuration + gap);
        gain4.gain.linearRampToValueAtTime(0.5, secondRingStart + toneDuration + gap + 0.01);
        gain4.gain.linearRampToValueAtTime(0, secondRingStart + toneDuration * 2 + gap);
        osc4.connect(gain4);
        gain4.connect(gainNode);
        osc4.start(secondRingStart + toneDuration + gap);
        osc4.stop(secondRingStart + toneDuration * 2 + gap);
        ringtoneOscillatorsRef.current.push(osc4);
      };

      // Play initial ring sequence
      const now = ctx.currentTime;
      playRingSequence(now);

      // Repeat pattern every 4 seconds
      const ringInterval = setInterval(() => {
        if (ringtoneIntervalRef.current === ringInterval) {
          const currentTime = ctx.currentTime;
          playRingSequence(currentTime);
        } else {
          clearInterval(ringInterval);
        }
      }, 4000);

      // Store interval for cleanup
      ringtoneIntervalRef.current = ringInterval;
    } catch (error) {
      console.error("Error playing ringtone:", error);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Stop ringtone
  const stopRingtone = useCallback(() => {
    // Stop all oscillators
    ringtoneOscillatorsRef.current.forEach(osc => {
      try {
        osc.stop();
      } catch (e) {
        // Oscillator might already be stopped
      }
    });
    ringtoneOscillatorsRef.current = [];

    // Clear interval
    if (ringtoneIntervalRef.current) {
      clearInterval(ringtoneIntervalRef.current);
      ringtoneIntervalRef.current = null;
    }
  }, []);

  // End call
  const endCall = useCallback(() => {
    // Stop ringtone
    stopRingtone();

    // Send end signal if in call
    if ((callState === 'in-call' || callState === 'calling') && callWith) {
      sendCallSignal({
        type: 'end',
        to: callWith
      });
    }

    // Stop local stream
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => track.stop());
      localStreamRef.current = null;
    }

    // Close peer connection
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }

    // Clear remote stream
    remoteStreamRef.current = null;
    const remoteAudio = document.getElementById('remote-audio');
    if (remoteAudio) {
      remoteAudio.srcObject = null;
    }

    // Clear timer
    if (callTimerRef.current) {
      clearInterval(callTimerRef.current);
      callTimerRef.current = null;
    }

    // Clear call timeout
    if (callTimeoutRef.current) {
      clearTimeout(callTimeoutRef.current);
      callTimeoutRef.current = null;
    }

    // Close audio context
    if (ringtoneAudioContextRef.current) {
      ringtoneAudioContextRef.current.close().catch(() => {});
      ringtoneAudioContextRef.current = null;
      ringtoneGainNodeRef.current = null;
    }

    // Reset state
    setCallState('idle');
    setCallWith(null);
    setIsCallInitiator(false);
    setIsMuted(false);
    setCallStartTime(null);
  }, [callState, callWith, stopRingtone, sendCallSignal]);

  // Reject call
  const rejectCall = useCallback(() => {
    // Stop ringtone
    stopRingtone();

    if (callState === 'ringing') {
      sendCallSignal({
        type: 'end',
        to: callWith
      });
    }
    endCall();
  }, [callState, callWith, stopRingtone, sendCallSignal, endCall]);

  // Handle incoming call
  const handleIncomingCall = useCallback(async (signal) => {
    console.log("Handling incoming call from:", signal.from);

    setCallWith(signal.from);
    setCallState('ringing');
    setIsCallInitiator(false);

    // Play ringtone immediately
    playRingtone().catch(err => {
      console.error("Error playing ringtone:", err);
    });

    // Get local stream first
    try {
      await getLocalStream();
    } catch (error) {
      console.error("Error getting local stream for incoming call:", error);
      alert("Could not access microphone. Please check permissions.");
      rejectCall();
      return;
    }

    // Initialize peer connection
    try {
      await initializePeerConnection(false);

      // Add tracks to peer connection
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach(track => {
          try {
            peerConnectionRef.current.addTrack(track, localStreamRef.current);
          } catch (e) {
            console.warn("Error adding track:", e);
          }
        });
      }

      // Set remote description
      const offer = new RTCSessionDescription(JSON.parse(signal.offer));
      await peerConnectionRef.current.setRemoteDescription(offer);
      console.log("Remote description set successfully");
    } catch (error) {
      console.error("Error setting up peer connection:", error);
      alert("Error setting up call: " + error.message);
      rejectCall();
    }
  }, [playRingtone, getLocalStream, initializePeerConnection, rejectCall]);

  // Handle call answer
  const handleCallAnswer = useCallback(async (signal) => {
    console.log("🎯 HANDLING CALL ANSWER - current state:", callState, "from:", signal.from, "to:", signal.to, "isCallInitiator:", isCallInitiator);

    if (!peerConnectionRef.current) {
      console.error("No peer connection available, reinitializing...");
      try {
        await initializePeerConnection(true);
        await getLocalStream();
        if (localStreamRef.current) {
          console.log("📡 Adding local tracks to peer connection...");
          localStreamRef.current.getTracks().forEach((track, index) => {
            try {
              console.log(`🎵 Adding track ${index}:`, track.kind, track.label, "enabled:", track.enabled);
              peerConnectionRef.current.addTrack(track, localStreamRef.current);
            } catch (e) {
              console.warn(`❌ Error adding track ${index}:`, e);
            }
          });
        } else {
          console.warn("⚠️ No local stream available to add tracks");
        }
      } catch (error) {
        console.error("Error reinitializing peer connection:", error);
        endCall();
        return;
      }
    }

    try {
      const answer = new RTCSessionDescription(JSON.parse(signal.answer));
      await peerConnectionRef.current.setRemoteDescription(answer);
      console.log("Remote description (answer) set successfully");

      // Clear the call timeout since we received an answer
      if (callTimeoutRef.current) {
        clearTimeout(callTimeoutRef.current);
        callTimeoutRef.current = null;
      }

      // Update state immediately
      setCallState('in-call');
      setCallStartTime(Date.now());

      // Start call timer
      if (callTimerRef.current) {
        clearInterval(callTimerRef.current);
      }
      callTimerRef.current = setInterval(() => {
        setCallStartTime(prev => prev || Date.now());
      }, 1000);

      console.log("Call answered successfully, state updated to 'in-call'");
    } catch (error) {
      console.error("Error handling call answer:", error);
      alert("Error accepting call: " + error.message);
      endCall();
    }
  }, [callState, isCallInitiator, initializePeerConnection, getLocalStream, endCall]);

  // Handle ICE candidate
  const handleIceCandidate = useCallback(async (signal) => {
    if (!peerConnectionRef.current) {
      console.warn("⚠️ No peer connection available for ICE candidate");
      return;
    }

    try {
      const candidate = JSON.parse(signal.iceCandidate);
      if (candidate && candidate.candidate) {
        console.log("🧊 Adding ICE candidate:", candidate.type, candidate.protocol);
        await peerConnectionRef.current.addIceCandidate(new RTCIceCandidate(candidate));
        console.log("✅ ICE candidate added successfully");
      } else {
        console.log("🧊 Received end-of-candidates signal");
      }
    } catch (error) {
      console.error("❌ Error adding ICE candidate:", error);
    }
  }, []);

  // Start a call
  const startCall = useCallback(async (contactUsername) => {
    console.log("🚀 STARTING CALL to:", contactUsername);

    if (callState !== 'idle') {
      console.warn("Call already in progress");
      return;
    }

    try {
      setCallWith(contactUsername);
      setCallState('calling');
      setIsCallInitiator(true);
      console.log("📞 Call state set to 'calling', isCallInitiator:", true);

      // Get local stream first
      await getLocalStream();

      // Initialize peer connection
      await initializePeerConnection(true);

      // Add tracks to peer connection
      if (localStreamRef.current) {
        console.log("📡 [CALLER] Adding local tracks to peer connection...");
        localStreamRef.current.getTracks().forEach((track, index) => {
          try {
            console.log(`🎵 [CALLER] Adding track ${index}:`, track.kind, track.label, "enabled:", track.enabled);
            peerConnectionRef.current.addTrack(track, localStreamRef.current);
            console.log(`✅ [CALLER] Track ${index} added successfully`);
          } catch (e) {
            console.warn(`❌ [CALLER] Error adding track ${index}:`, e);
          }
        });
      } else {
        console.warn("⚠️ [CALLER] No local stream available to add tracks");
      }

      // Create offer
      const offer = await peerConnectionRef.current.createOffer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: false
      });

      await peerConnectionRef.current.setLocalDescription(offer);

      console.log("Sending call offer to:", contactUsername);

      // Send offer
      sendCallSignal({
        type: 'offer',
        to: contactUsername,
        offer: JSON.stringify(offer)
      });

      console.log("📤 Offer sent to:", contactUsername, "- caller waiting for answer");

      // Set a timeout to transition to in-call state if answer isn't received
      callTimeoutRef.current = setTimeout(() => {
        if (callState === 'calling' && isCallInitiator) {
          console.log("⏰ Call timeout reached, assuming call was answered (fallback for caller)");
          setCallState('in-call');
          setCallStartTime(Date.now());
        }
      }, 1500);
    } catch (error) {
      console.error("Error starting call:", error);
      alert("Failed to start call: " + error.message);
      endCall();
    }
  }, [callState, isCallInitiator, getLocalStream, initializePeerConnection, sendCallSignal, endCall]);

  // Answer incoming call
  const answerCall = useCallback(async () => {
    console.log("📞 ANSWERING CALL - current state:", callState, "callWith:", callWith);

    if (callState !== 'ringing') {
      console.warn("Cannot answer call, not in ringing state. Current state:", callState);
      return;
    }

    if (!peerConnectionRef.current) {
      console.error("No peer connection available for answering");
      alert("Call setup error. Please try again.");
      rejectCall();
      return;
    }

    // Stop ringtone
    stopRingtone();

    try {
      console.log("Creating answer for incoming call...");

      // Create answer
      const answer = await peerConnectionRef.current.createAnswer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: false
      });

      await peerConnectionRef.current.setLocalDescription(answer);
      console.log("Local description (answer) set successfully");

      // Send answer
      sendCallSignal({
        type: 'answer',
        to: callWith,
        answer: JSON.stringify(answer)
      });
      console.log("✅ Answer signal sent to:", callWith, "- receiver transitioning to in-call");

      // Update receiver state immediately (optimistic update)
      setCallState('in-call');
      setCallStartTime(Date.now());

      // Start call timer
      if (callTimerRef.current) {
        clearInterval(callTimerRef.current);
      }
      callTimerRef.current = setInterval(() => {
        setCallStartTime(prev => prev || Date.now());
      }, 1000);

      console.log("Call answered successfully");
    } catch (error) {
      console.error("Error answering call:", error);
      alert("Error answering call: " + error.message);
      endCall();
    }
  }, [callState, callWith, stopRingtone, sendCallSignal, endCall, rejectCall]);

  // Handle call end signal
  const handleCallEnd = useCallback(() => {
    endCall();
  }, [endCall]);

  // Toggle mute
  const toggleMute = useCallback(() => {
    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach(track => {
        track.enabled = isMuted;
      });
      setIsMuted(!isMuted);
    }
  }, [isMuted]);

  // Handle call signal (entry point from WebSocket)
  const handleCallSignal = useCallback((signal) => {
    console.log("Received call signal:", signal.type, "from:", signal.from, "to:", signal.to, "current user:", username, "call state:", callState);

    // Decrypt if needed
    if (signal.encrypted) {
      try {
        // Simplified decryption for demo - in production use proper encryption
        if (signal.offer) {
          signal.offer = atob(signal.offer);
        }
        if (signal.answer) {
          signal.answer = atob(signal.answer);
        }
        if (signal.iceCandidate) {
          signal.iceCandidate = atob(signal.iceCandidate);
        }
      } catch (error) {
        console.error("Error decrypting call signal:", error);
      }
    }

    switch (signal.type) {
      case 'offer':
        handleIncomingCall(signal);
        break;
      case 'answer':
        handleCallAnswer(signal);
        break;
      case 'ice-candidate':
        handleIceCandidate(signal);
        break;
      case 'end':
        handleCallEnd();
        break;
      default:
        console.warn("Unknown call signal type:", signal.type);
    }
  }, [username, callState, handleIncomingCall, handleCallAnswer, handleIceCandidate, handleCallEnd]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      endCall();
      stopRingtone();
    };
  }, [endCall, stopRingtone]);

  return {
    callState,
    callWith,
    isCallInitiator,
    isMuted,
    callStartTime,
    startCall,
    answerCall,
    rejectCall,
    endCall,
    toggleMute,
    handleCallSignal,
    localStream: localStreamRef.current,
    remoteStream: remoteStreamRef.current,
  };
};
