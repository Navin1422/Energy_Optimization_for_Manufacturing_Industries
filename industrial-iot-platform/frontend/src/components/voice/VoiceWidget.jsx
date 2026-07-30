import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Mic, MicOff, Volume2, Sparkles, Send, X, Bot, Zap, Phone, PhoneOff, Radio } from "lucide-react";
import { useApp } from "../../context/AppContext";
import { sendVoiceQuery } from "../../services/api";

export function VoiceWidget() {
  const navigate = useNavigate();
  const {
    currentLoad,
    maxLoad,
    batterySOC,
    batteryMode,
    machines,
    safetyDecisions,
    hitlRequests,
    injectPowerSpike,
    triggerMachineAnomaly,
    setBatteryMode,
    triggerBackendPipeline,
    resetSimulation,
    handleHitlApprove,
    handleHitlReject,
    addLogEntry,
  } = useApp();

  const [isOpen, setIsOpen] = useState(false);
  const [isLiveCall, setIsLiveCall] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [transcriptInput, setTranscriptInput] = useState("");
  const [liveTranscript, setLiveTranscript] = useState("");
  const [messages, setMessages] = useState([
    {
      sender: "agent",
      text: "Hello! I am VoltGuard Voice Agent. Talk to me in real-time or give commands to control the plant.",
      time: new Date().toLocaleTimeString("en-US", { hour12: false, hour: "2-digit", minute: "2-digit" }),
    },
  ]);

  const recognitionRef = useRef(null);
  const audioRef = useRef(null);
  const chatEndRef = useRef(null);
  const isLiveCallRef = useRef(isLiveCall);
  const isProcessingRef = useRef(isProcessing);
  const isPlayingAudioRef = useRef(isPlayingAudio);

  // Keep refs in sync for callback closures
  useEffect(() => {
    isLiveCallRef.current = isLiveCall;
    isProcessingRef.current = isProcessing;
    isPlayingAudioRef.current = isPlayingAudio;
  }, [isLiveCall, isProcessing, isPlayingAudio]);

  // Auto-scroll chat
  useEffect(() => {
    if (isOpen && chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen]);

  // Execute website task immediately upon AI response
  const executeWebsiteTask = useCallback((action) => {
    if (!action || !action.type || action.type === "NONE") return;

    const { type, payload } = action;
    console.log("⚡ Instant Voice Action Executing:", type, payload);

    switch (type) {
      case "INJECT_SPIKE":
        injectPowerSpike(payload.amount || 300);
        break;
      case "SIMULATE_ANOMALY":
        triggerMachineAnomaly(payload.machine_id || 1, payload.type || "vibration");
        break;
      case "SET_BATTERY_MODE":
        setBatteryMode(payload.mode || "FORCE_DISCHARGE");
        break;
      case "TRIGGER_PIPELINE":
        triggerBackendPipeline();
        break;
      case "RESET":
        resetSimulation();
        break;
      case "NAVIGATE":
        if (payload.path) navigate(payload.path);
        break;
      case "APPROVE_HITL":
        if (payload.request_id) handleHitlApprove(payload.request_id);
        break;
      case "REJECT_HITL":
        if (payload.request_id) handleHitlReject(payload.request_id);
        break;
      default:
        break;
    }

    addLogEntry(`[REAL-TIME VOICE ACTION] Executed ${type}`, "info");
  }, [injectPowerSpike, triggerMachineAnomaly, setBatteryMode, triggerBackendPipeline, resetSimulation, navigate, handleHitlApprove, handleHitlReject, addLogEntry]);

  const silenceTimerRef = useRef(null);

  // Safely restart microphone for continuous hands-free voice call
  const safeRestartMic = useCallback(() => {
    if (!isLiveCallRef.current || isProcessingRef.current || isPlayingAudioRef.current) return;

    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch (e) {}

      setTimeout(() => {
        if (!isLiveCallRef.current || isProcessingRef.current || isPlayingAudioRef.current) return;
        try {
          setLiveTranscript("");
          recognitionRef.current.start();
          setIsListening(true);
        } catch (e) {
          // Retry start if browser DOM state was transitioning
          setTimeout(() => {
            try {
              if (isLiveCallRef.current && !isProcessingRef.current && !isPlayingAudioRef.current) {
                recognitionRef.current.start();
                setIsListening(true);
              }
            } catch (err) {
              setIsListening(false);
            }
          }, 300);
        }
      }, 150);
    }
  }, []);

  // Resume listening after speech output
  const resumeListening = useCallback(() => {
    safeRestartMic();
  }, [safeRestartMic]);

  // Play ElevenLabs audio
  const playElevenLabsAudio = useCallback((b64Audio) => {
    if (!b64Audio) {
      if (isLiveCallRef.current) resumeListening();
      return;
    }

    try {
      if (audioRef.current) {
        audioRef.current.pause();
      }

      const audioSrc = `data:audio/mp3;base64,${b64Audio}`;
      const audio = new Audio(audioSrc);
      audioRef.current = audio;

      audio.onplay = () => setIsPlayingAudio(true);
      audio.onended = () => {
        setIsPlayingAudio(false);
        if (isLiveCallRef.current) {
          setTimeout(resumeListening, 300);
        }
      };
      audio.onerror = () => {
        setIsPlayingAudio(false);
        if (isLiveCallRef.current) resumeListening();
      };

      audio.play().catch((err) => {
        console.warn("Audio playback issue:", err);
        setIsPlayingAudio(false);
        if (isLiveCallRef.current) resumeListening();
      });
    } catch (e) {
      console.error("Audio error:", e);
      setIsPlayingAudio(false);
      if (isLiveCallRef.current) resumeListening();
    }
  }, [resumeListening]);

  // Query Backend & trigger real-time actions
  const handleSendQuery = useCallback(async (queryText) => {
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    const text = queryText.trim();
    if (!text || isProcessingRef.current) return;

    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch (e) {}
      setIsListening(false);
    }

    const userTime = new Date().toLocaleTimeString("en-US", { hour12: false, hour: "2-digit", minute: "2-digit" });
    setMessages((prev) => [...prev, { sender: "user", text, time: userTime }]);
    setTranscriptInput("");
    setLiveTranscript("");
    setIsProcessing(true);

    const plantContext = {
      current_grid_load_kw: currentLoad,
      max_grid_ceiling_kw: maxLoad,
      bess_battery_soc_pct: batterySOC,
      bess_mode: batteryMode,
      active_machines_count: machines.length,
      machines_summary: machines.map((m) => `${m.name}: status=${m.status}, health=${m.healthScore}, vib=${m.vibration}mm/s, temp=${m.temperature}°C`),
      pending_hitl_count: hitlRequests.filter((r) => r.status === "PENDING").length,
    };

    try {
      const response = await sendVoiceQuery(text, plantContext);
      const agentTime = new Date().toLocaleTimeString("en-US", { hour12: false, hour: "2-digit", minute: "2-digit" });

      setMessages((prev) => [
        ...prev,
        {
          sender: "agent",
          text: response.text_response,
          action: response.action,
          time: agentTime,
        },
      ]);

      // 1. INSTANT WEBSITE ACTION EXECUTION
      if (response.action && response.action.type !== "NONE") {
        executeWebsiteTask(response.action);
      }

      // 2. SPOKEN AUDIO RESPONSE
      if (response.audio_base64) {
        playElevenLabsAudio(response.audio_base64);
      } else if (isLiveCallRef.current) {
        resumeListening();
      }
    } catch (err) {
      console.error("Voice query error:", err);
      const agentTime = new Date().toLocaleTimeString("en-US", { hour12: false, hour: "2-digit", minute: "2-digit" });
      setMessages((prev) => [
        ...prev,
        {
          sender: "agent",
          text: "I experienced a connection issue. Reconnecting...",
          time: agentTime,
        },
      ]);
      if (isLiveCallRef.current) setTimeout(resumeListening, 800);
    } finally {
      setIsProcessing(false);
    }
  }, [currentLoad, maxLoad, batterySOC, batteryMode, machines, hitlRequests, executeWebsiteTask, playElevenLabsAudio, resumeListening]);

  // Speech Recognition Initialization with Silence Detection Timer
  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = "en-US";

      recognition.onresult = (event) => {
        let interim = "";
        let final = "";

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            final += event.results[i][0].transcript;
          } else {
            interim += event.results[i][0].transcript;
          }
        }

        const currentText = final || interim;
        setLiveTranscript(currentText);

        // 1. Immediate submit on Browser `isFinal`
        if (final.trim() && !isProcessingRef.current && !isPlayingAudioRef.current) {
          if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
          handleSendQuery(final);
          return;
        }

        // 2. Silence Timer Fallback (1.2s auto-submit if user stops talking)
        if (interim.trim() && isLiveCallRef.current && !isProcessingRef.current && !isPlayingAudioRef.current) {
          if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
          silenceTimerRef.current = setTimeout(() => {
            if (currentText.trim() && !isProcessingRef.current && !isPlayingAudioRef.current) {
              console.log("⏱️ Silence timer triggered auto-submit:", currentText);
              handleSendQuery(currentText);
            }
          }, 1200);
        }
      };

      recognition.onerror = (event) => {
        if (event.error !== "no-speech") {
          console.warn("Speech recognition error:", event.error);
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        // Auto-restart microphone if in Live Call mode and not processing/playing
        if (isLiveCallRef.current && !isProcessingRef.current && !isPlayingAudioRef.current) {
          setTimeout(safeRestartMic, 300);
        }
      };

      recognitionRef.current = recognition;
    }
  }, [handleSendQuery, safeRestartMic]);


  // Toggle Continuous Real-Time Voice Call
  const toggleLiveCall = () => {
    if (!recognitionRef.current) {
      alert("Web Speech API is not supported in this browser. You can type commands in the chat input.");
      return;
    }

    if (isLiveCall) {
      setIsLiveCall(false);
      isLiveCallRef.current = false;
      try { recognitionRef.current.stop(); } catch (e) {}
      if (audioRef.current) audioRef.current.pause();
      setIsListening(false);
      setIsPlayingAudio(false);
    } else {
      setIsOpen(true);
      setIsLiveCall(true);
      isLiveCallRef.current = true;
      setLiveTranscript("");
      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch (e) {}
    }
  };

  const toggleSingleMic = () => {
    if (isLiveCall) {
      toggleLiveCall();
      return;
    }
    if (isListening) {
      try { recognitionRef.current?.stop(); } catch (e) {}
      setIsListening(false);
    } else {
      setIsOpen(true);
      try {
        recognitionRef.current?.start();
        setIsListening(true);
      } catch (e) {}
    }
  };

  return (
    <>
      {/* Floating Control Button */}
      <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3">
        {!isOpen && (
          <button
            onClick={() => {
              setIsOpen(true);
              toggleLiveCall();
            }}
            className="group relative flex items-center gap-3 px-5 py-3.5 rounded-full bg-gradient-to-r from-emerald-600 via-indigo-600 to-purple-600 text-white font-bold text-xs shadow-[0_0_35px_rgba(99,102,241,0.6)] hover:shadow-[0_0_50px_rgba(99,102,241,0.9)] hover:scale-105 transition-all duration-300 border border-emerald-400/40"
          >
            <span className="absolute -inset-1 rounded-full bg-emerald-500/30 animate-ping opacity-75 pointer-events-none" />
            <Phone className="w-4 h-4 text-emerald-300 animate-bounce" />
            <span className="tracking-wider">START LIVE VOICE CALL</span>
          </button>
        )}
      </div>

      {/* Real-Time Voice Agent Window */}
      {isOpen && (
        <div className="fixed bottom-6 right-6 z-50 w-96 max-w-[calc(100vw-2rem)] rounded-3xl border border-indigo-500/40 bg-slate-950/98 backdrop-blur-2xl shadow-[0_25px_80px_rgba(0,0,0,0.85)] overflow-hidden flex flex-col transition-all duration-300 animate-in fade-in slide-in-from-bottom-8">
          {/* Top Bar */}
          <div className="p-4 border-b border-slate-800 bg-gradient-to-r from-slate-900 via-indigo-950/60 to-slate-900 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="w-10 h-10 rounded-full bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400">
                  <Bot className="w-6 h-6" />
                </div>
                {(isListening || isPlayingAudio || isLiveCall) && (
                  <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-500 animate-ping" />
                )}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-slate-100">VoltGuard Voice Agent</h3>
                  {isLiveCall && (
                    <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 flex items-center gap-1">
                      <Radio className="w-3 h-3 animate-pulse text-emerald-400" /> LIVE CALL
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-indigo-300 font-mono">
                  Gemini 2.5 Flash + ElevenLabs TTS
                </p>
              </div>
            </div>

            <button
              onClick={() => {
                if (isLiveCall) toggleLiveCall();
                setIsOpen(false);
              }}
              className="p-1.5 rounded-full text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Live Soundwave & Call Mode Control Header */}
          <div className="p-4 bg-slate-900/90 border-b border-slate-800/80 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Volume2 className={`w-4 h-4 ${isPlayingAudio ? "text-emerald-400 animate-bounce" : isListening ? "text-indigo-400" : "text-slate-500"}`} />
                <span className="text-xs font-semibold text-slate-200">
                  {isListening
                    ? "🎤 Listening to your voice..."
                    : isProcessing
                    ? "🧠 Gemini reasoning & generating task..."
                    : isPlayingAudio
                    ? "🔊 ElevenLabs speaking response..."
                    : isLiveCall
                    ? "⏸️ Mic paused"
                    : "Standby"}
                </span>

                {isLiveCall && !isListening && !isProcessing && !isPlayingAudio && (
                  <button
                    onClick={safeRestartMic}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 hover:bg-amber-500/30 flex items-center gap-1 animate-pulse"
                  >
                    <Mic className="w-3 h-3 text-amber-400" /> Tap to Resume Mic
                  </button>
                )}

              </div>

              <button
                onClick={toggleLiveCall}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 ${
                  isLiveCall
                    ? "bg-rose-500/20 text-rose-300 border border-rose-500/40 hover:bg-rose-500/30"
                    : "bg-emerald-500 text-slate-950 hover:bg-emerald-400 shadow-md"
                }`}
              >
                {isLiveCall ? (
                  <>
                    <PhoneOff className="w-3.5 h-3.5" /> End Call
                  </>
                ) : (
                  <>
                    <Phone className="w-3.5 h-3.5" /> Start Call
                  </>
                )}
              </button>
            </div>

            {/* Soundwave Visualizer Spectrum */}
            <div className="h-8 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-center gap-1 px-4 overflow-hidden">
              {(isListening || isPlayingAudio || isProcessing) ? (
                Array.from({ length: 18 }).map((_, i) => (
                  <span
                    key={i}
                    className={`w-1 rounded-full transition-all ${
                      isPlayingAudio
                        ? "bg-emerald-400 animate-pulse"
                        : isListening
                        ? "bg-indigo-400 animate-pulse"
                        : "bg-purple-500 animate-pulse"
                    }`}
                    style={{
                      height: `${Math.max(20, Math.sin((i + Date.now() / 200) * 0.8) * 100)}%`,
                      animationDelay: `${(i % 5) * 100}ms`,
                    }}
                  />
                ))
              ) : (
                <span className="text-[11px] text-slate-500 font-mono">Continuous Voice Loop Idle</span>
              )}
            </div>

            {liveTranscript && (
              <div className="text-[11px] italic text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 rounded-lg px-2.5 py-1.5">
                "{liveTranscript}"
              </div>
            )}
          </div>

          {/* Transcript / Dialogue Area */}
          <div className="p-4 flex-1 max-h-72 overflow-y-auto space-y-3 text-xs">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${
                  msg.sender === "user" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[85%] p-3 rounded-2xl ${
                    msg.sender === "user"
                      ? "bg-indigo-600 text-white rounded-br-none"
                      : "bg-slate-900 border border-slate-800 text-slate-200 rounded-bl-none shadow-md"
                  }`}
                >
                  <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                  {msg.action && msg.action.type !== "NONE" && (
                    <div className="mt-2 pt-2 border-t border-white/10 flex items-center gap-1.5 text-[10px] text-emerald-300 font-mono font-bold">
                      <Zap className="w-3 h-3 text-emerald-400" />
                      <span>Executed Task: {msg.action.type}</span>
                    </div>
                  )}
                </div>
                <span className="text-[9px] text-slate-500 mt-1 px-1">{msg.time}</span>
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>

          {/* Preset Commands */}
          <div className="px-3 py-2 bg-slate-900/50 border-t border-slate-800/50 flex items-center gap-1.5 overflow-x-auto text-[10px]">
            <button
              onClick={() => handleSendQuery("Inject a 300 kW power spike and switch battery to force discharge")}
              className="px-2.5 py-1 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30 whitespace-nowrap hover:bg-rose-500/25 transition"
            >
              ⚡ Inject Spike
            </button>
            <button
              onClick={() => handleSendQuery("Run full AI swarm pipeline and safety evaluation")}
              className="px-2.5 py-1 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 whitespace-nowrap hover:bg-indigo-500/25 transition"
            >
              🤖 Run AI Pipeline
            </button>
            <button
              onClick={() => handleSendQuery("Simulate bearing damage on Chiller #1")}
              className="px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 whitespace-nowrap hover:bg-amber-500/25 transition"
            >
              ⚠️ Chiller Anomaly
            </button>
          </div>

          {/* Input Footer */}
          <div className="p-3 bg-slate-950 border-t border-slate-800 flex items-center gap-2">
            <button
              onClick={toggleSingleMic}
              className={`p-2.5 rounded-full transition-all ${
                isListening
                  ? "bg-rose-500 text-white animate-pulse shadow-[0_0_15px_rgba(244,63,94,0.6)]"
                  : "bg-slate-800 text-slate-300 hover:bg-slate-700"
              }`}
              title="Mic Toggle"
            >
              {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            <input
              type="text"
              value={transcriptInput}
              onChange={(e) => setTranscriptInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSendQuery(transcriptInput)}
              placeholder={isLiveCall ? "Live Call active... speak naturally" : "Type command or query..."}
              className="flex-1 bg-slate-900 border border-slate-800 rounded-full px-4 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
            />

            <button
              onClick={() => handleSendQuery(transcriptInput)}
              disabled={!transcriptInput.trim() || isProcessing}
              className="p-2.5 rounded-full bg-indigo-600 text-white disabled:opacity-40 hover:bg-indigo-500 transition"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
