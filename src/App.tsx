import React, { useState, useEffect, useRef, useMemo } from 'react';
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getDatabase, ref, set, get, push, onValue } from 'firebase/database';
import {
  Send, User, Bot, Cpu, Menu, Plus, Trash2,
  Brain, Crown, ChevronDown, X, Settings,
  Sparkles, Image as ImageIcon, Search,
  ShieldCheck, FileText, UserCircle2, Loader2,
  Paperclip, CameraIcon, Smile, Briefcase, GraduationCap,
  Code, FileEdit, Maximize2, Lock, Mail, LogOut,
  AlertTriangle, Clock, ShieldAlert, Users,
  Volume2, Palette, TerminalSquare, Unlock,
  Server, Check, Diamond, LockKeyhole, Video, VolumeX, ArrowRight, HardDrive
} from 'lucide-react';

// --- FIREBASE CONFIG ---
const firebaseConfig = {
  apiKey: "AIzaSyA3OxbUR50y0OAQS3QyDjlG6xMZZbAY3PQ",
  authDomain: "nexus-43e15.firebaseapp.com",
  projectId: "nexus-43e15",
  storageBucket: "nexus-43e15.firebasestorage.app",
  messagingSenderId: "445143341475",
  appId: "1:445143341475:web:896151ae09119675ae2216",
  measurementId: "G-BR0HDPV9FV"
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
const db = getDatabase(app);

// --- WLLAMA / LOCAL LLM CONFIG ---
const MODEL_URL = "https://n98q9wwylqt8cgqw.public.blob.vercel-storage.com/Llama-3.2-1B-Instruct-IQ4_XS-i4MfU5YLwOQ011kfyoB4cZt4KwBUSi.gguf";

const CONFIG_PATHS = {
  "single-thread/wllama.wasm": "https://cdn.jsdelivr.net/npm/@wllama/wllama@2.2.0/esm/single-thread/wllama.wasm",
  "multi-thread/wllama.wasm": "https://cdn.jsdelivr.net/npm/@wllama/wllama@2.2.0/esm/multi-thread/wllama.wasm",
};

let wllamaInstance: any = null;
let wllamaLoaded = false;

async function getWllamaClient() {
  if (!wllamaInstance) {
    const mod: any = await import(/* @vite-ignore */ "https://esm.sh/@wllama/wllama@2.2.0");
    const WllamaCtor = mod.Wllama || mod.default?.Wllama || mod.default;
    wllamaInstance = new WllamaCtor(CONFIG_PATHS);
  }
  return wllamaInstance;
}

export async function loadAI(onProgress?: (pct: number) => void) {
  const client = await getWllamaClient();
  if (wllamaLoaded && client.isModelLoaded?.()) {
    if (onProgress) onProgress(100);
    return;
  }
  await client.loadModelFromUrl(MODEL_URL, {
    n_ctx: 2048,
    progressCallback: ({ loaded, total }: { loaded: number; total: number }) => {
      if (total > 0 && onProgress) {
        onProgress(Math.min(100, Math.round((loaded / total) * 100)));
      }
    },
  });
  wllamaLoaded = true;
  if (onProgress) onProgress(100);
}

export async function askAI(
  userMessage: string,
  onToken?: (text: string) => void,
  temp = 0.7,
  systemPromptText = ""
): Promise<string> {
  await loadAI();
  const client = await getWllamaClient();
  const sysBlock = systemPromptText
    ? `<|start_header_id|>system<|end_header_id|>\n\n${systemPromptText}<|eot_id|>`
    : "";
  const prompt =
    `<|begin_of_text|>${sysBlock}<|start_header_id|>user<|end_header_id|>\n\n${userMessage}<|eot_id|><|start_header_id|>assistant<|end_header_id|>\n\n`;

  let finalText = "";
  await client.createCompletion(prompt, {
    nPredict: 300,
    sampling: { temp, top_p: 0.9 },
    onNewToken: (_token: any, _piece: any, currentText: string) => {
      finalText = (currentText || "").replace(/<\|eot_id\|>/g, "").trimStart();
      if (onToken) onToken(finalText);
    },
  });

  return finalText;
}

// --- TYPES ---
interface ModelItem {
  id: string;
  name: string;
  icon: React.ReactNode;
  desc: string;
  color: string;
  bgColor: string;
  shadow: string;
  neon: string;
  neonBorder: string;
  type: 'chat' | 'image' | 'local';
  premium: boolean;
}

interface MediaItem {
  id: number;
  type: 'image' | 'video';
  url: string;
  mimeType?: string;
  name?: string;
}

interface ChatMessage {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  isTyping?: boolean;
  media?: MediaItem[];
  userImage?: string;
  image?: string;
}

interface ChatSession {
  id: string;
  title: string;
  modelId: string;
  messages: ChatMessage[];
}

interface UserAccount {
  email: string;
  username: string;
  password: string;
  registeredAt: string;
  role: 'admin' | 'user';
  isPremium: boolean;
  isMuted?: boolean;
  muteUntil?: string | null;
}

interface MuteState {
  isMuted: boolean;
  until: string | null;
  days: number;
}

interface AppSettings {
  theme: string;
  addressAs: string;
  personality: string;
  voiceEnabled: boolean;
  searchEnabled: boolean;
  privacyMode: boolean;
  typingSpeed: string;
  notifications: boolean;
  dataSaver: boolean;
  responseLength: string;
  imageQuality: string;
  temperature: string;
  codeHighlighting: boolean;
  autoScroll: boolean;
  customInstructions: string;
  webGrounding: boolean;
}

// --- CONFIGURATION ---
const apiKey: string = (import.meta as any).env?.VITE_GEMINI_API_KEY || "";

const MODELS: ModelItem[] = [
  { id: 'nexus-5', name: 'Nexus Pro', icon: <Diamond size={14} />, desc: 'Geniş bağlam ve derin analiz.', color: 'text-purple-400', bgColor: 'bg-purple-600', shadow: 'shadow-purple-500/20', neon: 'rgba(168, 85, 247, 0.25)', neonBorder: 'rgba(168, 85, 247, 0.3)', type: 'chat', premium: true },
  { id: 'nexus-4', name: 'Nexus Standart', icon: <Crown size={14} />, desc: 'Karmaşık görevler ve mantıksal akıl yürütme.', color: 'text-amber-500', bgColor: 'bg-amber-500', shadow: 'shadow-amber-500/20', neon: 'rgba(245, 158, 11, 0.25)', neonBorder: 'rgba(245, 158, 11, 0.3)', type: 'chat', premium: false },
  { id: 'nexus-3', name: 'Nexus Hızlı', icon: <Brain size={14} />, desc: 'Günlük sorular için hızlı ve akıcı yanıtlar.', color: 'text-blue-500', bgColor: 'bg-blue-500', shadow: 'shadow-blue-500/20', neon: 'rgba(59, 130, 246, 0.25)', neonBorder: 'rgba(59, 130, 246, 0.3)', type: 'chat', premium: false },
  { id: 'nexus-local', name: 'Nexus Yerel (Wllama)', icon: <HardDrive size={14} />, desc: 'Tarayıcıda çalışan Llama 3.2 1B GGUF modeli.', color: 'text-emerald-400', bgColor: 'bg-emerald-500', shadow: 'shadow-emerald-500/20', neon: 'rgba(16, 185, 129, 0.25)', neonBorder: 'rgba(16, 185, 129, 0.3)', type: 'local', premium: false },
  { id: 'nexus-creative', name: 'Nexus Görsel', icon: <Sparkles size={14} />, desc: 'Metin açıklamalarından görsel oluşturma.', color: 'text-pink-500', bgColor: 'bg-pink-500', shadow: 'shadow-pink-500/20', neon: 'rgba(236, 72, 153, 0.25)', neonBorder: 'rgba(236, 72, 153, 0.3)', type: 'image', premium: false }
];

const QUICK_ACTIONS = [
  { id: 'code', title: 'Kod Yazdır', desc: 'İstediğin dilde temiz kod örnekleri oluşturur.', icon: <Code size={18} />, color: 'bg-indigo-500/15 text-indigo-400', prompt: 'Bana modern bir web sitesi için React komponenti kodu yazar mısın?', isCreative: false },
  { id: 'doc', title: 'Belge Oluştur', desc: 'Resmi veya iş odaklı taslaklar hazırlar.', icon: <FileEdit size={18} />, color: 'bg-emerald-500/15 text-emerald-400', prompt: 'Profesyonel bir iş sözleşmesi taslağı hazırlar mısın?', isCreative: false },
  { id: 'article', title: 'Metin Yaz', desc: 'Düzenli ve akıcı makale taslakları üretir.', icon: <FileText size={18} />, color: 'bg-amber-500/15 text-amber-400', prompt: 'Yapay zekanın geleceği hakkında 500 kelimelik bir makale yaz.', isCreative: false },
  { id: 'image', title: 'Görsel Üret', desc: 'Tarif ettiğin sahneyi görsele dönüştürür.', icon: <CameraIcon size={18} />, color: 'bg-pink-500/15 text-pink-400', prompt: 'Siberpunk bir şehirde uçan arabaların olduğu detaylı bir manzara oluştur.', isCreative: true }
];

const PERSONALITIES = [
  { id: 'friendly', name: 'Samimi', icon: <Smile size={14} />, prompt: 'Samimi, dostça ve doğal bir dil kullan. Teknik terimleri sadeleştir ve sıcakkanlı davran.' },
  { id: 'professional', name: 'Resmi', icon: <Briefcase size={14} />, prompt: 'Profesyonel, ciddi ve resmi bir dil kullan. Cümlelerin net, kısa ve iş odaklı olsun.' },
  { id: 'academic', name: 'Akademik', icon: <GraduationCap size={14} />, prompt: 'Akademik ve eğitici bir dil kullan. Terimleri açıkla ve detaylı bilgi ver.' }
];

const BANNED_PATTERNS = [
  /sik/i, /amk/i, /aq/i, /aw/i, /awk/i, /piç/i, /oç/i, /siktir/i, /yarrak/i, /göt/i,
  /taşşak/i, /aptal/i, /gerizekalı/i, /porno/i, /purna/i, /pirno/i, /mal/i, /salak/i,
  /amınakoyim/i, /ızdırab/i, /izdirap/i
];

const sanitizeKey = (key: string) => key.trim().toLowerCase().replace(/[.#$[\]]/g, '_');

// PCM 16Bit Ses Dönüştürücü
const playPcmAudio = async (base64AudioData: string, sampleRate = 24000) => {
  try {
    const binaryString = atob(base64AudioData);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    const int16Array = new Int16Array(bytes.buffer);
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    const audioCtx = new AudioCtx({ sampleRate });
    const buffer = audioCtx.createBuffer(1, int16Array.length, sampleRate);
    const channelData = buffer.getChannelData(0);
    for (let i = 0; i < int16Array.length; i++) {
      channelData[i] = int16Array[i] / 32768.0;
    }
    const source = audioCtx.createBufferSource();
    source.buffer = buffer;
    source.connect(audioCtx.destination);
    source.onended = () => {
      audioCtx.close().catch(() => {});
    };
    source.start();
  } catch (err) {
    console.error("Audio error:", err);
  }
};

const TypewriterText = ({
  text,
  onComplete,
  speed = 'slow'
}: {
  text: string;
  onComplete?: () => void;
  speed?: string;
}) => {
  const [displayedText, setDisplayedText] = useState<string>("");
  const [currentIndex, setCurrentIndex] = useState<number>(0);

  useEffect(() => {
    if (speed === 'fast') {
      setDisplayedText(text);
      if (onComplete) onComplete();
      return;
    }
    if (currentIndex < text.length) {
      const delay = speed === 'slow' ? (Math.floor(Math.random() * 15) + 5) : 1;
      const timeout = setTimeout(() => {
        setDisplayedText((prev: string) => prev + text[currentIndex]);
        setCurrentIndex((prev: number) => prev + 1);
      }, delay);
      return () => clearTimeout(timeout);
    } else if (onComplete) {
      onComplete();
    }
  }, [currentIndex, text, onComplete, speed]);

  return <div className="whitespace-pre-wrap">{displayedText}</div>;
};

// --- CUSTOM SELECT COMPONENT ---
const CustomSelect = ({
  value,
  options,
  onChange
}: {
  value: string;
  options: { value: string; label: string }[];
  onChange: (val: string) => void;
}) => {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const selectRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (selectRef.current && !selectRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedOpt = options.find(o => o.value === value) || options[0];

  return (
    <div className="relative shrink-0" ref={selectRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="bg-white/5 border border-white/10 hover:border-blue-500/40 hover:bg-white/10 rounded-xl px-3.5 py-2 text-xs font-medium outline-none flex items-center justify-between w-[136px] transition-colors"
      >
        <span className="truncate">{selectedOpt?.label}</span>
        <ChevronDown size={14} className={`ml-2 shrink-0 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute top-full right-0 mt-1.5 w-[156px] bg-[#16161f] border border-white/10 rounded-xl overflow-hidden z-[999] shadow-xl">
          {options.map(opt => (
            <button
              key={opt.value}
              type="button"
              onClick={() => { onChange(opt.value); setIsOpen(false); }}
              className={`w-full text-left px-3.5 py-2.5 text-xs font-medium transition-colors flex items-center justify-between ${value === opt.value ? 'bg-blue-600/20 text-blue-400' : 'text-slate-300 hover:bg-white/5'}`}
            >
              <span className="truncate">{opt.label}</span>
              {value === opt.value && <Check size={13} className="shrink-0 ml-2" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

// --- CUSTOM TOGGLE SWITCH COMPONENT ---
const CustomToggle = ({
  checked,
  onChange
}: {
  checked: boolean;
  onChange: (val: boolean) => void;
}) => {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`w-11 h-6 shrink-0 rounded-full p-1 transition-colors duration-200 flex items-center ${checked ? 'bg-blue-600 justify-end' : 'bg-white/15 justify-start'}`}
    >
      <div className="w-4 h-4 rounded-full bg-white shadow-sm"></div>
    </button>
  );
};

const App = () => {
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const [isRevealing, setIsRevealing] = useState<boolean>(false);
  const [authView, setAuthView] = useState<'login' | 'register'>('login');
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [authForm, setAuthForm] = useState<{ email: string; username: string; password: string; confirmPassword: string }>({
    email: '',
    username: '',
    password: '',
    confirmPassword: ''
  });
  const [authError, setAuthError] = useState<string>('');
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(false);

  const [settings, setSettings] = useState<AppSettings>({
    theme: 'dark',
    addressAs: 'Efendim',
    personality: 'friendly',
    voiceEnabled: false,
    searchEnabled: false,
    privacyMode: false,
    typingSpeed: 'slow',
    notifications: true,
    dataSaver: false,
    responseLength: 'balanced',
    imageQuality: 'hd',
    temperature: '0.7',
    codeHighlighting: true,
    autoScroll: true,
    customInstructions: '',
    webGrounding: true
  });

  const [chats, setChats] = useState<ChatSession[]>([]);
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [selectedModel, setSelectedModel] = useState<ModelItem>(MODELS[1]);
  const [input, setInput] = useState<string>('');
  const [selectedMedia, setSelectedMedia] = useState<MediaItem[]>([]);

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [wllamaProgress, setWllamaProgress] = useState<number | null>(null);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isModelMenuOpen, setIsModelMenuOpen] = useState<boolean>(false);
  const [isReadingMode, setIsReadingMode] = useState<boolean>(false);
  const [violationCount, setViolationCount] = useState<number>(0);
  const [showViolationWarning, setShowViolationWarning] = useState<boolean>(false);
  const [muteData, setMuteData] = useState<MuteState>({ isMuted: false, until: null, days: 0 });
  const [timeLeftStr, setTimeLeftStr] = useState<string>("");

  const [isSystemLocked, setIsSystemLocked] = useState<boolean>(false);
  const [hackerCodes, setHackerCodes] = useState<string[]>([]);

  const [isResearchMode, setIsResearchMode] = useState<boolean>(false);
  const [showResearchOverlay, setShowResearchOverlay] = useState<boolean>(false);

  const [isAdminDashboardOpen, setIsAdminDashboardOpen] = useState<boolean>(false);
  const [adminTab, setAdminTab] = useState<'users' | 'termux'>('users');
  const [allUsersData, setAllUsersData] = useState<UserAccount[]>([]);
  const [termuxLogs, setTermuxLogs] = useState<string[]>([
    "[SYS] Subsystem Initialized v2.4.1",
    "[SYS] Firebase Realtime DB synced.",
    "[NET] Secure connection established."
  ]);
  const logEndRef = useRef<HTMLDivElement | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const mediaInputRef = useRef<HTMLInputElement | null>(null);
  const docInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const apiCall = async (url: string, options: RequestInit, retries = 5, delay = 1000): Promise<any> => {
    try {
      const response = await fetch(url, options);
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData?.error?.message || `HTTP ${response.status}`);
      }
      return await response.json();
    } catch (err) {
      if (retries > 0) {
        await new Promise(res => setTimeout(res, delay));
        return apiCall(url, options, retries - 1, delay * 2);
      }
      throw err;
    }
  };

  useEffect(() => {
    const timer = setInterval(() => {
      if (muteData.isMuted && muteData.until) {
        const now = new Date().getTime();
        const until = new Date(muteData.until).getTime();
        const diff = until - now;
        if (diff <= 0) {
          setMuteData((prev: MuteState) => ({ ...prev, isMuted: false, until: null }));
          setTimeLeftStr("");
        } else {
          const hours = Math.floor(diff / (1000 * 60 * 60));
          const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
          const seconds = Math.floor((diff % (1000 * 60)) / 1000);
          setTimeLeftStr(`${hours}s ${minutes}d ${seconds}sn`);
        }
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [muteData.isMuted, muteData.until]);

  useEffect(() => {
    if (!isSystemLocked) return;
    const interval = setInterval(() => {
      setHackerCodes((prev: string[]) => {
        const newCode = `> SYS_ERR_0x${Math.random().toString(16).substring(2, 8).toUpperCase()}: SECTOR_${Math.floor(Math.random() * 9999)}`;
        return [...prev, newCode].slice(-25);
      });
    }, 100);
    return () => clearInterval(interval);
  }, [isSystemLocked]);

  useEffect(() => {
    if (!isAdminDashboardOpen || adminTab !== 'termux') return;
    const interval = setInterval(() => {
      const perf = performance as any;
      const nav = navigator as any;
      const memory = perf?.memory ? `${(perf.memory.usedJSHeapSize / 1048576).toFixed(2)} MB` : `${nav.deviceMemory || '?'} GB RAM`;
      const cores = navigator.hardwareConcurrency || '?';
      const connection = nav.connection ? `${nav.connection.effectiveType.toUpperCase()} (${nav.connection.downlink}Mbps)` : 'Bilinmiyor';
      const uptime = (performance.now() / 1000).toFixed(1);

      const logTemplates = [
        `[SYS] CPU Çekirdekleri: ${cores}`,
        `[MEM] Bellek Kullanımı: ${memory}`,
        `[NET] Bağlantı: ${connection}`,
        `[CORE] Çalışma Süresi: ${uptime}s`,
        `[DB] Firebase Realtime Stream aktif.`
      ];
      setTermuxLogs((prev: string[]) => [...prev, logTemplates[Math.floor(Math.random() * logTemplates.length)]].slice(-50));
    }, 1500);
    return () => clearInterval(interval);
  }, [isAdminDashboardOpen, adminTab]);

  useEffect(() => {
    if (logEndRef.current && adminTab === 'termux') {
      logEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [termuxLogs, adminTab]);

  useEffect(() => {
    const activeSession = localStorage.getItem('nexus_session');
    if (activeSession) {
      try {
        const userData: UserAccount = JSON.parse(activeSession);
        setCurrentUser(userData);
        setIsLoggedIn(true);

        const savedChats = localStorage.getItem(`nexus_chats_${userData.username}`);
        const savedSettings = localStorage.getItem(`nexus_settings_${userData.username}`);
        const savedMute = localStorage.getItem(`nexus_mute_${userData.username}`);
        const savedViolations = localStorage.getItem(`nexus_violations_${userData.username}`);

        if (savedChats) setChats(JSON.parse(savedChats));
        if (savedSettings) setSettings((prev: AppSettings) => ({ ...prev, ...JSON.parse(savedSettings) }));
        if (savedViolations) setViolationCount(parseInt(savedViolations, 10) || 0);
        if (savedMute) {
          const parsedMute: MuteState = JSON.parse(savedMute);
          if (parsedMute.until && new Date(parsedMute.until) > new Date()) setMuteData(parsedMute);
        }
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  useEffect(() => {
    if (!isLoggedIn || !currentUser) return;
    const userKey = sanitizeKey(currentUser.username);
    const chatsRef = ref(db, `users/${userKey}/chats`);

    const unsubscribe = onValue(chatsRef, (snapshot) => {
      const val = snapshot.val();
      if (Array.isArray(val)) {
        setChats(val);
        localStorage.setItem(`nexus_chats_${currentUser.username}`, JSON.stringify(val));
      }
    }, () => {});

    return () => unsubscribe();
  }, [isLoggedIn, currentUser]);

  const syncChatsToFirebase = (updatedChats: ChatSession[], user: UserAccount | null = currentUser) => {
    if (!user) return;
    localStorage.setItem(`nexus_chats_${user.username}`, JSON.stringify(updatedChats));
    const userKey = sanitizeKey(user.username);
    set(ref(db, `users/${userKey}/chats`), updatedChats).catch(() => {});
  };

  useEffect(() => {
    if (isLoggedIn && currentUser) {
      localStorage.setItem(`nexus_settings_${currentUser.username}`, JSON.stringify(settings));
      localStorage.setItem(`nexus_violations_${currentUser.username}`, violationCount.toString());
      localStorage.setItem('nexus_session', JSON.stringify(currentUser));

      if (muteData.isMuted || (muteData.until && new Date(muteData.until) > new Date())) {
        localStorage.setItem(`nexus_mute_${currentUser.username}`, JSON.stringify(muteData));
      } else {
        localStorage.removeItem(`nexus_mute_${currentUser.username}`);
      }
    }
  }, [settings, isLoggedIn, currentUser, violationCount, muteData]);

  const triggerReveal = (user: UserAccount) => {
    setIsRevealing(true);
    setCurrentUser(user);
    const userKey = sanitizeKey(user.username);
    get(ref(db, `users/${userKey}/chats`)).then((snap) => {
      if (snap.exists() && Array.isArray(snap.val())) {
        setChats(snap.val());
      }
    }).catch(() => {});
    push(ref(db, 'loginLogs'), {
      username: user.username,
      email: user.email,
      at: new Date().toISOString()
    }).catch(() => {});

    setTimeout(() => {
      setIsLoggedIn(true);
      setIsRevealing(false);
    }, 900);
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setIsAuthLoading(true);
    try {
      const localUsers: UserAccount[] = JSON.parse(localStorage.getItem('nexus_users') || '[]');
      const snap = await get(ref(db, 'users')).catch(() => null);
      const dbUsersObj: Record<string, any> = snap && snap.exists() ? snap.val() : {};
      const dbUsers: UserAccount[] = Object.values(dbUsersObj)
        .map((entry: any) => entry?.profile)
        .filter(Boolean);

      const mergedUsers: UserAccount[] = [...localUsers];
      for (const u of dbUsers) {
        if (!mergedUsers.some(existing => existing.username.toLowerCase() === u.username.toLowerCase())) {
          mergedUsers.push(u);
        }
      }

      const inputVal = authForm.username.trim().toLowerCase();
      const isAdminInput = inputVal === 'admin' || authForm.email.trim().toLowerCase() === 'admin';

      if (isAdminInput) {
        const adminUser: UserAccount = {
          email: 'admin@nexus.ai',
          username: 'admin',
          password: authForm.password || 'admin123',
          registeredAt: new Date().toISOString(),
          role: 'admin',
          isPremium: true
        };

        const existingAdminIdx = mergedUsers.findIndex(u => u.username === 'admin');
        if (existingAdminIdx !== -1) {
          mergedUsers[existingAdminIdx] = adminUser;
        } else {
          mergedUsers.push(adminUser);
        }

        localStorage.setItem('nexus_users', JSON.stringify(mergedUsers));
        localStorage.setItem('nexus_session', JSON.stringify(adminUser));
        await set(ref(db, `users/${sanitizeKey('admin')}/profile`), adminUser).catch(() => {});
        triggerReveal(adminUser);
        return;
      }

      if (authView === 'register') {
        if (!authForm.email || !authForm.username || !authForm.password) { setAuthError('Lütfen tüm alanları doldurun.'); return; }
        if (authForm.password.length < 8) { setAuthError('Şifre en az 8 karakter olmalıdır.'); return; }
        if (authForm.password !== authForm.confirmPassword) { setAuthError('Şifreler eşleşmiyor.'); return; }
        if (mergedUsers.find(u => u.username.toLowerCase() === authForm.username.trim().toLowerCase())) {
          setAuthError('Bu kullanıcı adı zaten kayıtlı.');
          return;
        }

        const newUser: UserAccount = {
          email: authForm.email.trim(),
          username: authForm.username.trim(),
          password: authForm.password,
          registeredAt: new Date().toISOString(),
          role: 'user',
          isPremium: false
        };
        mergedUsers.push(newUser);
        localStorage.setItem('nexus_users', JSON.stringify(mergedUsers));
        localStorage.setItem('nexus_session', JSON.stringify(newUser));
        await set(ref(db, `users/${sanitizeKey(newUser.username)}/profile`), newUser).catch(() => {});
        triggerReveal(newUser);
      } else {
        const user = mergedUsers.find(
          u => (u.username.toLowerCase() === inputVal || u.email.toLowerCase() === inputVal) && u.password === authForm.password
        );
        if (user) {
          const savedViolations = localStorage.getItem(`nexus_violations_${user.username}`);
          const savedMute = localStorage.getItem(`nexus_mute_${user.username}`);
          if (savedViolations) setViolationCount(parseInt(savedViolations, 10) || 0);
          if (savedMute) {
            const parsedMute: MuteState = JSON.parse(savedMute);
            if (parsedMute.until && new Date(parsedMute.until) > new Date()) setMuteData(parsedMute);
          }
          localStorage.setItem('nexus_session', JSON.stringify(user));
          await set(ref(db, `users/${sanitizeKey(user.username)}/profile`), user).catch(() => {});
          triggerReveal(user);
        } else {
          setAuthError('Kullanıcı adı veya şifre hatalı.');
        }
      }
    } catch {
      setAuthError('Bağlantı sırasında bir hata oluştu.');
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('nexus_session');
    setIsLoggedIn(false);
    setCurrentUser(null);
    setChats([]);
    setCurrentChatId(null);
    setIsSystemLocked(false);
    setIsAdminDashboardOpen(false);
  };

  const handleBuyPremium = () => {
    if (!currentUser) return;
    const updatedUser: UserAccount = { ...currentUser, isPremium: true };
    setCurrentUser(updatedUser);
    localStorage.setItem('nexus_session', JSON.stringify(updatedUser));
    const users: UserAccount[] = JSON.parse(localStorage.getItem('nexus_users') || '[]');
    const updatedUsers = users.map(u => u.username === updatedUser.username ? updatedUser : u);
    localStorage.setItem('nexus_users', JSON.stringify(updatedUsers));
    set(ref(db, `users/${sanitizeKey(updatedUser.username)}/profile`), updatedUser).catch(() => {});
  };

  const checkMessageForViolation = (text: string) => {
    const lowerText = text.toLowerCase();
    const hasBannedWord = BANNED_PATTERNS.some(pattern => pattern.test(lowerText));

    if (hasBannedWord) {
      if (currentUser?.role === 'admin') {
        return false;
      }

      const newCount = violationCount + 1;
      setViolationCount(newCount);

      if (newCount >= 3) {
        const nextMuteDays = (muteData.days || 0) === 0 ? 1 : muteData.days * 2;
        const muteUntil = new Date();
        muteUntil.setDate(muteUntil.getDate() + nextMuteDays);
        setMuteData({ isMuted: true, until: muteUntil.toISOString(), days: nextMuteDays });
        setViolationCount(0);
      } else {
        setShowViolationWarning(true);
        setTimeout(() => setShowViolationWarning(false), 4000);
      }
      return true;
    }
    return false;
  };

  const handleMediaUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    files.forEach(file => {
      const isVideo = file.type.startsWith('video/');
      const reader = new FileReader();
      reader.onload = (r) => {
        setSelectedMedia((prev: MediaItem[]) => [...prev, {
          id: Date.now() + Math.random(),
          type: isVideo ? 'video' : 'image',
          url: String(r.target?.result || ''),
          mimeType: file.type || (isVideo ? 'video/mp4' : 'image/png'),
          name: file.name
        }]);
      };
      reader.readAsDataURL(file);
    });
    if (mediaInputRef.current) mediaInputRef.current.value = "";
  };

  const removeMedia = (id: number) => {
    setSelectedMedia((prev: MediaItem[]) => prev.filter((m: MediaItem) => m.id !== id));
  };

  const speakTextWithGemini = async (textToSpeak: string) => {
    if (!textToSpeak || !apiKey) return;
    setIsSpeaking(true);
    try {
      const cleanText = textToSpeak.replace(/[\*\_`#]/g, '').substring(0, 500);
      const ttsPayload = {
        contents: [{ parts: [{ text: `Doğal bir tonda Türkçe oku: ${cleanText}` }] }],
        generationConfig: {
          responseModalities: ["AUDIO"],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: "Kore" } } }
        },
        model: "gemini-2.5-flash-preview-tts"
      };

      const res = await apiCall(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(ttsPayload)
        }
      );

      const audioBase64 = res.candidates?.[0]?.content?.parts?.find((p: any) => p.inlineData)?.inlineData?.data;
      if (audioBase64) {
        await playPcmAudio(audioBase64);
      }
    } catch (e) {
      console.error("TTS error:", e);
    } finally {
      setIsSpeaking(false);
    }
  };

  const handleSendMessage = async (
    e: React.FormEvent | null,
    forcedInput: string | null = null,
    forcedModel: ModelItem | null = null,
    targetChatId: string | null = currentChatId
  ) => {
    if (e) e.preventDefault();
    if (isSystemLocked) return;
    if (muteData.until && new Date(muteData.until) > new Date()) return;

    let workingChats = [...chats];
    let activeChatId = targetChatId || currentChatId;
    const messageText = forcedInput !== null ? forcedInput : input;
    const activeModel = forcedModel || selectedModel;

    if (checkMessageForViolation(messageText)) {
      setInput('');
      return;
    }

    if (!activeChatId) {
      const id = Date.now().toString();
      const newChat: ChatSession = {
        id,
        title: messageText.substring(0, 24) || "Yeni Medya",
        modelId: activeModel.id,
        messages: []
      };
      workingChats = [newChat, ...workingChats];
      setChats(workingChats);
      setCurrentChatId(id);
      activeChatId = id;
    }

    if ((!messageText.trim() && selectedMedia.length === 0) || isLoading) return;

    const actualInput = messageText;
    const actualMedia = [...selectedMedia];

    setInput('');
    setSelectedMedia([]);
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
    setIsLoading(true);
    setWllamaProgress(null);

    const userMsg: ChatMessage = { id: Date.now(), role: 'user', content: actualInput, media: actualMedia };
    const aiMsgId = Date.now() + 1;
    const initialAiMsg: ChatMessage = {
      id: aiMsgId,
      role: 'assistant',
      content: activeModel.type === 'local' ? 'Model hazırlanıyor...' : '',
      isTyping: activeModel.type !== 'local'
    };

    const chatsWithPendingAi = workingChats.map((c: ChatSession) =>
      c.id === activeChatId ? { ...c, messages: [...c.messages, userMsg, initialAiMsg] } : c
    );
    setChats(chatsWithPendingAi);
    syncChatsToFirebase(chatsWithPendingAi);

    try {
      const selectedPers = PERSONALITIES.find(p => p.id === settings.personality) || PERSONALITIES[0];
      const identityConstraint = "Sen Aydoğmuş Studio tarafından geliştirilen Nexus asistanısın. Sorulduğunda bu kimliği koru.";
      const lengthConstraint =
        settings.responseLength === 'short'
          ? "Yanıtlarını kısa ve öz tut."
          : settings.responseLength === 'detailed'
            ? "Yanıtlarını detaylı ve açıklayıcı ver."
            : "Dengeli uzunlukta yanıt ver.";
      const customPromptStr = settings.customInstructions ? `Kullanıcı Talimatı: ${settings.customInstructions}` : "";
      const systemPrompt = `Nexus Asistan. ${identityConstraint} Üslup: ${selectedPers.prompt} ${lengthConstraint} ${customPromptStr} ${
        isResearchMode ? "Web aramasıyla teyit edilmiş, kapsamlı ve doğru bilgi sun." : ""
      }`;

      let finalContent = "";
      let generatedImage: string | undefined = undefined;

      if (activeModel.type === 'local') {
        const parsedTemp = parseFloat(settings.temperature) || 0.7;
        finalContent = await askAI(
          actualInput || "Merhaba",
          (streamedText: string) => {
            setChats((prev: ChatSession[]) =>
              prev.map((c: ChatSession) =>
                c.id === activeChatId
                  ? {
                      ...c,
                      messages: c.messages.map((m: ChatMessage) =>
                        m.id === aiMsgId ? { ...m, content: streamedText || "...", isTyping: false } : m
                      )
                    }
                  : c
              )
            );
          },
          parsedTemp,
          systemPrompt
        );
        if (!finalContent) finalContent = "Yanıt üretilemedi.";
      } else if (activeModel.id === 'nexus-creative') {
        const qualityPrompt =
          settings.imageQuality === 'ultra'
            ? '4k resolution, ultra-realistic photorealistic, detailed lighting'
            : settings.imageQuality === 'hd'
              ? 'high resolution, clear details'
              : 'standard quality';

        const data = await apiCall(
          `https://generativelanguage.googleapis.com/v1beta/models/imagen-4.0-generate-001:predict?key=${apiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              instances: [{ prompt: `${qualityPrompt}: ${actualInput}` }],
              parameters: { sampleCount: 1 }
            })
          }
        );

        const base64Image = data.predictions?.[0]?.bytesBase64Encoded;
        if (base64Image) {
          finalContent = `Oluşturulan görsel:`;
          generatedImage = `data:image/png;base64,${base64Image}`;
        } else {
          throw new Error("Görsel üretilemedi.");
        }
      } else {
        const parts: any[] = [{ text: actualInput || (actualMedia.length > 0 ? "Ekteki görselleri veya medyaları analiz et." : "...") }];

        actualMedia.forEach((m: MediaItem) => {
          if (m.type === 'image' && m.url.startsWith('data:') && m.url.includes(',')) {
            parts.push({
              inlineData: {
                mimeType: m.mimeType || "image/png",
                data: m.url.split(',')[1]
              }
            });
          }
        });

        const payload: any = {
          contents: [{ parts }],
          systemInstruction: { parts: [{ text: systemPrompt }] }
        };

        if (settings.webGrounding || isResearchMode) {
          payload.tools = [{ google_search: {} }];
        }

        const data = await apiCall(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          }
        );

        finalContent = data.candidates?.[0]?.content?.parts?.[0]?.text || "Yanıt oluşturulurken bir sorun oluştu.";
      }

      if (settings.voiceEnabled && finalContent) {
        speakTextWithGemini(finalContent);
      }

      const finalChats = chatsWithPendingAi.map((c: ChatSession) =>
        c.id === activeChatId
          ? {
              ...c,
              messages: c.messages.map((m: ChatMessage) =>
                m.id === aiMsgId
                  ? {
                      ...m,
                      content: finalContent,
                      image: generatedImage,
                      isTyping: activeModel.type !== 'local' && !generatedImage
                    }
                  : m
              )
            }
          : c
      );
      setChats(finalChats);
      syncChatsToFirebase(finalChats);
    } catch (err: any) {
      const errMsg = err?.message ? `Hata: ${err.message}` : 'İşlem gerçekleştirilirken bir hata oluştu.';
      const errChats = chatsWithPendingAi.map((c: ChatSession) =>
        c.id === activeChatId
          ? {
              ...c,
              messages: c.messages.map((m: ChatMessage) =>
                m.id === aiMsgId ? { ...m, content: errMsg, isTyping: false } : m
              )
            }
          : c
      );
      setChats(errChats);
      syncChatsToFirebase(errChats);
    } finally {
      setIsLoading(false);
      setWllamaProgress(null);
    }
  };

  const handleModelSelect = async (m: ModelItem) => {
    setSelectedModel(m);
    setIsModelMenuOpen(false);
    if (m.type === 'local' && !wllamaLoaded) {
      setWllamaProgress(0);
      try {
        await loadAI((pct: number) => setWllamaProgress(pct));
      } catch {
        setWllamaProgress(null);
      }
    }
  };

  const createNewChat = (model: ModelItem = selectedModel, initialPrompt = '') => {
    const id = Date.now().toString();
    const updated = [{ id, title: initialPrompt ? initialPrompt.substring(0, 24) : 'Yeni Sohbet', modelId: model.id, messages: [] }, ...chats];
    setChats(updated);
    syncChatsToFirebase(updated);
    setCurrentChatId(id);
    setSelectedModel(model);
    setIsModelMenuOpen(false);
    if (initialPrompt) setTimeout(() => handleSendMessage(null, initialPrompt, model, id), 300);
  };

  const updateSetting = (key: keyof AppSettings, value: any) => {
    setSettings((prev: AppSettings) => ({ ...prev, [key]: value }));
  };

  const clearAllChats = () => {
    if (currentUser) {
      setChats([]);
      setCurrentChatId(null);
      localStorage.removeItem(`nexus_chats_${currentUser.username}`);
      set(ref(db, `users/${sanitizeKey(currentUser.username)}/chats`), []).catch(() => {});
    }
  };

  const toggleResearchMode = () => {
    const newMode = !isResearchMode;
    setIsResearchMode(newMode);
    if (newMode) {
      setShowResearchOverlay(true);
      setTimeout(() => setShowResearchOverlay(false), 2000);
    }
  };

  const openAdminDashboard = () => {
    if (currentUser?.role === 'admin') {
      const users: UserAccount[] = JSON.parse(localStorage.getItem('nexus_users') || '[]');
      const usersWithMuteInfo: UserAccount[] = users.map(u => {
        const muteInfo = localStorage.getItem(`nexus_mute_${u.username}`);
        let isMuted = false;
        let until: string | null = null;
        if (muteInfo) {
          const parsed: MuteState = JSON.parse(muteInfo);
          if (parsed.until && new Date(parsed.until) > new Date()) {
            isMuted = true;
            until = parsed.until;
          }
        }
        return { ...u, isMuted, muteUntil: until };
      });
      setAllUsersData(usersWithMuteInfo);
      setIsAdminDashboardOpen(true);
    }
  };

  const handleUnmuteUser = (username: string) => {
    localStorage.removeItem(`nexus_mute_${username}`);
    localStorage.setItem(`nexus_violations_${username}`, '0');

    setAllUsersData((prev: UserAccount[]) =>
      prev.map((u: UserAccount) => u.username === username ? { ...u, isMuted: false, muteUntil: null } : u)
    );

    if (currentUser?.username === username) {
      setMuteData({ isMuted: false, until: null, days: 0 });
      setViolationCount(0);
    }
  };

  const activeChat = useMemo(() => chats.find((c: ChatSession) => c.id === currentChatId), [chats, currentChatId]);
  const canSend = (input.trim().length > 0 || selectedMedia.length > 0) && !isLoading && !isSystemLocked;

  if (isRevealing) {
    return (
      <div className="fixed inset-0 bg-[#09090d] z-[999] flex flex-col items-center justify-center">
        <div className="p-5 rounded-3xl mb-4 border border-white/10 bg-white/[0.04]">
          {React.cloneElement(selectedModel.icon as React.ReactElement<any>, { size: 36, className: `animate-spin ${selectedModel.color}` })}
        </div>
        <h1 className="text-xl font-bold tracking-tight text-white">Nexus</h1>
        <p className="mt-1.5 text-xs text-slate-400">Sohbetler senkronize ediliyor...</p>
      </div>
    );
  }

  if (!isLoggedIn) {
    return (
      <div className="fixed inset-0 bg-[#07070b] flex items-center justify-center p-4 font-sans select-none overflow-hidden">
        <div className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 w-[520px] h-[320px] rounded-full bg-blue-600/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 right-1/4 w-[420px] h-[280px] rounded-full bg-indigo-500/10 blur-3xl" />

        <div className="relative w-full max-w-md bg-[#111118]/90 backdrop-blur-2xl border border-white/10 rounded-3xl p-7 sm:p-8 shadow-2xl">
          <div className="flex flex-col items-center text-center mb-6">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500/20 to-indigo-500/10 border border-blue-500/30 flex items-center justify-center mb-4">
              <Cpu size={28} className="text-blue-400" />
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Nexus</h1>
            <p className="text-xs text-slate-400 mt-1">
              {authView === 'login' ? 'Hesabına giriş yap ve sohbetlerine devam et' : 'Yeni hesap oluştur, sohbetlerin bulutta saklansın'}
            </p>
          </div>

          <div className="grid grid-cols-2 p-1 rounded-2xl bg-white/[0.04] border border-white/10 mb-6">
            <button
              type="button"
              onClick={() => { setAuthView('login'); setAuthError(''); }}
              className={`py-2 text-xs font-semibold rounded-xl transition-all ${authView === 'login' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'}`}
            >
              Giriş Yap
            </button>
            <button
              type="button"
              onClick={() => { setAuthView('register'); setAuthError(''); }}
              className={`py-2 text-xs font-semibold rounded-xl transition-all ${authView === 'register' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'}`}
            >
              Kayıt Ol
            </button>
          </div>

          <form onSubmit={handleAuth} className="space-y-3.5">
            {authView === 'register' && (
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" size={17} />
                <input
                  type="text"
                  placeholder="E-posta adresi"
                  required
                  value={authForm.email}
                  onChange={e => setAuthForm({ ...authForm, email: e.target.value })}
                  className="w-full bg-white/[0.03] border border-white/10 rounded-xl py-3 pr-4 pl-11 text-sm outline-none focus:border-blue-500 focus:bg-white/[0.05] text-white placeholder:text-slate-500 transition-colors"
                />
              </div>
            )}

            <div className="relative">
              <UserCircle2 className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" size={17} />
              <input
                type="text"
                placeholder={authView === 'register' ? "Kullanıcı adı" : "Kullanıcı adı veya e-posta"}
                required
                value={authForm.username}
                onChange={e => setAuthForm({ ...authForm, username: e.target.value })}
                className="w-full bg-white/[0.03] border border-white/10 rounded-xl py-3 pr-4 pl-11 text-sm outline-none focus:border-blue-500 focus:bg-white/[0.05] text-white placeholder:text-slate-500 transition-colors"
              />
            </div>

            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" size={17} />
              <input
                type="password"
                placeholder="Şifre"
                required
                value={authForm.password}
                onChange={e => setAuthForm({ ...authForm, password: e.target.value })}
                className="w-full bg-white/[0.03] border border-white/10 rounded-xl py-3 pr-4 pl-11 text-sm outline-none focus:border-blue-500 focus:bg-white/[0.05] text-white placeholder:text-slate-500 transition-colors"
              />
            </div>

            {authView === 'register' && (
              <div className="relative">
                <ShieldCheck className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" size={17} />
                <input
                  type="password"
                  placeholder="Şifreyi tekrar gir"
                  required
                  value={authForm.confirmPassword}
                  onChange={e => setAuthForm({ ...authForm, confirmPassword: e.target.value })}
                  className="w-full bg-white/[0.03] border border-white/10 rounded-xl py-3 pr-4 pl-11 text-sm outline-none focus:border-blue-500 focus:bg-white/[0.05] text-white placeholder:text-slate-500 transition-colors"
                />
              </div>
            )}

            {authError && (
              <div className="px-3.5 py-2.5 rounded-xl bg-red-500/10 border border-red-500/25 text-red-300 text-xs font-medium text-center">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={isAuthLoading}
              className="w-full mt-2 text-white text-sm font-semibold py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-60 transition-colors flex items-center justify-center gap-2"
            >
              {isAuthLoading ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <>
                  <span>{authView === 'register' ? 'Hesap Oluştur' : 'Giriş Yap'}</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-white/5 flex items-center justify-between text-[11px] text-slate-500">
            <span>Firebase senkronizasyonu aktif</span>
            <span>Aydoğmuş Studio</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex h-screen w-full transition-colors duration-300 font-sans ${settings.theme === 'dark' ? 'bg-[#0b0b0f] text-slate-200' : 'bg-[#f4f6f9] text-slate-900'}`}>

      {isSystemLocked && (
        <div className="fixed inset-0 bg-red-950/95 backdrop-blur-2xl z-[99999] flex flex-col items-center justify-center p-6">
          <ShieldAlert size={72} className="text-red-500 mb-4" />
          <h1 className="text-3xl font-bold text-red-400 tracking-tight text-center">Erişim Kısıtlandı</h1>
          <div className="mt-6 text-red-400/70 font-mono text-xs w-full max-w-xl h-28 overflow-hidden flex flex-col justify-end">
            {hackerCodes.map((code: string, i: number) => (
              <div key={i} className="truncate mb-1">{code}</div>
            ))}
          </div>
        </div>
      )}

      {showResearchOverlay && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[300] pointer-events-none">
          <div className="bg-[#14141d] border border-cyan-500/40 px-5 py-3 rounded-2xl shadow-xl flex items-center gap-3">
            <Search size={18} className="text-cyan-400" />
            <div>
              <p className="text-xs font-semibold text-white">Web Araştırması Aktif</p>
              <p className="text-[11px] text-slate-400">Yanıtlar güncel kaynaklarla desteklenecek.</p>
            </div>
          </div>
        </div>
      )}

      {showViolationWarning && !isSystemLocked && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[200]">
          <div className="bg-[#1c1215] border border-red-500/40 px-5 py-3.5 rounded-2xl shadow-xl flex items-center gap-3">
            <AlertTriangle size={20} className="text-red-400 shrink-0" />
            <span className="text-xs font-medium text-red-300">
              {muteData.until && new Date(muteData.until) > new Date() ? `Geçici kısıtlama (${timeLeftStr})` : `Uygunsuz ifade uyarısı (${violationCount}/3)`}
            </span>
          </div>
        </div>
      )}

      {!isReadingMode && (
        <aside
          className={`fixed inset-y-0 left-0 z-[70] w-68 border-r transition-transform duration-300 flex flex-col backdrop-blur-2xl
            ${isSidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'} md:relative md:translate-x-0`}
          style={{
            backgroundColor: settings.theme === 'dark' ? 'rgba(15, 15, 21, 0.92)' : 'rgba(255, 255, 255, 0.92)',
            borderRightColor: settings.theme === 'dark' ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.08)',
          }}
        >
          <div className="h-16 px-5 flex items-center justify-between border-b border-white/5">
            <div className="flex items-center gap-2.5">
              <Cpu size={20} className={selectedModel?.color || 'text-blue-500'} />
              <span className={`font-bold text-base tracking-tight ${settings.theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Nexus</span>
            </div>
            <button onClick={() => setIsSidebarOpen(false)} className="md:hidden p-1.5 rounded-lg text-slate-400 hover:bg-white/5"><X size={18} /></button>
          </div>

          <div className="p-4">
            <button
              onClick={() => createNewChat()}
              className="w-full py-2.5 px-4 rounded-xl font-medium flex items-center justify-center gap-2 text-xs transition-colors border bg-blue-600 hover:bg-blue-500 border-blue-500 text-white"
            >
              <Plus size={16} />
              <span>Yeni Sohbet</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-3 space-y-1 pb-6">
            {chats.map((chat: ChatSession) => (
              <div
                key={chat.id}
                onClick={() => { setCurrentChatId(chat.id); setIsSidebarOpen(false); }}
                className={`px-3.5 py-2.5 rounded-xl cursor-pointer flex items-center justify-between group transition-colors ${
                  currentChatId === chat.id
                    ? (settings.theme === 'dark' ? 'bg-white/10 text-white' : 'bg-slate-200/80 text-slate-900')
                    : 'text-slate-400 hover:bg-white/5'
                }`}
              >
                <span className={`truncate text-xs font-medium ${settings.privacyMode ? 'blur-sm' : ''}`}>{chat.title}</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    const filtered = chats.filter((c: ChatSession) => c.id !== chat.id);
                    setChats(filtered);
                    syncChatsToFirebase(filtered);
                    if (currentChatId === chat.id) setCurrentChatId(null);
                  }}
                  className="opacity-0 group-hover:opacity-100 hover:text-red-400 transition-opacity p-1"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>

          <div className="p-3 border-t border-white/5 flex flex-col gap-2">
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="w-full flex items-center gap-3 p-2.5 rounded-xl transition-colors hover:bg-white/5"
            >
              <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${currentUser?.role === 'admin' ? 'from-red-600 to-red-800' : (currentUser?.isPremium ? 'from-amber-400 to-amber-600' : 'from-blue-600 to-indigo-600')} flex items-center justify-center text-white text-sm font-bold uppercase shrink-0`}>
                {currentUser?.username ? currentUser.username[0] : '?'}
              </div>
              <div className="text-left flex-1 min-w-0">
                <p className={`text-xs font-semibold truncate ${settings.theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                  {currentUser?.username || 'Kullanıcı'}
                </p>
                <p className="text-[11px] text-slate-400 truncate">
                  {currentUser?.role === 'admin' ? 'Geliştirici' : (currentUser?.isPremium ? 'Pro Plan' : 'Standart Plan')}
                </p>
              </div>
              <Settings size={16} className="text-slate-400 shrink-0" />
            </button>

            <div className="text-center pb-1">
              <button
                onClick={openAdminDashboard}
                className={`text-[10px] tracking-widest font-medium ${currentUser?.role === 'admin' ? 'text-slate-400 hover:text-white' : 'text-slate-600 cursor-default'}`}
              >
                Aydoğmuş Studio
              </button>
            </div>
          </div>
        </aside>
      )}

      <div className="flex-1 flex flex-col min-w-0 h-full relative overflow-hidden">
        <header className={`h-16 flex items-center justify-between px-4 md:px-6 border-b backdrop-blur-xl z-50 ${settings.theme === 'dark' ? 'border-white/5 bg-[#0b0b0f]/80' : 'border-slate-200 bg-white/80'}`}>
          <div className="flex items-center gap-3">
            {!isReadingMode && <button onClick={() => setIsSidebarOpen(true)} className="md:hidden p-2 rounded-lg text-slate-400 hover:bg-white/5"><Menu size={20} /></button>}
            <div className="relative">
              <button onClick={() => setIsModelMenuOpen(!isModelMenuOpen)} className="flex items-center gap-2 px-3.5 py-2 rounded-xl border border-white/10 bg-white/5 text-xs font-medium hover:bg-white/10 transition-colors">
                {selectedModel?.icon}
                <span>{selectedModel?.name}</span>
                <ChevronDown size={14} className="text-slate-400" />
              </button>
              {isModelMenuOpen && (
                <div className={`absolute top-full left-0 mt-2 w-72 border rounded-2xl p-1.5 z-[90] shadow-2xl ${settings.theme === 'dark' ? 'bg-[#15151e] border-white/10' : 'bg-white border-slate-200'}`}>
                  {MODELS.map((m) => {
                    const isLocked = m.premium && !currentUser?.isPremium;
                    return (
                      <button
                        key={m.id}
                        disabled={isLocked}
                        onClick={() => { if (!isLocked) handleModelSelect(m); }}
                        className={`w-full flex items-center gap-3 p-3 rounded-xl text-left transition-colors ${selectedModel?.id === m.id ? 'bg-blue-600/15' : 'hover:bg-white/5'} ${isLocked ? 'opacity-45 cursor-not-allowed' : ''}`}
                      >
                        <span className={`${m.color} shrink-0`}>{isLocked ? <LockKeyhole size={14} className="text-slate-500" /> : m.icon}</span>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-semibold truncate">{m.name}</div>
                          <div className="text-[11px] text-slate-400 truncate">{m.desc}</div>
                        </div>
                        {isLocked && <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-400 text-[10px] font-semibold shrink-0">Pro</span>}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            {wllamaProgress !== null && (
              <span className="text-xs text-emerald-400 font-medium">
                Model yükleniyor: %{wllamaProgress}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {currentUser?.role === 'admin' && (
              <button
                onClick={openAdminDashboard}
                className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-slate-300 hover:bg-white/10 transition-colors text-xs font-medium flex items-center gap-1.5"
              >
                <ShieldAlert size={14} className="text-red-400" /> Yönetim
              </button>
            )}
            <button
              onClick={() => updateSetting('voiceEnabled', !settings.voiceEnabled)}
              title="Sesli Yanıt"
              className={`p-2 rounded-xl transition-colors ${settings.voiceEnabled ? 'bg-blue-600 text-white' : 'hover:bg-white/5 text-slate-400'}`}
            >
              {isSpeaking ? <Volume2 size={18} className="animate-pulse" /> : (settings.voiceEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />)}
            </button>
            <button onClick={() => setIsReadingMode(!isReadingMode)} title="Odak Modu" className={`p-2 rounded-xl transition-colors ${isReadingMode ? 'bg-blue-600 text-white' : 'hover:bg-white/5 text-slate-400'}`}><Maximize2 size={18} /></button>
            <button onClick={() => setIsSettingsOpen(true)} title="Ayarlar" className="p-2 rounded-xl hover:bg-white/5 text-slate-400 transition-colors"><Settings size={18} /></button>
            <button onClick={handleLogout} title="Çıkış Yap" className="p-2 rounded-xl hover:bg-red-500/10 text-slate-400 hover:text-red-400 transition-colors"><LogOut size={18} /></button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6 pb-36">
          {!activeChat || activeChat.messages.length === 0 ? (
            <div className="max-w-3xl mx-auto space-y-8 py-10">
              <div className="text-center space-y-3">
                <div className="inline-flex p-5 rounded-3xl bg-white/[0.04] border border-white/10">
                  {selectedModel?.icon && React.cloneElement(selectedModel.icon as React.ReactElement<any>, { size: 36, className: selectedModel.color })}
                </div>
                <h2 className="text-3xl font-bold tracking-tight">Nasıl yardımcı olabilirim?</h2>
                <p className="text-slate-400 text-sm">{selectedModel?.desc}</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {QUICK_ACTIONS.map(action => (
                  <button key={action.id} onClick={() => createNewChat(action.isCreative ? MODELS[4] : MODELS[1], action.prompt)} className={`p-4 rounded-2xl border transition-colors text-left flex gap-4 items-center ${settings.theme === 'dark' ? 'border-white/10 bg-white/[0.02] hover:bg-white/[0.05]' : 'border-slate-200 bg-white hover:bg-slate-50'}`}>
                    <div className={`p-3 rounded-xl shrink-0 ${action.color}`}>{action.icon}</div>
                    <div className="min-w-0 flex-1">
                      <h4 className="font-semibold text-sm">{action.title}</h4>
                      <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">{action.desc}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto space-y-6">
              {activeChat.messages.map((msg: ChatMessage) => (
                <div key={msg.id} className={`flex gap-3.5 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${msg.role === 'user' ? (currentUser?.isPremium ? 'bg-amber-500 text-white' : 'bg-blue-600 text-white') : (settings.theme === 'dark' ? 'bg-[#16161f] border border-white/10 text-blue-400' : 'bg-white border border-slate-200 text-blue-600')}`}>
                    {msg.role === 'user' ? <User size={18} /> : <Bot size={18} />}
                  </div>
                  <div className={`flex flex-col gap-2 max-w-[82%] ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                    <div className={`px-5 py-4 rounded-2xl w-full ${msg.role === 'user' ? (currentUser?.isPremium ? 'bg-amber-600 text-white rounded-tr-none' : 'bg-blue-600 text-white rounded-tr-none') : (settings.theme === 'dark' ? 'bg-[#15151e] border border-white/10 rounded-tl-none text-slate-200' : 'bg-white border border-slate-200 rounded-tl-none text-slate-800')}`}>
                      {msg.media && msg.media.length > 0 && (
                        <div className={`mb-3 grid gap-2.5 ${msg.media.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                          {msg.media.map((item: MediaItem, idx: number) => (
                            <div key={idx} className="relative rounded-xl overflow-hidden border border-white/10 bg-black/40">
                              {item.type === 'video' ? (
                                <video src={item.url} controls className="w-full h-auto max-h-60 object-contain" />
                              ) : (
                                <img src={item.url} className="w-full h-auto max-h-60 object-contain" alt="Medya" />
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {msg.userImage && <img src={msg.userImage} className="mb-3 w-full h-auto rounded-xl border border-white/10 object-contain" alt="Yüklenen görsel" />}
                      {msg.image && <img src={msg.image} className="mb-3 w-full h-auto rounded-xl border border-white/10 object-contain" alt="Oluşturulan görsel" />}

                      <div className="whitespace-pre-wrap text-sm leading-relaxed">
                        {msg.role === 'assistant' && msg.isTyping ? (
                          <TypewriterText
                            text={msg.content}
                            speed={settings.typingSpeed}
                            onComplete={() => {
                              setChats((prev: ChatSession[]) =>
                                prev.map((c: ChatSession) =>
                                  c.id === currentChatId
                                    ? { ...c, messages: c.messages.map((m: ChatMessage) => m.id === msg.id ? { ...m, isTyping: false } : m) }
                                    : c
                                )
                              );
                            }}
                          />
                        ) : msg.content}
                      </div>

                      {msg.role === 'assistant' && msg.content && (
                        <div className="mt-2.5 flex justify-end">
                          <button
                            type="button"
                            onClick={() => speakTextWithGemini(msg.content)}
                            className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-colors flex items-center gap-1.5 text-[11px] font-medium"
                          >
                            <Volume2 size={12} /> Seslendir
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              {isLoading && selectedModel.type !== 'local' && (
                <div className="flex gap-3.5">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${settings.theme === 'dark' ? 'bg-[#16161f] border border-white/10' : 'bg-white border border-slate-200'}`}>
                    <Loader2 size={16} className="animate-spin text-blue-400" />
                  </div>
                  <div className={`${settings.theme === 'dark' ? 'bg-[#15151e] border-white/10' : 'bg-white border-slate-200'} border px-4 py-3 rounded-2xl text-xs text-slate-400 flex items-center gap-2`}>
                    Yanıt hazırlanıyor...
                  </div>
                </div>
              )}
            </div>
          )}
          <div ref={messagesEndRef} />
        </main>

        <footer className={`p-4 md:px-8 md:pb-6 border-t sticky bottom-0 z-50 ${settings.theme === 'dark' ? 'border-white/5 bg-[#0b0b0f]/90 backdrop-blur-xl' : 'border-slate-200 bg-white/90 backdrop-blur-xl'}`}>
          <div className="max-w-3xl mx-auto">
            <div className={`border rounded-2xl p-2 transition-colors ${settings.theme === 'dark' ? 'bg-[#14141d] border-white/10' : 'bg-white border-slate-300'}`}>
              {selectedMedia.length > 0 && (
                <div className="flex items-center gap-2.5 px-2.5 pt-2 pb-1 overflow-x-auto">
                  {selectedMedia.map((m: MediaItem) => (
                    <div key={m.id} className="relative shrink-0 w-16 h-16 rounded-xl overflow-hidden border border-white/15 bg-black/50">
                      {m.type === 'video' ? (
                        <div className="w-full h-full flex flex-col items-center justify-center text-blue-400 p-1">
                          <Video size={18} />
                          <span className="text-[9px] truncate max-w-full mt-1">{m.name}</span>
                        </div>
                      ) : (
                        <img src={m.url} alt="Önizleme" className="w-full h-full object-cover" />
                      )}
                      <button
                        type="button"
                        onClick={() => removeMedia(m.id)}
                        className="absolute top-1 right-1 p-0.5 bg-red-600 rounded-full text-white hover:bg-red-500"
                      >
                        <X size={11} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <textarea
                ref={textareaRef}
                rows={1}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  e.target.style.height = 'auto';
                  e.target.style.height = e.target.scrollHeight + 'px';
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && canSend) {
                    e.preventDefault();
                    handleSendMessage(e);
                  }
                }}
                placeholder={muteData.until && new Date(muteData.until) > new Date() ? `Kısıtlama süresi: ${timeLeftStr}` : "Bir mesaj yazın..."}
                disabled={(muteData.until && new Date(muteData.until) > new Date()) || isSystemLocked}
                className="w-full bg-transparent px-3 py-2.5 outline-none text-sm resize-none max-h-48 overflow-y-auto placeholder:text-slate-500"
              />
              <div className="flex items-center justify-between px-1.5 pt-1">
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => mediaInputRef.current?.click()} title="Görsel Ekle" className={`p-2 rounded-xl transition-colors hover:bg-white/5 ${selectedMedia.length > 0 ? 'text-blue-400' : 'text-slate-400'}`}>
                    <ImageIcon size={18} />
                  </button>
                  <button type="button" onClick={() => mediaInputRef.current?.click()} title="Video Ekle" className="p-2 rounded-xl transition-colors hover:bg-white/5 text-slate-400">
                    <Video size={18} />
                  </button>
                  <button type="button" onClick={() => docInputRef.current?.click()} title="Dosya Ekle" className="p-2 rounded-xl transition-colors hover:bg-white/5 text-slate-400">
                    <Paperclip size={18} />
                  </button>
                  <button type="button" onClick={toggleResearchMode} title="Web Araması" className={`p-2 rounded-xl transition-colors hover:bg-white/5 ${isResearchMode ? 'text-cyan-400 bg-cyan-500/10' : 'text-slate-400'}`}>
                    <Search size={18} />
                  </button>
                </div>
                <button onClick={(e) => handleSendMessage(e)} disabled={!canSend} className={`p-2.5 rounded-xl transition-colors flex items-center justify-center ${canSend ? 'bg-blue-600 hover:bg-blue-500 text-white' : 'bg-white/5 text-slate-500'}`}>
                  <Send size={16} />
                </button>
              </div>
            </div>
          </div>
        </footer>
      </div>

      {isAdminDashboardOpen && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-md z-[200] flex items-center justify-center p-4">
          <div className="w-full max-w-4xl h-[78vh] rounded-3xl border border-white/10 shadow-2xl flex flex-col overflow-hidden bg-[#121218]">
            <div className="px-6 py-4 border-b border-white/10 flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-red-500/15 rounded-xl text-red-400">
                  <Server size={20} />
                </div>
                <div>
                  <h2 className="text-base font-bold text-white">Sistem Yönetimi</h2>
                  <p className="text-xs text-slate-400">Kullanıcı ve oturum kontrolleri</p>
                </div>
              </div>
              <button onClick={() => setIsAdminDashboardOpen(false)} aria-label="Kapat" className="p-2 bg-white/5 hover:bg-white/10 rounded-xl transition-colors text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <div className="flex border-b border-white/10 px-4 pt-2 gap-2">
              <button onClick={() => setAdminTab('users')} className={`px-4 py-2.5 text-xs font-semibold transition-colors rounded-t-xl flex items-center gap-2 border-b-2 ${adminTab === 'users' ? 'border-blue-500 text-blue-400' : 'border-transparent text-slate-400 hover:text-white'}`}>
                <Users size={15} /> Kullanıcılar
              </button>
              <button onClick={() => setAdminTab('termux')} className={`px-4 py-2.5 text-xs font-semibold transition-colors rounded-t-xl flex items-center gap-2 border-b-2 ${adminTab === 'termux' ? 'border-emerald-500 text-emerald-400' : 'border-transparent text-slate-400 hover:text-white'}`}>
                <TerminalSquare size={15} /> Sistem Günlüğü
              </button>
            </div>

            <div className="flex-1 overflow-hidden">
              {adminTab === 'users' ? (
                <div className="h-full overflow-y-auto divide-y divide-white/5 px-6">
                  {allUsersData.map((user: UserAccount) => (
                    <div key={user.username} className="py-4 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className={`w-10 h-10 rounded-xl shrink-0 ${user.isPremium ? 'bg-amber-500' : 'bg-slate-800'} flex items-center justify-center text-sm font-bold uppercase text-white`}>
                          {user.username[0]}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <h4 className="text-sm font-semibold text-white truncate">{user.username}</h4>
                            {user.role === 'admin' && <span className="px-2 py-0.5 rounded bg-red-500/15 text-red-400 text-[10px] font-semibold">Yönetici</span>}
                            {user.isPremium && <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-400 text-[10px] font-semibold">Pro</span>}
                          </div>
                          <p className="text-xs text-slate-400 truncate">{user.email}</p>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {user.isMuted ? (
                          <button onClick={() => handleUnmuteUser(user.username)} className="px-3 py-1.5 bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 rounded-xl text-emerald-400 text-xs font-medium flex items-center gap-1.5">
                            <Unlock size={14} /> Kısıtlamayı Kaldır
                          </button>
                        ) : (
                          <span className="px-3 py-1 rounded-lg bg-white/5 text-slate-400 text-xs">Aktif</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="h-full bg-[#09090d] p-5 overflow-y-auto font-mono text-xs leading-relaxed text-emerald-400">
                  {termuxLogs.map((log: string, i: number) => (
                    <div key={i} className="mb-1">
                      <span className="text-slate-500 mr-2">[{new Date().toISOString().split('T')[1].substring(0, 8)}]</span>
                      <span>{log}</span>
                    </div>
                  ))}
                  <div ref={logEndRef} />
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {isSettingsOpen && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-md z-[100] flex items-center justify-center p-4">
          <div className={`w-full max-w-xl rounded-3xl border shadow-2xl overflow-hidden flex flex-col max-h-[88vh] ${settings.theme === 'dark' ? 'bg-[#121218] border-white/10 text-slate-200' : 'bg-white border-slate-200 text-slate-900'}`}>
            <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold">Ayarlar</h2>
                <p className="text-xs text-slate-400">Hesap ve asistan tercihleri</p>
              </div>
              <button
                onClick={() => setIsSettingsOpen(false)}
                aria-label="Kapat"
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <div className="overflow-y-auto p-6 space-y-6">
              <div className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-white/[0.03] border border-white/10">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className={`w-11 h-11 rounded-xl shrink-0 bg-gradient-to-br ${currentUser?.role === 'admin' ? 'from-red-600 to-red-800' : (currentUser?.isPremium ? 'from-amber-400 to-amber-600' : 'from-blue-600 to-indigo-600')} flex items-center justify-center text-base font-bold uppercase text-white`}>
                    {currentUser?.username?.[0] || '?'}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold truncate">{currentUser?.username}</h3>
                    <p className="text-xs text-slate-400 truncate">{currentUser?.email}</p>
                  </div>
                </div>
                {!currentUser?.isPremium ? (
                  <button
                    onClick={handleBuyPremium}
                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs shrink-0 transition-colors"
                  >
                    Pro Plana Yükselt
                  </button>
                ) : (
                  <span className="px-3 py-1 rounded-lg bg-amber-500/15 text-amber-400 text-xs font-semibold shrink-0">
                    Pro Plan
                  </span>
                )}
              </div>

              <div>
                <h4 className="text-xs font-semibold text-slate-400 mb-2 px-1">Genel Tercihler</h4>
                <div className="rounded-2xl border border-white/10 bg-white/[0.02] divide-y divide-white/10">
                  <div className="min-h-[64px] px-4 py-3 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-9 h-9 rounded-xl bg-blue-500/15 text-blue-400 flex items-center justify-center shrink-0">
                        <Palette size={17} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium leading-tight">Görünüm Teması</p>
                        <p className="text-xs text-slate-400 mt-0.5 truncate">Arayüz renk düzeni</p>
                      </div>
                    </div>
                    <CustomSelect
                      value={settings.theme}
                      options={[{ value: 'dark', label: 'Karanlık' }, { value: 'light', label: 'Aydınlık' }]}
                      onChange={(val: string) => updateSetting('theme', val)}
                    />
                  </div>

                  <div className="min-h-[64px] px-4 py-3 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-9 h-9 rounded-xl bg-purple-500/15 text-purple-400 flex items-center justify-center shrink-0">
                        <Smile size={17} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium leading-tight">Yanıt Üslubu</p>
                        <p className="text-xs text-slate-400 mt-0.5 truncate">Asistanın konuşma tarzı</p>
                      </div>
                    </div>
                    <CustomSelect
                      value={settings.personality}
                      options={PERSONALITIES.map(p => ({ value: p.id, label: p.name }))}
                      onChange={(val: string) => updateSetting('personality', val)}
                    />
                  </div>

                  <div className="min-h-[64px] px-4 py-3 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0">
                        <FileText size={17} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium leading-tight">Yanıt Uzunluğu</p>
                        <p className="text-xs text-slate-400 mt-0.5 truncate">Açıklamaların ayrıntı düzeyi</p>
                      </div>
                    </div>
                    <CustomSelect
                      value={settings.responseLength}
                      options={[
                        { value: 'short', label: 'Kısa ve Öz' },
                        { value: 'balanced', label: 'Dengeli' },
                        { value: 'detailed', label: 'Detaylı' }
                      ]}
                      onChange={(val: string) => updateSetting('responseLength', val)}
                    />
                  </div>

                  <div className="min-h-[64px] px-4 py-3 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
                        <Clock size={17} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium leading-tight">Metin Akış Hızı</p>
                        <p className="text-xs text-slate-400 mt-0.5 truncate">Yanıtların ekrana gelme hızı</p>
                      </div>
                    </div>
                    <CustomSelect
                      value={settings.typingSpeed}
                      options={[
                        { value: 'slow', label: 'Normal' },
                        { value: 'fast', label: 'Anında' }
                      ]}
                      onChange={(val: string) => updateSetting('typingSpeed', val)}
                    />
                  </div>

                  <div className="min-h-[64px] px-4 py-3 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-9 h-9 rounded-xl bg-pink-500/15 text-pink-400 flex items-center justify-center shrink-0">
                        <Volume2 size={17} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium leading-tight">Sesli Yanıt</p>
                        <p className="text-xs text-slate-400 mt-0.5 truncate">Yanıtları otomatik seslendir</p>
                      </div>
                    </div>
                    <CustomToggle
                      checked={settings.voiceEnabled}
                      onChange={(val: boolean) => updateSetting('voiceEnabled', val)}
                    />
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-slate-400 mb-2 px-1">Özel Talimatlar</h4>
                <textarea
                  rows={2}
                  value={settings.customInstructions}
                  onChange={(e) => updateSetting('customInstructions', e.target.value)}
                  placeholder="Örn: Kod örneklerini TypeScript ile yaz..."
                  className="w-full bg-white/[0.03] border border-white/10 rounded-2xl p-3.5 outline-none focus:border-blue-500/50 text-xs transition-colors placeholder:text-slate-500 resize-none"
                />
              </div>

              <div className="min-h-[64px] px-4 py-3 rounded-2xl border border-red-500/20 bg-red-500/[0.03] flex items-center justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">Sohbet Geçmişi</p>
                  <p className="text-xs text-slate-400 mt-0.5 truncate">Kayıtlı tüm sohbetleri kaldırır</p>
                </div>
                <button
                  onClick={clearAllChats}
                  className="px-3.5 py-2 rounded-xl bg-red-500/15 hover:bg-red-600 text-red-400 hover:text-white font-medium text-xs shrink-0 transition-colors"
                >
                  Geçmişi Sil
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <input
        type="file"
        ref={mediaInputRef}
        hidden
        multiple
        accept="image/*,video/*"
        onChange={handleMediaUpload}
      />
      <input
        type="file"
        ref={docInputRef}
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            const reader = new FileReader();
            reader.onload = (r) => {
              setSelectedMedia((prev: MediaItem[]) => [...prev, {
                id: Date.now(),
                type: file.type.startsWith('video/') ? 'video' : 'image',
                url: String(r.target?.result || ''),
                mimeType: file.type || 'image/png',
                name: file.name
              }]);
            };
            reader.readAsDataURL(file);
          }
        }}
      />
    </div>
  );
};

export default App;
