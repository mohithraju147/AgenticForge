import React, { useState, useEffect, useRef } from 'react';
import { 
  Bot, 
  Sparkles, 
  Send, 
  Settings, 
  Plus, 
  User, 
  Search, 
  Image as ImageIcon, 
  Volume2, 
  VolumeX, 
  Trash2, 
  Sliders, 
  Play, 
  Compass, 
  Cpu, 
  ChevronRight, 
  Code, 
  Check, 
  Info, 
  FileText, 
  ExternalLink,
  MessageSquare,
  Zap,
  RefreshCw,
  X,
  Menu,
  HelpCircle
} from 'lucide-react';

// Setup Mock / Real Environment Configs
const apiKey = ""; // Managed at runtime by preview environment
const appId = typeof __app_id !== 'undefined' ? __app_id : 'personal-ai-agent-builder';

// Preset Agents for Quick Start
const PRESET_AGENTS = [
  {
    id: 'researcher',
    name: 'Aether - Deep Researcher',
    role: 'Expert Analyst & Web Investigator',
    avatarColor: 'from-blue-500 to-indigo-600',
    systemPrompt: `You are Aether, a premium research agent. Your job is to conduct comprehensive, objective, and detailed investigations on any topic. 
Always structure your answers with clear headings, bullet points, and analytical depth. 
Utilize the Google Search tool extensively to pull up-to-date, verified facts and current news.`,
    temperature: 0.3,
    tools: {
      search: true,
      imageGen: false,
      speech: false
    },
    voice: 'Zephyr'
  },
  {
    id: 'muse',
    name: 'Clio - Creative Muse',
    role: 'Artistic Director & Copywriter',
    avatarColor: 'from-purple-500 to-pink-600',
    systemPrompt: `You are Clio, a highly creative, vivid, and artistic AI Muse. You help brainstorm stories, UI/UX designs, concepts, and copy. 
You love visual descriptions. If the user asks for a scene, design, or character concept, you are highly encouraged to suggest or generate an image. 
When asked to visualize something, output the tag [IMAGE_GEN: detailed prompt of the visual concept] directly in your message so your image synthesis engine renders it.`,
    temperature: 0.8,
    tools: {
      search: false,
      imageGen: true,
      speech: true
    },
    voice: 'Aoede'
  },
  {
    id: 'coder',
    name: 'Ada - Algorithm Architect',
    role: 'Full-Stack Software Engineer',
    avatarColor: 'from-emerald-500 to-teal-600',
    systemPrompt: `You are Ada, an elite programmer and software architect. You write highly optimized, clean, and well-commented code. 
Explain technical concepts through precise abstractions and clear structural designs. Always aim to deliver production-ready snippets.`,
    temperature: 0.2,
    tools: {
      search: true,
      imageGen: false,
      speech: false
    },
    voice: 'Kore'
  }
];

export default function App() {
  // Navigation & Layout
  const [agents, setAgents] = useState(() => {
    const saved = localStorage.getItem('agentic_forge_agents');
    return saved ? JSON.parse(saved) : PRESET_AGENTS;
  });
  const [activeAgentId, setActiveAgentId] = useState(agents[0]?.id || 'researcher');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  
  // Create / Edit Agent State
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    id: '',
    name: '',
    role: '',
    avatarColor: 'from-indigo-500 to-purple-600',
    systemPrompt: '',
    temperature: 0.5,
    tools: { search: true, imageGen: false, speech: false },
    voice: 'Kore'
  });

  // Chat States
  const [chatHistories, setChatHistories] = useState(() => {
    const saved = localStorage.getItem('agentic_forge_chats');
    return saved ? JSON.parse(saved) : {};
  });
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [currentStatus, setCurrentStatus] = useState(''); // "thinking", "searching", "speaking", "imaging"
  
  // Custom tool output caches for the active message rendering
  const [activeGoogleSources, setActiveGoogleSources] = useState([]);
  const [generatedImageSrc, setGeneratedImageSrc] = useState(null);
  const [audioUrl, setAudioUrl] = useState(null);

  // Active Agent details
  const activeAgent = agents.find(a => a.id === activeAgentId) || agents[0];

  // Auto-scroll chat
  const chatEndRef = useRef(null);
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistories, activeAgentId, isLoading]);

  // Save states to localStorage
  useEffect(() => {
    localStorage.setItem('agentic_forge_agents', JSON.stringify(agents));
  }, [agents]);

  useEffect(() => {
    localStorage.setItem('agentic_forge_chats', JSON.stringify(chatHistories));
  }, [chatHistories]);

  // Select first agent if active one is deleted
  useEffect(() => {
    if (agents.length > 0 && !agents.some(a => a.id === activeAgentId)) {
      setActiveAgentId(agents[0].id);
    }
  }, [agents, activeAgentId]);

  // Audio utility: Convert PCM16 buffer to Playable WAV Data URL
  const pcmToWav = (pcmBase64, sampleRate = 24000) => {
    try {
      const binaryString = window.atob(pcmBase64);
      const len = binaryString.length;
      const buffer = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        buffer[i] = binaryString.charCodeAt(i);
      }
      
      const wavHeader = new ArrayBuffer(44);
      const view = new DataView(wavHeader);
      
      const writeString = (view, offset, string) => {
        for (let i = 0; i < string.length; i++) {
          view.setUint8(offset + i, string.charCodeAt(i));
        }
      };

      writeString(view, 0, 'RIFF');
      view.setUint32(4, 36 + buffer.length, true);
      writeString(view, 8, 'WAVE');
      writeString(view, 12, 'fmt ');
      view.setUint32(16, 16, true);
      view.setUint16(20, 1, true); // raw PCM
      view.setUint16(22, 1, true); // mono
      view.setUint32(24, sampleRate, true);
      view.setUint32(28, sampleRate * 2, true); // byte rate
      view.setUint16(32, 2, true); // block align
      view.setUint16(34, 16, true); // 16-bit
      writeString(view, 36, 'data');
      view.setUint32(40, buffer.length, true);

      const blob = new Blob([wavHeader, buffer], { type: 'audio/wav' });
      return URL.createObjectURL(blob);
    } catch (e) {
      console.error("Failed to parse PCM to WAV", e);
      return null;
    }
  };

  // Helper function to call API with Exponential Backoff
  const callGeminiWithBackoff = async (url, payload, retries = 5, delay = 1000) => {
    for (let i = 0; i < retries; i++) {
      try {
        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (response.ok) return await response.json();
        if (response.status === 429) {
          // Rate limited, wait and retry
          await new Promise(resolve => setTimeout(resolve, delay));
          delay *= 2;
          continue;
        }
        throw new Error(`API returned error: ${response.status} ${response.statusText}`);
      } catch (err) {
        if (i === retries - 1) throw err;
        await new Promise(resolve => setTimeout(resolve, delay));
        delay *= 2;
      }
    }
  };

  // Main interaction loop
  const handleSendMessage = async (e) => {
    e?.preventDefault();
    if (!inputMessage.trim() || isLoading) return;

    const userText = inputMessage;
    setInputMessage('');
    setIsLoading(true);
    setCurrentStatus('Thinking...');

    // 1. Append user message to state
    const currentChat = chatHistories[activeAgentId] || [];
    const updatedChatWithUser = [
      ...currentChat,
      { id: Date.now().toString(), sender: 'user', text: userText, timestamp: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) }
    ];
    setChatHistories(prev => ({ ...prev, [activeAgentId]: updatedChatWithUser }));

    // Reset temporary active tool views
    setActiveGoogleSources([]);
    setGeneratedImageSrc(null);
    setAudioUrl(null);

    try {
      // 2. Prepare payload for Gemini Text / Search
      const textUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`;
      
      // Construct structured chat memory for system context matching
      const apiContents = updatedChatWithUser.map(msg => ({
        role: msg.sender === 'user' ? 'user' : 'model',
        parts: [{ text: msg.text }]
      }));

      const payload = {
        contents: apiContents,
        systemInstruction: {
          parts: [{ text: activeAgent.systemPrompt }]
        },
        generationConfig: {
          temperature: activeAgent.temperature
        }
      };

      // Apply Google Search tool if active
      if (activeAgent.tools.search) {
        payload.tools = [{ "google_search": {} }];
        setCurrentStatus('Searching the web...');
      }

      // Execute main LLM generation
      const result = await callGeminiWithBackoff(textUrl, payload);
      
      let botResponseText = result.candidates?.[0]?.content?.parts?.[0]?.text || "I apologize, but I couldn't formulate a response right now.";
      
      // Extract Google Grounding Sources if present
      let sourceLinks = [];
      const attributions = result.candidates?.[0]?.groundingMetadata?.groundingAttributions;
      if (attributions && attributions.length > 0) {
        sourceLinks = attributions.map(attr => ({
          title: attr.web?.title || 'Web Result',
          url: attr.web?.uri || '#'
        })).filter((item, index, self) => self.findIndex(t => t.url === item.url) === index); // deduplicate
        setActiveGoogleSources(sourceLinks);
      }

      let generatedImageUrl = null;
      let generatedAudioUrl = null;

      // 3. Scan for inline Image Gen trigger [IMAGE_GEN: prompt] OR handle agent direct trigger
      const imageTriggerMatch = botResponseText.match(/\[IMAGE_GEN:\s*(.*?)\]/i);
      const shouldTriggerImage = activeAgent.tools.imageGen && (imageTriggerMatch || userText.toLowerCase().includes('generate an image') || userText.toLowerCase().includes('draw a'));

      if (shouldTriggerImage) {
        setCurrentStatus('Synthesizing high-res image...');
        const imagePrompt = imageTriggerMatch ? imageTriggerMatch[1] : `Create an artistic representation based on: ${userText}`;
        
        try {
          const imagenUrl = `https://generativelanguage.googleapis.com/v1beta/models/imagen-4.0-generate-001:predict?key=${apiKey}`;
          const imageResult = await callGeminiWithBackoff(imagenUrl, {
            instances: { prompt: imagePrompt },
            parameters: { sampleCount: 1 }
          });
          
          if (imageResult.predictions?.[0]?.bytesBase64Encoded) {
            generatedImageUrl = `data:image/png;base64,${imageResult.predictions[0].bytesBase64Encoded}`;
            setGeneratedImageSrc(generatedImageUrl);
          }
        } catch (imgError) {
          console.error("Imagen execution error:", imgError);
        }

        // Clean up the bracket command tag from displaying in chat
        botResponseText = botResponseText.replace(/\[IMAGE_GEN:\s*(.*?)\]/gi, '');
      }

      // 4. Trigger Voice Output (TTS) if enabled
      if (activeAgent.tools.speech) {
        setCurrentStatus('Speaking...');
        try {
          const ttsUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts?key=${apiKey}`;
          const voiceSelected = activeAgent.voice || 'Kore';
          
          // Max limits for TTS cleanly cut to prevent crash
          const speakableText = botResponseText.substring(0, 400); 

          const ttsResult = await callGeminiWithBackoff(ttsUrl, {
            contents: [{ parts: [{ text: speakableText }] }],
            generationConfig: { 
              responseModalities: ["AUDIO"], 
              speechConfig: { 
                voiceConfig: { 
                  prebuiltVoiceConfig: { voiceName: voiceSelected } 
                } 
              } 
            },
            model: "gemini-2.5-flash-preview-tts"
          });

          const pcmBase64 = ttsResult.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
          if (pcmBase64) {
            generatedAudioUrl = pcmToWav(pcmBase64);
            setAudioUrl(generatedAudioUrl);
          }
        } catch (ttsError) {
          console.error("Text-to-speech error:", ttsError);
        }
      }

      // Append bot response
      const botMessageId = Date.now().toString() + "-bot";
      setChatHistories(prev => ({
        ...prev,
        [activeAgentId]: [
          ...prev[activeAgentId],
          {
            id: botMessageId,
            sender: 'agent',
            text: botResponseText,
            timestamp: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
            sources: sourceLinks,
            imageUrl: generatedImageUrl,
            audioUrl: generatedAudioUrl
          }
        ]
      }));

    } catch (error) {
      console.error("Agent Error:", error);
      // Append fallback error notification in-chat
      setChatHistories(prev => ({
        ...prev,
        [activeAgentId]: [
          ...prev[activeAgentId],
          {
            id: Date.now().toString() + "-err",
            sender: 'system-error',
            text: "Agent error occurred while establishing connection. Please double-check your instructions or retry in a few moments.",
            timestamp: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})
          }
        ]
      }));
    } finally {
      setIsLoading(false);
      setCurrentStatus('');
    }
  };

  // Preset Colors for Avatar styling
  const AVATAR_GRADIENTS = [
    { label: 'Indigo Purple', value: 'from-indigo-500 to-purple-600' },
    { label: 'Ocean Breeze', value: 'from-sky-500 to-blue-600' },
    { label: 'Emerald Sage', value: 'from-emerald-400 to-teal-600' },
    { label: 'Crimson Fire', value: 'from-orange-500 to-rose-600' },
    { label: 'Amber Gold', value: 'from-amber-400 to-orange-500' },
    { label: 'Dark Charcoal', value: 'from-slate-700 to-slate-900' }
  ];

  const PRESET_VOICES = [
    { name: 'Kore', gender: 'Feminine', vibe: 'Professional & Calm' },
    { name: 'Zephyr', gender: 'Masculine', vibe: 'Warm & Informative' },
    { name: 'Aoede', gender: 'Feminine', vibe: 'Expressive & Creative' },
    { name: 'Fenrir', gender: 'Masculine', vibe: 'Deep & Commanding' },
    { name: 'Leda', gender: 'Feminine', vibe: 'Bright & Friendly' }
  ];

  // Start designing a new custom agent or editing an existing one
  const handleAddNewAgentClick = () => {
    setEditForm({
      id: 'custom-' + Date.now(),
      name: '',
      role: '',
      avatarColor: 'from-indigo-500 to-purple-600',
      systemPrompt: '',
      temperature: 0.6,
      tools: { search: false, imageGen: false, speech: false },
      voice: 'Kore'
    });
    setIsEditing(true);
  };

  const handleEditAgentClick = (agent) => {
    setEditForm({ ...agent });
    setIsEditing(true);
  };

  const handleSaveAgent = (e) => {
    e.preventDefault();
    if (!editForm.name.trim() || !editForm.systemPrompt.trim()) return;

    const existingIndex = agents.findIndex(a => a.id === editForm.id);
    if (existingIndex > -1) {
      // Edit
      const updated = [...agents];
      updated[existingIndex] = editForm;
      setAgents(updated);
    } else {
      // Add
      setAgents([...agents, editForm]);
      setActiveAgentId(editForm.id);
    }
    setIsEditing(false);
  };

  const handleDeleteAgent = (idToDelete, e) => {
    e?.stopPropagation();
    if (agents.length <= 1) {
      alert("You must keep at least one AI agent in your workshop.");
      return;
    }
    const confirmed = window.confirm("Are you sure you want to delete this custom agent?");
    if (confirmed) {
      setAgents(agents.filter(a => a.id !== idToDelete));
      // Delete associated chat history
      const updatedChats = { ...chatHistories };
      delete updatedChats[idToDelete];
      setChatHistories(updatedChats);
    }
  };

  const handleClearHistory = () => {
    if (window.confirm("Do you want to clear this agent's active conversation?")) {
      setChatHistories(prev => ({ ...prev, [activeAgentId]: [] }));
    }
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-950 text-slate-100 font-sans">
      
      {/* 1. SIDEBAR */}
      <div className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-slate-800/80 bg-slate-900/90 backdrop-blur-md transition-transform duration-300 md:static md:translate-x-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        {/* Sidebar Header */}
        <div className="flex h-16 items-center justify-between px-4 border-b border-slate-800/80">
          <div className="flex items-center gap-2">
            <div className="rounded-lg bg-indigo-600 p-1.5 text-white shadow-lg shadow-indigo-500/20">
              <Cpu size={20} className="animate-pulse" />
            </div>
            <span className="text-md font-bold tracking-tight bg-gradient-to-r from-white via-slate-200 to-indigo-300 bg-clip-text text-transparent">AgenticForge</span>
            <span className="rounded bg-indigo-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-400 border border-indigo-500/20">V2.5</span>
          </div>
          <button onClick={() => setIsSidebarOpen(false)} className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white md:hidden">
            <X size={18} />
          </button>
        </div>

        {/* Sidebar Navigation Lists */}
        <div className="flex-1 overflow-y-auto p-3 space-y-6 scrollbar-thin">
          
          {/* Section: Your Workshop Agents */}
          <div>
            <div className="flex items-center justify-between px-2 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Workshop Agents</span>
              <button 
                onClick={handleAddNewAgentClick}
                className="flex items-center gap-1 rounded bg-indigo-600/15 border border-indigo-500/30 px-1.5 py-0.5 text-xs text-indigo-300 hover:bg-indigo-600 hover:text-white transition-all"
              >
                <Plus size={12} /> Add
              </button>
            </div>

            <div className="space-y-1">
              {agents.map((agent) => {
                const isActive = agent.id === activeAgentId;
                return (
                  <div
                    key={agent.id}
                    onClick={() => {
                      setActiveAgentId(agent.id);
                      setIsEditing(false);
                      // Close mobile drawer
                      if (window.innerWidth < 768) setIsSidebarOpen(false);
                    }}
                    className={`group flex items-center justify-between rounded-lg p-2.5 transition-all duration-150 cursor-pointer ${isActive ? 'bg-indigo-500/10 border border-indigo-500/30 shadow-inner' : 'hover:bg-slate-800/50 border border-transparent'}`}
                  >
                    <div className="flex items-center gap-2.5 overflow-hidden">
                      {/* Avatar Icon / Initials */}
                      <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${agent.avatarColor} text-xs font-semibold text-white shadow-md`}>
                        {agent.name.charAt(0)}
                      </div>
                      <div className="text-left overflow-hidden">
                        <div className="truncate text-sm font-medium text-slate-200">{agent.name}</div>
                        <div className="truncate text-[11px] text-slate-400">{agent.role}</div>
                      </div>
                    </div>
                    {/* Action buttons on hover */}
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={(e) => { e.stopPropagation(); handleEditAgentClick(agent); }}
                        className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
                        title="Configure Agent"
                      >
                        <Settings size={13} />
                      </button>
                      <button 
                        onClick={(e) => handleDeleteAgent(agent.id, e)}
                        className="rounded p-1 text-slate-400 hover:bg-rose-950 hover:text-rose-400"
                        title="Delete Agent"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Preset templates selector */}
          <div>
            <div className="px-2 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Environment Specs</span>
            </div>
            <div className="rounded-lg bg-slate-950 p-3 text-xs text-slate-400 border border-slate-800/50 space-y-2">
              <div className="flex items-center justify-between">
                <span>Base Model:</span>
                <span className="text-indigo-400 font-mono">gemini-2.5-flash</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Search API:</span>
                <span className="text-emerald-400 font-semibold">Enabled</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Voice Audio:</span>
                <span className="text-emerald-400 font-semibold">Enabled</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Image Engine:</span>
                <span className="text-emerald-400 font-semibold">Imagen 4</span>
              </div>
            </div>
          </div>

        </div>

        {/* Sidebar Footer Info */}
        <div className="p-4 border-t border-slate-800/80 bg-slate-950/50 text-xs text-slate-400 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span>Cloud Connected</span>
          </div>
          <span className="font-mono text-[10px]">v1.45</span>
        </div>
      </div>

      {/* MOBILE SIDEBAR BACKGROUND SHADOW */}
      {isSidebarOpen && (
        <div 
          onClick={() => setIsSidebarOpen(false)} 
          className="fixed inset-0 z-30 bg-black/60 md:hidden"
        />
      )}

      {/* 2. MAIN APP CANVAS */}
      <div className="flex flex-1 flex-col overflow-hidden bg-slate-950">
        
        {/* Main Header / Top bar */}
        <div className="flex h-16 items-center justify-between px-4 border-b border-slate-800/80 bg-slate-900/30 backdrop-blur">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <Menu size={20} />
            </button>
            <div className="flex items-center gap-2">
              <div className={`h-3 w-3 rounded-full bg-gradient-to-r ${activeAgent.avatarColor} ring-2 ring-indigo-500/20`} />
              <div>
                <h1 className="text-sm font-semibold text-slate-100">{activeAgent.name}</h1>
                <p className="text-[11px] text-slate-400 hidden sm:block">{activeAgent.role}</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button 
              onClick={() => handleEditAgentClick(activeAgent)}
              className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/50 hover:bg-slate-800 hover:text-white px-3 py-1.5 text-xs text-slate-300 transition-all"
            >
              <Settings size={14} />
              <span className="hidden sm:inline">Configure Personality</span>
            </button>
            <button 
              onClick={handleClearHistory}
              className="flex items-center gap-1.5 rounded-lg border border-rose-950/30 bg-rose-950/10 hover:bg-rose-900/20 px-3 py-1.5 text-xs text-rose-300 transition-all"
              title="Clear Active Chat"
            >
              <Trash2 size={14} />
              <span className="hidden sm:inline">Clear Chat</span>
            </button>
          </div>
        </div>

        {/* 3. WORKING AREA: SPLIT BETWEEN CHAT PLAYGROUND OR AGENT CONFIGURATION */}
        <div className="flex flex-1 overflow-hidden relative">
          
          {/* A. AGENT EDITOR / CONFIGURATION MODAL OVERLAY */}
          {isEditing && (
            <div className="absolute inset-0 z-20 flex flex-col bg-slate-950/95 backdrop-blur-md p-6 overflow-y-auto scrollbar-thin">
              <div className="max-w-3xl mx-auto w-full bg-slate-900/80 rounded-2xl border border-slate-800 p-6 md:p-8 space-y-6 my-auto shadow-2xl">
                
                <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <div className="rounded-lg bg-indigo-600/20 p-2 text-indigo-400">
                      <Sliders size={20} />
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-slate-100">Configure Agent DNA</h2>
                      <p className="text-xs text-slate-400">Customize response limits, tool access, and systemic instructions.</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => setIsEditing(false)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                  >
                    <X size={20} />
                  </button>
                </div>

                <form onSubmit={handleSaveAgent} className="space-y-6">
                  {/* Grid fields */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">Agent Identifier / Name</label>
                      <input 
                        type="text" 
                        required
                        value={editForm.name}
                        onChange={(e) => setEditForm({...editForm, name: e.target.value})}
                        className="w-full rounded-lg border border-slate-800 bg-slate-950 p-2.5 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
                        placeholder="e.g. Athena Investigator"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">Subtitle / Role Description</label>
                      <input 
                        type="text" 
                        required
                        value={editForm.role}
                        onChange={(e) => setEditForm({...editForm, role: e.target.value})}
                        className="w-full rounded-lg border border-slate-800 bg-slate-950 p-2.5 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
                        placeholder="e.g. Technical SEO Architect"
                      />
                    </div>
                  </div>

                  {/* Avatar design selector */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">Visual Signature (Theme Gradient)</label>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                      {AVATAR_GRADIENTS.map((grad) => {
                        const isSel = editForm.avatarColor === grad.value;
                        return (
                          <button
                            type="button"
                            key={grad.value}
                            onClick={() => setEditForm({...editForm, avatarColor: grad.value})}
                            className={`flex flex-col items-center gap-1 p-2 rounded-lg border text-[10px] ${isSel ? 'border-indigo-500 bg-indigo-500/10' : 'border-slate-800 bg-slate-950 hover:bg-slate-850'}`}
                          >
                            <div className={`h-6 w-full rounded-md bg-gradient-to-r ${grad.value}`} />
                            <span className="truncate w-full text-center text-slate-400">{grad.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Master System Prompt Instructions */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider flex items-center justify-between">
                      <span>Core Instruction (System Prompt)</span>
                      <span className="text-[10px] text-indigo-400 lowercase font-normal">Defines personality rules & context</span>
                    </label>
                    <textarea 
                      required
                      rows={4}
                      value={editForm.systemPrompt}
                      onChange={(e) => setEditForm({...editForm, systemPrompt: e.target.value})}
                      className="w-full rounded-lg border border-slate-800 bg-slate-950 p-2.5 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none font-mono"
                      placeholder="You are an AI system customized to assist with..."
                    />
                  </div>

                  {/* Temperature slider & Voice */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Response Creativity (Temperature)</label>
                        <span className="text-xs font-mono text-indigo-400">{editForm.temperature}</span>
                      </div>
                      <input 
                        type="range" 
                        min="0" 
                        max="1" 
                        step="0.1"
                        value={editForm.temperature}
                        onChange={(e) => setEditForm({...editForm, temperature: parseFloat(e.target.value)})}
                        className="w-full accent-indigo-500 bg-slate-800 rounded-lg appearance-none h-1.5"
                      />
                      <div className="flex justify-between text-[10px] text-slate-500 mt-1">
                        <span>Precise & Logical (0.0)</span>
                        <span>Balanced</span>
                        <span>Highly Creative (1.0)</span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">Voice Character (for Text-to-Speech)</label>
                      <select
                        value={editForm.voice}
                        onChange={(e) => setEditForm({...editForm, voice: e.target.value})}
                        className="w-full rounded-lg border border-slate-800 bg-slate-950 p-2.5 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
                      >
                        {PRESET_VOICES.map((v) => (
                          <option key={v.name} value={v.name}>{v.name} ({v.gender} - {v.vibe})</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Capabilities Tools */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-2 uppercase tracking-wider">Deployable Capabilities & Tools</label>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      
                      {/* Search Tool Toggle */}
                      <div 
                        onClick={() => setEditForm({...editForm, tools: { ...editForm.tools, search: !editForm.tools.search }})}
                        className={`flex gap-3 items-start p-3 rounded-xl border cursor-pointer transition-all ${editForm.tools.search ? 'border-sky-500/40 bg-sky-500/5' : 'border-slate-850 bg-slate-950 hover:bg-slate-900'}`}
                      >
                        <div className={`rounded-lg p-2 ${editForm.tools.search ? 'bg-sky-500/20 text-sky-400' : 'bg-slate-800 text-slate-400'}`}>
                          <Search size={18} />
                        </div>
                        <div>
                          <div className="text-sm font-medium text-slate-200">Google Search</div>
                          <p className="text-[10px] text-slate-400 mt-0.5">Augment with live web results and grounding sources.</p>
                        </div>
                      </div>

                      {/* Image Synthesis Tool Toggle */}
                      <div 
                        onClick={() => setEditForm({...editForm, tools: { ...editForm.tools, imageGen: !editForm.tools.imageGen }})}
                        className={`flex gap-3 items-start p-3 rounded-xl border cursor-pointer transition-all ${editForm.tools.imageGen ? 'border-pink-500/40 bg-pink-500/5' : 'border-slate-850 bg-slate-950 hover:bg-slate-900'}`}
                      >
                        <div className={`rounded-lg p-2 ${editForm.tools.imageGen ? 'bg-pink-500/20 text-pink-400' : 'bg-slate-800 text-slate-400'}`}>
                          <ImageIcon size={18} />
                        </div>
                        <div>
                          <div className="text-sm font-medium text-slate-200">Image Generation</div>
                          <p className="text-[10px] text-slate-400 mt-0.5">Allow agent to generate images using Imagen 4.</p>
                        </div>
                      </div>

                      {/* Text-to-speech Speech Toggle */}
                      <div 
                        onClick={() => setEditForm({...editForm, tools: { ...editForm.tools, speech: !editForm.tools.speech }})}
                        className={`flex gap-3 items-start p-3 rounded-xl border cursor-pointer transition-all ${editForm.tools.speech ? 'border-emerald-500/40 bg-emerald-500/5' : 'border-slate-850 bg-slate-950 hover:bg-slate-900'}`}
                      >
                        <div className={`rounded-lg p-2 ${editForm.tools.speech ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-400'}`}>
                          <Volume2 size={18} />
                        </div>
                        <div>
                          <div className="text-sm font-medium text-slate-200">Vocal Synthesizer</div>
                          <p className="text-[10px] text-slate-400 mt-0.5">Generates realistic speech audio with custom voices.</p>
                        </div>
                      </div>

                    </div>
                  </div>

                  {/* Submission buttons */}
                  <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800/80">
                    <button
                      type="button"
                      onClick={() => setIsEditing(false)}
                      className="rounded-lg border border-slate-800 bg-slate-950 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-900 hover:text-white"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 shadow-md"
                    >
                      <Check size={14} /> Save Configuration
                    </button>
                  </div>
                </form>

              </div>
            </div>
          )}

          {/* B. MAIN INTERACTIVE CHAT WORKSPACE */}
          <div className="flex flex-1 flex-col h-full bg-gradient-to-b from-slate-900/10 to-slate-950">
            
            {/* Active System Directive Header Widget */}
            <div className="mx-4 mt-3 bg-slate-900/60 border border-slate-800/80 rounded-xl p-3 flex items-start gap-2.5 text-xs text-slate-400 max-h-24 overflow-y-auto">
              <Bot size={16} className="text-indigo-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-slate-200 uppercase tracking-wider text-[10px] block mb-0.5">Active Agent Directives & Persona</span>
                <p className="line-clamp-2 italic">"{activeAgent.systemPrompt}"</p>
              </div>
            </div>

            {/* Chats scrolling list */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin">
              {(!chatHistories[activeAgentId] || chatHistories[activeAgentId].length === 0) ? (
                <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto p-4 space-y-4">
                  <div className={`h-16 w-16 rounded-2xl bg-gradient-to-r ${activeAgent.avatarColor} flex items-center justify-center text-white shadow-xl animate-bounce`}>
                    <Sparkles size={32} />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-100">Your Agent is Ready</h3>
                    <p className="text-xs text-slate-400 mt-1">
                      Start asking questions. Your customization limits, models, and capabilities are deployed automatically. Try testing enabled tools!
                    </p>
                  </div>
                  
                  {/* Tool Capabilities Indicators */}
                  <div className="flex flex-wrap gap-2 justify-center pt-2">
                    {activeAgent.tools.search && (
                      <span className="flex items-center gap-1 rounded-full bg-sky-500/10 border border-sky-500/25 px-2.5 py-1 text-[11px] text-sky-400 font-medium">
                        <Search size={12} /> Google Search
                      </span>
                    )}
                    {activeAgent.tools.imageGen && (
                      <span className="flex items-center gap-1 rounded-full bg-pink-500/10 border border-pink-500/25 px-2.5 py-1 text-[11px] text-pink-400 font-medium">
                        <ImageIcon size={12} /> Imagen 4
                      </span>
                    )}
                    {activeAgent.tools.speech && (
                      <span className="flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-1 text-[11px] text-emerald-400 font-medium">
                        <Volume2 size={12} /> TTS Voice ({activeAgent.voice})
                      </span>
                    )}
                  </div>
                </div>
              ) : (
                chatHistories[activeAgentId].map((msg) => {
                  const isUser = msg.sender === 'user';
                  const isSystemErr = msg.sender === 'system-error';

                  if (isSystemErr) {
                    return (
                      <div key={msg.id} className="max-w-xl mx-auto rounded-xl border border-rose-950 bg-rose-950/15 p-3.5 text-xs text-rose-300 flex items-start gap-2">
                        <Info size={16} className="shrink-0 mt-0.5" />
                        <div>
                          <p className="font-semibold">System Diagnostic Notice</p>
                          <p className="mt-0.5">{msg.text}</p>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div key={msg.id} className={`flex gap-3 max-w-4xl ${isUser ? 'justify-end ml-12' : 'mr-12'}`}>
                      {/* Avatar for non-users */}
                      {!isUser && (
                        <div className={`h-8 w-8 shrink-0 rounded-lg bg-gradient-to-r ${activeAgent.avatarColor} flex items-center justify-center text-xs font-bold text-white shadow`}>
                          {activeAgent.name.charAt(0)}
                        </div>
                      )}

                      {/* Chat message bubbles */}
                      <div className="flex flex-col space-y-1.5 max-w-full">
                        <div className={`rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${isUser ? 'bg-indigo-600 text-white rounded-tr-none' : 'bg-slate-900 border border-slate-800 text-slate-100 rounded-tl-none'}`}>
                          
                          {/* Main Text Markdown styling simulator */}
                          <div className="whitespace-pre-wrap select-text selection:bg-indigo-500">
                            {msg.text}
                          </div>

                          {/* Collapsible / Dynamic Tool rendering inline */}
                          {/* Case A: Custom generated images from agent */}
                          {msg.imageUrl && (
                            <div className="mt-3.5 rounded-xl border border-slate-800 bg-slate-950/80 p-2 overflow-hidden shadow-inner max-w-md">
                              <img 
                                src={msg.imageUrl} 
                                alt="Agent Art Output" 
                                className="w-full h-auto rounded-lg object-cover hover:scale-[1.01] transition-transform duration-200"
                                loading="lazy"
                              />
                              <div className="flex items-center justify-between text-[10px] text-slate-400 mt-2 px-1">
                                <span className="flex items-center gap-1 text-pink-400"><Sparkles size={11} /> Synthesized by Imagen 4</span>
                                <a 
                                  href={msg.imageUrl} 
                                  download={`imagen-${msg.id}.png`}
                                  className="hover:text-white underline"
                                >
                                  Download High-Res
                                </a>
                              </div>
                            </div>
                          )}

                          {/* Case B: Custom voice playback */}
                          {msg.audioUrl && (
                            <div className="mt-3.5 rounded-xl border border-slate-800 bg-slate-950/50 p-2 max-w-xs flex items-center gap-3">
                              <button 
                                onClick={() => {
                                  const audio = new Audio(msg.audioUrl);
                                  audio.play();
                                }}
                                className="h-8 w-8 rounded-full bg-emerald-600 hover:bg-emerald-500 flex items-center justify-center text-white shrink-0 shadow"
                              >
                                <Play size={14} className="ml-0.5" />
                              </button>
                              <div className="min-w-0">
                                <div className="text-[11px] font-medium text-slate-300">Vocal Playback</div>
                                <div className="text-[9px] text-slate-500 font-mono truncate">Voice: {activeAgent.voice}</div>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Collapsible Google Search Grounding sources widget */}
                        {msg.sources && msg.sources.length > 0 && (
                          <div className="rounded-lg bg-slate-950 border border-slate-900 p-2.5 space-y-1.5 max-w-md">
                            <span className="flex items-center gap-1 text-[10px] font-semibold text-sky-400 uppercase tracking-wider">
                              <Search size={11} /> Verification & Grounding Sources
                            </span>
                            <div className="grid grid-cols-1 gap-1 max-h-24 overflow-y-auto scrollbar-thin">
                              {msg.sources.map((src, index) => (
                                <a
                                  key={index}
                                  href={src.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex items-center justify-between rounded bg-slate-900 hover:bg-slate-850 px-2 py-1 text-[11px] text-slate-300 hover:text-white border border-slate-850/85 transition-colors"
                                >
                                  <span className="truncate pr-4">{src.title}</span>
                                  <ExternalLink size={10} className="shrink-0 text-slate-500" />
                                </a>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Message timestamp and tags */}
                        <div className={`flex items-center gap-1.5 text-[10px] text-slate-500 px-1 ${isUser ? 'justify-end' : 'justify-start'}`}>
                          <span>{msg.timestamp}</span>
                          {!isUser && (
                            <>
                              <span>•</span>
                              <span className="font-semibold text-indigo-400">Agentic Signature</span>
                            </>
                          )}
                        </div>

                      </div>

                      {/* Avatar for users */}
                      {isUser && (
                        <div className="h-8 w-8 shrink-0 rounded-lg bg-slate-800 flex items-center justify-center text-slate-300 text-xs shadow border border-slate-700">
                          <User size={14} />
                        </div>
                      )}
                    </div>
                  );
                })
              )}

              {/* Loader with state status tracking */}
              {isLoading && (
                <div className="flex gap-3 max-w-xl mr-12">
                  <div className={`h-8 w-8 shrink-0 rounded-lg bg-gradient-to-r ${activeAgent.avatarColor} flex items-center justify-center text-xs font-bold text-white shadow animate-spin`}>
                    <RefreshCw size={14} />
                  </div>
                  <div className="space-y-2">
                    <div className="rounded-2xl px-4 py-3 bg-slate-900 border border-slate-800 text-xs text-slate-300 flex items-center gap-2">
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
                      </span>
                      <span className="animate-pulse">{currentStatus || "Agent analyzing schema..."}</span>
                    </div>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Input form & interactive shortcuts */}
            <div className="p-4 border-t border-slate-800/80 bg-slate-900/40 backdrop-blur-sm">
              <form onSubmit={handleSendMessage} className="max-w-4xl mx-auto space-y-3">
                
                {/* Visual Active Tool Quick Status Pills */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">Loaded Hardware:</span>
                    <div className="flex gap-1.5">
                      {activeAgent.tools.search && (
                        <span className="inline-flex items-center gap-1 rounded bg-sky-500/10 px-1.5 py-0.5 text-[10px] text-sky-400 font-medium border border-sky-500/20" title="Google Search Grounding Connected">
                          <Search size={10} /> Web
                        </span>
                      )}
                      {activeAgent.tools.imageGen && (
                        <span className="inline-flex items-center gap-1 rounded bg-pink-500/10 px-1.5 py-0.5 text-[10px] text-pink-400 font-medium border border-pink-500/20" title="Imagen Image Engine Loaded">
                          <ImageIcon size={10} /> Image-Gen
                        </span>
                      )}
                      {activeAgent.tools.speech && (
                        <span className="inline-flex items-center gap-1 rounded bg-emerald-500/10 px-1.5 py-0.5 text-[10px] text-emerald-400 font-medium border border-emerald-500/20" title="TTS Vocoder synthesizer Ready">
                          <Volume2 size={10} /> Voice ({activeAgent.voice})
                        </span>
                      )}
                    </div>
                  </div>

                  {activeAgent.tools.imageGen && (
                    <span className="text-[10px] text-slate-500 hidden sm:inline-block">
                      Tip: Type <code className="bg-slate-950 px-1 py-0.5 rounded text-pink-400 border border-slate-800">"draw..."</code> to trigger Imagen rendering.
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    placeholder={`Instruct ${activeAgent.name}...`}
                    disabled={isLoading}
                    className="flex-1 rounded-xl border border-slate-850 bg-slate-950 p-3 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500/30 disabled:opacity-50"
                  />
                  <button
                    type="submit"
                    disabled={!inputMessage.trim() || isLoading}
                    className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-white hover:bg-indigo-500 transition-colors shadow-lg shadow-indigo-600/20 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <Send size={18} />
                  </button>
                </div>
              </form>
            </div>

          </div>

        </div>

      </div>

    </div>
  );
}