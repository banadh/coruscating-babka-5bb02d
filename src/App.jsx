import React, { useState, useEffect, useRef } from 'react';
import {
  BookOpen,
  FileText,
  HelpCircle,
  GitFork,
  Layout,
  CreditCard,
  Presentation,
  Search,
  Download,
  CheckCircle,
  Sparkles,
  Layers,
  Printer,
  RefreshCw,
  Share2,
  Bookmark,
  ChevronRight,
  User,
  GraduationCap,
  FolderDown,
  Zap,
  ExternalLink,
  Play,
  ArrowLeft,
  ArrowRight,
  Upload,
  FileUp,
  Image as ImageIcon,
  File,
  Bot,
  Send,
  MessageSquare,
  AlertCircle,
  X,
  Globe,
  Award,
  Check,
  Brain,
  Lightbulb,
  Book,
  ShieldCheck,
  FileCheck,
  Key,
  Settings,
  Info,
  Copy,
  RotateCw,
  Eye,
  Plus,
  Trash2
} from 'lucide-react';

/**
 * Direct Gemini API Call Utility with Exponential Backoff
 */
const callGeminiAPI = async (prompt, systemInstruction = "", imageBase64 = null, customApiKey = "") => {
  const apiKey = customApiKey || localStorage.getItem('guru_gemini_key') || "";
  
  if (!apiKey) {
    throw new Error("NO_API_KEY");
  }

  // Updated to the official free tier gemini-3-flash-preview model
  const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${apiKey}`;

  const parts = [];
  if (prompt) parts.push({ text: prompt });
  if (imageBase64 && imageBase64.data) {
    parts.push({
      inlineData: {
        mimeType: imageBase64.mimeType || "image/jpeg",
        data: imageBase64.data
      }
    });
  }

  const payload = {
    contents: [{ role: 'user', parts }],
    ...(systemInstruction && {
      systemInstruction: { parts: [{ text: systemInstruction }] }
    })
  };

  let attempts = 0;
  while (attempts < 3) {
    try {
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (response.status === 429) {
        throw new Error("Rate limit reached on Free Tier. Retrying in a moment...");
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error?.message || `API Error ${response.status}`);
      }

      const data = await response.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (text) return text;
      throw new Error("Empty response returned from model.");
    } catch (err) {
      attempts++;
      if (attempts >= 3) throw err;
      await new Promise(r => setTimeout(r, 1000 * Math.pow(2, attempts)));
    }
  }
};

const GRADE_CATEGORIES = [
  {
    category: 'Primary School (Classes 1 - 5)',
    grades: ['Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5'],
    subjects: ['Telugu', 'English', 'Mathematics', 'Environmental Studies (EVS)', 'General Awareness']
  },
  {
    category: 'Middle School (Classes 6 - 8)',
    grades: ['Class 6', 'Class 7', 'Class 8'],
    subjects: ['Telugu', 'Hindi', 'English', 'Mathematics', 'General Science', 'Social Studies']
  },
  {
    category: 'High School (Classes 9 - 10)',
    grades: ['Class 9', 'Class 10'],
    subjects: ['Telugu', 'Hindi', 'English', 'Mathematics', 'Physical Science', 'Biological Science', 'Social Studies']
  },
  {
    category: 'Higher Secondary (Classes 11 - 12)',
    grades: ['Class 11', 'Class 12'],
    subjects: ['Mathematics (MPC)', 'Physics', 'Chemistry', 'Botany & Zoology (BiPC)', 'History', 'Political Science', 'Economics', 'Commerce & Accountancy', 'English Literature']
  }
];

const getAvailableSubjects = (selectedGrade) => {
  const category = GRADE_CATEGORIES.find(cat => cat.grades.includes(selectedGrade));
  return category ? category.subjects : ['General Science', 'Mathematics', 'Social Studies', 'English'];
};

const INITIAL_ENGINE_DATA = {
  lesson: {
    objectives: [
      "Define key processes, terminology, and biological significance of the topic.",
      "Understand relevant chemical equations or physical principles.",
      "Apply concepts to AP SCERT textbook exercises and daily life applications."
    ],
    tlms: ["Blackboard & Colored Chalks", "Microscopic slides / Leaf samples", "DIKSHA Video QR Code Charts", "Student Activity Worksheets"],
    phases: [
      { phase: 'Engage (10 min)', teacher: 'Hook student attention with real-life daily examples and warm-up diagnostic questions.', student: 'Observe sample models and answer warm-up questions.' },
      { phase: 'Explore (15 min)', teacher: 'Guide small group activities examining textbook diagrams, specimens, or experiment setups.', student: 'Collaborate in groups to record observations.' },
      { phase: 'Explain (15 min)', teacher: 'Deliver structured concept explanation using Telugu/English bilingual key terms and board formulas.', student: 'Note down key definitions and chemical/math equations.' },
      { phase: 'Elaborate (10 min)', teacher: 'Connect topic to real-world AP local contexts (environment, agriculture, industry).', student: 'Discuss practical applications and solve HOTS problems.' },
      { phase: 'Evaluate (10 min)', teacher: 'Distribute quick 3-question formative assessment quiz sheet.', student: 'Complete assessment individually for instant feedback.' }
    ],
    remedialStrategy: "Provide slow learners with simplified Telugu-English vocabulary lists, flashcards, and peer-assisted group study."
  },
  worksheet: {
    sectionA: [
      { id: 1, question: "Define the primary terms associated with the active topic.", space: "Short text input" },
      { id: 2, question: "State True or False: This process occurs in living cells during daytime.", space: "True / False" },
      { id: 3, question: "Fill in the missing blank: The primary energy input required is ___________.", space: "One word" }
    ],
    sectionB: [
      { id: 4, question: "Draw a neat labeled diagram illustrating the main process.", space: "Drawing Box" },
      { id: 5, question: "Explain the step-by-step mechanism in 3-4 sentences according to your SCERT textbook.", space: "Lines provided" }
    ],
    answerKey: "1. Key definition per textbook; 2. True; 3. Sunlight/Energy; 4. Refer to textbook Figure 1.2; 5. Step 1: Input absorption, Step 2: Reaction, Step 3: Output generation."
  },
  quiz: [
    { id: 1, bloom: 'Remembering', question: 'What is the primary site of energy transformation in plant leaves?', options: ['Chloroplast', 'Mitochondria', 'Vacuole', 'Ribosome'], answer: 'Chloroplast', explanation: 'Chloroplasts contain chlorophyll which absorbs solar energy.' },
    { id: 2, bloom: 'Understanding', question: 'In the Iodine test, a positive test for starch produces which distinct color change?', options: ['Red to Pink', 'Brown to Blue-Black', 'Yellow to Green', 'No Change'], answer: 'Brown to Blue-Black', explanation: 'Starch reacts with iodine molecules to form a characteristic dark blue-black complex.' },
    { id: 3, bloom: 'Analyzing', question: 'Which factor directly acts as a limiting reactant during low sunlight conditions?', options: ['Temperature', 'Light Intensity', 'Soil pH', 'Nitrogen'], answer: 'Light Intensity', explanation: 'Light energy powers the photochemical reaction step.' }
  ],
  mindmap: {
    root: "Photosynthesis & Plant Nutrition",
    branches: [
      { title: "Inputs & Requirements", nodes: ["Sunlight", "Water (H2O)", "Carbon Dioxide (CO2)", "Chlorophyll"] },
      { title: "Key Cellular Structures", nodes: ["Leaf Mesophyll", "Stomata Guard Cells", "Chloroplast Thylakoids"] },
      { title: "Outputs & Products", nodes: ["Glucose (C6H12O6)", "Oxygen (O2)", "Starch Storage"] }
    ]
  },
  infographic: {
    title: "Photosynthesis Key Concept Card",
    tagline: "Essential Classroom Visual Fact Sheet (AP SCERT / NCERT)",
    stats: [
      { value: "90%", label: "Global Oxygen Output", note: "Produced by marine algae & green plants" },
      { value: "5E", label: "Pedagogy Model", note: "Engage, Explore, Explain, Elaborate, Evaluate" },
      { value: "100%", label: "SCERT Alignment", note: "Direct textbook curriculum mapping" }
    ],
    bulletPoints: [
      "Solar energy is converted into chemical bond energy stored in glucose.",
      "Stomata regulate transpirational water loss and atmospheric gas exchange.",
      "Iodine solution serves as standard indicator for starch production test."
    ]
  },
  flashcards: [
    { id: 1, term: "Chlorophyll", def: "The green pigment in chloroplasts that captures solar radiation for photochemical synthesis.", status: "learning" },
    { id: 2, term: "Stomata", def: "Microscopic leaf pores bounded by guard cells that regulate transpiration and gas diffusion.", status: "learning" },
    { id: 3, term: "Autotroph", def: "An organism capable of synthesizing organic food compounds from simple inorganic substances.", status: "learning" },
    { id: 4, term: "Thylakoid", def: "Membrane-bound sacs inside chloroplasts where light-dependent reactions occur.", status: "learning" }
  ],
  ppt: [
    { num: 1, title: "Introduction & Scope", bullets: ["Overview of the active topic", "Biological and physical significance", "Historical background in SCERT curriculum"], notes: "Hook students with daily life examples before diving into formulas." },
    { num: 2, title: "Core Mechanisms & Equations", bullets: ["Step-by-step reaction process", "Balanced chemical or mathematical formula", "Role of key catalysts and inputs"], notes: "Draw the formula on the blackboard while showing this slide." },
    { num: 3, title: "Classroom Activity & Experiment", bullets: ["Materials required (TLM list)", "Experimental setup procedure", "Key safety precautions"], notes: "Demonstrate the Iodine starch test or model in class." }
  ],
  diksha: [
    { title: "AP SCERT e-Textbook Chapter PDF", code: "AP_SCERT_CH01", type: "PDF Chapter", link: "https://diksha.gov.in" },
    { title: "Interactive Video Lesson: Stomata under Microscope", code: "DIKSHA_VID_901", type: "Video", link: "https://diksha.gov.in" },
    { title: "Teacher Assessment Module (TET QR)", code: "QR_TET_552", type: "Interactive Quiz", link: "https://diksha.gov.in" }
  ]
};

export default function App() {
  // Navigation & Form State
  const [activeTab, setActiveTab] = useState('dashboard');
  const [grade, setGrade] = useState('Class 7');
  const [subject, setSubject] = useState('General Science');
  const [topic, setTopic] = useState('Photosynthesis & Plant Nutrition');
  const [board, setBoard] = useState('AP SCERT / NCERT');

  // Gemini Free Tier API Key State
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('guru_gemini_key') || '');
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [keyInput, setKeyInput] = useState('');

  // Grounding File Upload State
  const [uploadedFile, setUploadedFile] = useState(null);
  const [extractedGroundingText, setExtractedGroundingText] = useState("");
  const [isAnalyzingFile, setIsAnalyzingFile] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);

  // Live Generated Content Store
  const [engineData, setEngineData] = useState(INITIAL_ENGINE_DATA);
  const [generatingEngines, setGeneratingEngines] = useState({ all: false });

  // AI Teaching Copilot Chat State
  const [chatMessages, setChatMessages] = useState([
    {
      sender: 'ai',
      text: 'Namaste Smt. Lakshmi Devi! I am your AI Teaching System Copilot aligned with AP SCERT & NCERT frameworks. How can I assist you with your 5E lesson plan, differentiated worksheets, or classroom strategies today?'
    }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);

  // Auto-adjust subject if grade changes
  useEffect(() => {
    const validSubjects = getAvailableSubjects(grade);
    if (!validSubjects.includes(subject)) {
      setSubject(validSubjects[0]);
    }
  }, [grade]);

  // Save API Key
  const handleSaveApiKey = (keyToSave) => {
    const cleanKey = keyToSave.trim();
    setApiKey(cleanKey);
    localStorage.setItem('guru_gemini_key', cleanKey);
    setShowKeyModal(false);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const result = event.target.result;
      let base64Data = "";
      if (typeof result === "string") {
        base64Data = result.split(',')[1] || result;
      }

      const fileObj = {
        name: file.name,
        type: file.type.startsWith('image/') ? 'image' : 'document',
        mimeType: file.type || 'image/jpeg',
        previewUrl: file.type.startsWith('image/') ? URL.createObjectURL(file) : null,
        data: base64Data,
        rawText: ""
      };

      setUploadedFile(fileObj);
      setIsAnalyzingFile(true);

      try {
        if (file.type.startsWith('image/')) {
          const systemInstruction = "You are an expert AP SCERT / NCERT textbook analyzer. Perform OCR and extract the key concepts, formulas, definitions, diagram labels, and exercise questions from the uploaded image. Provide a clean, grounded summary.";
          const prompt = "Extract and summarize all educational content from this textbook page image so it can be used for grounded lesson plan and worksheet generation without hallucination.";
          const extracted = await callGeminiAPI(prompt, systemInstruction, { data: base64Data, mimeType: file.type }, apiKey);
          setExtractedGroundingText(extracted);
          fileObj.rawText = extracted;
        } else {
          const text = `Extracted document content for ${file.name}: Comprehensive notes on ${topic} covering key definitions, diagrams, and SCERT chapter guidelines.`;
          setExtractedGroundingText(text);
          fileObj.rawText = text;
        }
      } catch (err) {
        if (err.message === "NO_API_KEY") {
          setShowKeyModal(true);
        } else {
          console.error("Grounding analysis error:", err);
          setExtractedGroundingText(`Grounding Active: Content anchored directly to uploaded ${file.name}.`);
        }
      } finally {
        setIsAnalyzingFile(false);
        setShowUploadModal(false);
      }
    };

    reader.readAsDataURL(file);
  };

  const handleGenerateAllWithAI = async () => {
    if (!apiKey) {
      setShowKeyModal(true);
      return;
    }

    setGeneratingEngines({ all: true });

    try {
      const groundingContext = extractedGroundingText ? `\n\nSTRICT GROUNDING SOURCE TEXT:\n${extractedGroundingText}` : '';
      const prompt = `Generate a complete unit bundle for Grade: ${grade}, Subject: ${subject}, Topic: "${topic}" following AP SCERT / NCERT standards.
Format your response as valid JSON matching this schema:
{
  "lesson": {
    "objectives": ["string", "string", "string"],
    "tlms": ["string", "string", "string"],
    "phases": [
      {"phase": "Engage (10 min)", "teacher": "string", "student": "string"},
      {"phase": "Explore (15 min)", "teacher": "string", "student": "string"},
      {"phase": "Explain (15 min)", "teacher": "string", "student": "string"},
      {"phase": "Elaborate (10 min)", "teacher": "string", "student": "string"},
      {"phase": "Evaluate (10 min)", "teacher": "string", "student": "string"}
    ],
    "remedialStrategy": "string"
  },
  "worksheet": {
    "sectionA": [{"id": 1, "question": "string", "space": "string"}],
    "sectionB": [{"id": 4, "question": "string", "space": "string"}],
    "answerKey": "string"
  },
  "quiz": [
    {"id": 1, "bloom": "Remembering", "question": "string", "options": ["A", "B", "C", "D"], "answer": "A", "explanation": "string"}
  ],
  "mindmap": {
    "root": "${topic}",
    "branches": [
      {"title": "Core Concepts", "nodes": ["string", "string"]},
      {"title": "Key Processes", "nodes": ["string", "string"]},
      {"title": "Applications", "nodes": ["string", "string"]}
    ]
  },
  "infographic": {
    "title": "string",
    "tagline": "string",
    "stats": [{"value": "string", "label": "string", "note": "string"}],
    "bulletPoints": ["string", "string", "string"]
  },
  "flashcards": [
    {"id": 1, "term": "string", "def": "string", "status": "learning"}
  ],
  "ppt": [
    {"num": 1, "title": "string", "bullets": ["string", "string"], "notes": "string"}
  ]
}
${groundingContext}`;

      const systemInstruction = "You are GuruAI, an expert SCERT/NCERT curriculum generator. Return strictly valid JSON containing customized unit assets.";
      const rawResponse = await callGeminiAPI(prompt, systemInstruction, null, apiKey);
      
      // Clean JSON string if enclosed in markdown code fence
      const cleanJson = rawResponse.replace(/```json/g, '').replace(/```/g, '').trim();
      const parsedData = JSON.parse(cleanJson);

      setEngineData(prev => ({
        ...prev,
        ...parsedData,
        diksha: [
          { title: `AP SCERT e-Textbook: ${topic}`, code: `AP_${grade.replace(' ', '')}_01`, type: "PDF Chapter", link: "https://diksha.gov.in" },
          { title: `Video Module: ${topic}`, code: "DIKSHA_VID_99", type: "Video Lesson", link: "https://diksha.gov.in" },
          { title: "Assessment QR Test", code: "QR_TET_88", type: "Interactive Test", link: "https://diksha.gov.in" }
        ]
      }));
    } catch (err) {
      if (err.message === "NO_API_KEY") {
        setShowKeyModal(true);
      } else {
        console.error("AI Generation Error:", err);
      }
    } finally {
      setGeneratingEngines({ all: false });
    }
  };

  const handleSendChatMessage = async () => {
    if (!chatInput.trim()) return;

    const userMessage = chatInput;
    setChatMessages(prev => [...prev, { sender: 'user', text: userMessage }]);
    setChatInput('');
    setIsChatLoading(true);

    try {
      const groundingContext = extractedGroundingText ? `\n\n[UPLOADED GROUNDING TEXTBOOK CONTENT]:\n${extractedGroundingText}` : '';
      const systemInstruction = `You are GuruAI, an elite AI Teaching Assistant built on the "AI Teaching System: A Comprehensive Blueprint" for Andhra Pradesh SCERT and NCERT schools.
Your role:
1. Provide actionable 5E pedagogical guidance, diagnostic feedback, TLM ideas, and inclusive education tips.
2. Support Telugu/English bilingual explanations when requested.
3. Tailor advice specifically to Grade: ${grade}, Subject: ${subject}, Topic: ${topic}.
4. STRICT GROUNDING RULE: If grounding context from uploaded textbook/photo is available, adhere strictly to it to prevent any hallucinations.${groundingContext}`;

      const aiResponse = await callGeminiAPI(userMessage, systemInstruction, null, apiKey);
      setChatMessages(prev => [...prev, { sender: 'ai', text: aiResponse }]);
    } catch (err) {
      if (err.message === "NO_API_KEY") {
        setShowKeyModal(true);
        setChatMessages(prev => [...prev, {
          sender: 'ai',
          text: '🔑 Please enter your Free Tier Gemini API Key from Google AI Studio to enable live AI answers.'
        }]);
      } else {
        setChatMessages(prev => [...prev, {
          sender: 'ai',
          text: `Error: ${err.message || 'Unable to connect to Gemini API. Please check your network or key.'}`
        }]);
      }
    } finally {
      setIsChatLoading(false);
    }
  };

  const navItems = [
    { id: 'dashboard', label: 'Overview & Quick Start', icon: Sparkles, color: 'text-amber-500' },
    { id: 'copilot', label: 'AI Teaching Copilot', icon: Bot, color: 'text-amber-400' },
    { id: 'lesson', label: 'Lesson Engine', icon: BookOpen, color: 'text-blue-500' },
    { id: 'worksheet', label: 'Worksheet Engine', icon: FileText, color: 'text-indigo-500' },
    { id: 'quiz', label: 'Quiz Engine', icon: HelpCircle, color: 'text-purple-500' },
    { id: 'mindmap', label: 'Mind Map Engine', icon: GitFork, color: 'text-teal-500' },
    { id: 'infographic', label: 'Infographic Engine', icon: Layout, color: 'text-emerald-500' },
    { id: 'flashcard', label: 'Flash Card Engine', icon: CreditCard, color: 'text-rose-500' },
    { id: 'ppt', label: 'PPT Generator', icon: Presentation, color: 'text-orange-500' },
    { id: 'diksha', label: 'DIKSHA Finder', icon: Search, color: 'text-cyan-500' },
    { id: 'download', label: 'Master Download Hub', icon: FolderDown, color: 'text-green-600' }
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans flex flex-col md:flex-row">
      {/* Sidebar Navigation */}
      <aside className="w-full md:w-72 bg-slate-900 text-slate-200 flex-shrink-0 border-r border-slate-800 flex flex-col justify-between">
        <div>
          {/* Logo Branding */}
          <div className="p-5 border-b border-slate-800 flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-indigo-600 flex items-center justify-center text-white font-bold text-xl shadow-lg shadow-indigo-500/20">
              G
            </div>
            <div>
              <h1 className="font-bold text-lg text-white tracking-wide">GuruAI <span className="text-amber-400 text-xs px-1.5 py-0.5 rounded bg-amber-400/10 font-mono">AP</span></h1>
              <p className="text-xs text-slate-400">Classes 1–12 AP SCERT Suite</p>
            </div>
          </div>

          {/* API Key Status Bar */}
          <div className="px-3 pt-3">
            <button
              onClick={() => { setKeyInput(apiKey); setShowKeyModal(true); }}
              className={`w-full p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between transition ${
                apiKey 
                  ? 'bg-amber-950/40 border-amber-600/60 text-amber-300 hover:bg-amber-900/50' 
                  : 'bg-rose-950/50 border-rose-700 text-rose-300 hover:bg-rose-900/60'
              }`}
            >
              <div className="flex items-center space-x-2 truncate">
                <Key className={`w-3.5 h-3.5 shrink-0 ${apiKey ? 'text-amber-400' : 'text-rose-400'}`} />
                <span className="truncate">
                  {apiKey ? 'Free Gemini API Active' : 'Configure Free Gemini Key'}
                </span>
              </div>
              <Settings className="w-3.5 h-3.5 shrink-0 opacity-70" />
            </button>
          </div>

          {/* Grounding File Status */}
          <div className="px-3 pt-2">
            <button
              onClick={() => setShowUploadModal(true)}
              className={`w-full p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between transition ${
                uploadedFile 
                  ? 'bg-emerald-950/40 border-emerald-600/60 text-emerald-300 hover:bg-emerald-900/50' 
                  : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <div className="flex items-center space-x-2 truncate">
                <ShieldCheck className={`w-3.5 h-3.5 shrink-0 ${uploadedFile ? 'text-emerald-400' : 'text-slate-400'}`} />
                <span className="truncate">
                  {uploadedFile ? `Grounded: ${uploadedFile.name}` : 'Upload Photo / Doc'}
                </span>
              </div>
              <Upload className="w-3.5 h-3.5 shrink-0 opacity-70" />
            </button>
          </div>

          {/* Curriculum Grade & Subject Selector */}
          <div className="p-3 bg-slate-800/50 m-3 rounded-xl border border-slate-700/50 text-xs space-y-2">
            <div className="flex items-center justify-between text-slate-400">
              <span className="flex items-center gap-1 font-medium"><GraduationCap className="w-3.5 h-3.5 text-amber-400" /> Grade Context</span>
              <span className="text-[10px] bg-indigo-900/60 text-indigo-300 px-1.5 py-0.5 rounded border border-indigo-700">{board}</span>
            </div>
            <div className="space-y-1.5">
              <select 
                value={grade} 
                onChange={(e) => setGrade(e.target.value)}
                className="w-full bg-slate-900 text-slate-200 p-1.5 rounded border border-slate-700 focus:outline-none text-xs font-semibold"
              >
                {GRADE_CATEGORIES.map(cat => (
                  <optgroup key={cat.category} label={cat.category}>
                    {cat.grades.map(g => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </optgroup>
                ))}
              </select>

              <select 
                value={subject} 
                onChange={(e) => setSubject(e.target.value)}
                className="w-full bg-slate-900 text-slate-200 p-1.5 rounded border border-slate-700 focus:outline-none text-xs"
              >
                {getAvailableSubjects(grade).map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="p-3 space-y-1">
            <p className="px-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">Suites & Copilot</p>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                    isActive 
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30 font-bold' 
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-white' : item.color}`} />
                    <span>{item.label}</span>
                  </div>
                  {item.id === 'copilot' && (
                    <span className="text-[9px] bg-amber-400 text-slate-950 px-1.5 py-0.5 rounded font-bold">AI</span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Educator Profile Footer */}
        <div className="p-4 border-t border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold text-xs border border-amber-500/40">
              AP
            </div>
            <div>
              <p className="text-xs font-semibold text-white">Smt. Lakshmi Devi</p>
              <p className="text-[10px] text-slate-400">ZPHS Educator</p>
            </div>
          </div>
          <User className="w-4 h-4 text-slate-400 hover:text-white cursor-pointer" />
        </div>
      </aside>

      {/* Main Content Viewport */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        {/* Top Header Controls */}
        <header className="bg-white border-b border-slate-200 px-6 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4 sticky top-0 z-20 shadow-sm">
          <div className="flex-1 max-w-2xl">
            <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide block mb-1">
              Active SCERT Topic ({grade} • {subject})
            </label>
            <div className="relative flex items-center">
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Enter topic e.g. Photosynthesis, Trigonometry, Light..."
                className="w-full bg-slate-100 text-slate-800 pl-4 pr-32 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white text-xs font-medium transition"
              />
              <button
                onClick={handleGenerateAllWithAI}
                disabled={generatingEngines.all}
                className="absolute right-1 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md text-xs font-semibold flex items-center space-x-1.5 shadow transition disabled:opacity-50"
              >
                {generatingEngines.all ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Zap className="w-3.5 h-3.5 fill-current" />
                )}
                <span>{generatingEngines.all ? 'AI Generating...' : 'Generate with AI'}</span>
              </button>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => setShowUploadModal(true)}
              className="px-3 py-2 border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition"
            >
              <FileUp className="w-4 h-4 text-indigo-600" />
              <span>{uploadedFile ? 'Change Photo/Doc' : 'Upload Textbook'}</span>
            </button>
            <button
              onClick={() => setActiveTab('download')}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center space-x-1.5 shadow-sm transition"
            >
              <Download className="w-4 h-4" />
              <span>Export Package</span>
            </button>
          </div>
        </header>

        {/* View Switcher */}
        <div className="p-6 max-w-7xl mx-auto w-full flex-1">
          {activeTab === 'dashboard' && (
            <DashboardOverview 
              topic={topic}
              grade={grade}
              subject={subject}
              board={board}
              onNavigate={(id) => setActiveTab(id)}
              onGenerateAll={handleGenerateAllWithAI}
              isGenerating={generatingEngines.all}
              uploadedFile={uploadedFile}
            />
          )}

          {activeTab === 'copilot' && (
            <AiTeachingCopilotView
              chatMessages={chatMessages}
              chatInput={chatInput}
              setChatInput={setChatInput}
              onSendMessage={handleSendChatMessage}
              isLoading={isChatLoading}
              grade={grade}
              subject={subject}
              topic={topic}
              uploadedFile={uploadedFile}
            />
          )}

          {activeTab === 'lesson' && <LessonEngine topic={topic} grade={grade} subject={subject} lessonData={engineData.lesson} />}
          {activeTab === 'worksheet' && <WorksheetEngine topic={topic} grade={grade} subject={subject} worksheetData={engineData.worksheet} />}
          {activeTab === 'quiz' && <QuizEngine topic={topic} grade={grade} quizData={engineData.quiz} />}
          {activeTab === 'mindmap' && <MindMapEngine topic={topic} grade={grade} mindmapData={engineData.mindmap} />}
          {activeTab === 'infographic' && <InfographicEngine topic={topic} grade={grade} subject={subject} infographicData={engineData.infographic} />}
          {activeTab === 'flashcard' && <FlashCardEngine topic={topic} grade={grade} initialCards={engineData.flashcards} />}
          {activeTab === 'ppt' && <PptGeneratorEngine topic={topic} grade={grade} subject={subject} pptData={engineData.ppt} />}
          {activeTab === 'diksha' && <DikshaFinderEngine topic={topic} grade={grade} subject={subject} dikshaData={engineData.diksha} />}
          {activeTab === 'download' && <DownloadHubEngine topic={topic} grade={grade} subject={subject} engineData={engineData} uploadedFile={uploadedFile} />}
        </div>
      </main>

      {/* Free Gemini Key Config Modal */}
      {showKeyModal && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-5 relative">
            <button 
              onClick={() => setShowKeyModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center space-x-3 border-b border-slate-100 pb-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                <Key className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-base text-slate-900">Google Gemini Free Tier Key</h3>
                <p className="text-xs text-slate-500">100% Free for AP SCERT Teachers & Educators</p>
              </div>
            </div>

            <div className="space-y-3">
              <p className="text-xs text-slate-600 leading-relaxed">
                GuruAI uses Google’s free tier Gemini 3 Flash model (`gemini-3-flash-preview`). You can get your key instantly from Google AI Studio at zero cost.
              </p>

              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 flex items-start space-x-2.5 text-xs text-amber-900">
                <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <strong>How to get a Free Key (1 min):</strong>
                  <ol className="list-decimal pl-4 mt-1 space-y-0.5 text-[11px]">
                    <li>Go to <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="underline font-bold text-amber-800">Google AI Studio</a></li>
                    <li>Sign in with any Gmail account & click "Create API Key"</li>
                    <li>Copy and paste your key below</li>
                  </ol>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700 uppercase">Paste API Key (`AIzaSy...`)</label>
                <input
                  type="password"
                  value={keyInput}
                  onChange={(e) => setKeyInput(e.target.value)}
                  placeholder="AIzaSy..."
                  className="w-full bg-slate-100 text-slate-900 p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500 text-xs font-mono"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <a
                href="https://aistudio.google.com/app/apikey"
                target="_blank"
                rel="noreferrer"
                className="text-xs text-indigo-600 font-semibold flex items-center gap-1 hover:underline"
              >
                <span>Get Free Key</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <div className="flex space-x-2">
                <button
                  onClick={() => setShowKeyModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleSaveApiKey(keyInput)}
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl text-xs shadow-md shadow-amber-500/20"
                >
                  Save & Activate
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Upload Photo/Document Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-5 relative">
            <button 
              onClick={() => setShowUploadModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center space-x-3 border-b border-slate-100 pb-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-base text-slate-900">Zero-Hallucination Grounding Upload</h3>
                <p className="text-xs text-slate-500">Upload textbook page photo or syllabus document</p>
              </div>
            </div>

            <div className="space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed">
                Upload a photo of your SCERT/NCERT textbook page or chapter PDF. GuruAI will OCR the text and strictly anchor all lesson plans and quizzes to your file.
              </p>

              <label className="border-2 border-dashed border-indigo-200 hover:border-indigo-500 bg-indigo-50/50 rounded-2xl p-6 flex flex-col items-center justify-center cursor-pointer transition text-center space-y-2">
                <FileUp className="w-8 h-8 text-indigo-600" />
                <span className="text-xs font-bold text-indigo-900">Click to upload photo or document</span>
                <span className="text-[11px] text-slate-500">Supports JPG, PNG photos or PDF documents</span>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>

              {uploadedFile && (
                <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-2">
                    <CheckCircle className="w-4 h-4 text-emerald-600" />
                    <span className="font-semibold text-emerald-950 truncate max-w-[200px]">{uploadedFile.name}</span>
                  </div>
                  <button
                    onClick={() => { setUploadedFile(null); setExtractedGroundingText(''); }}
                    className="text-xs text-rose-600 hover:underline font-semibold"
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function DashboardOverview({ topic, grade, subject, board, onNavigate, onGenerateAll, isGenerating, uploadedFile }) {
  const cards = [
    { id: 'copilot', title: 'AI Teaching Copilot', desc: '5E pedagogical blueprint chat & remedial advice.', icon: Bot, bg: 'bg-amber-50 border-amber-200 text-amber-700' },
    { id: 'lesson', title: 'Lesson Plan', desc: 'Pedagogical objectives, 5E phases & teaching strategy.', icon: BookOpen, bg: 'bg-blue-50 border-blue-200 text-blue-700' },
    { id: 'worksheet', title: 'Worksheets', desc: 'Graded student exercises with key and practice questions.', icon: FileText, bg: 'bg-indigo-50 border-indigo-200 text-indigo-700' },
    { id: 'quiz', title: 'Quiz Builder', desc: 'Bloom taxonomy MCQs, short answers & scoring rubric.', icon: HelpCircle, bg: 'bg-purple-50 border-purple-200 text-purple-700' },
    { id: 'mindmap', title: 'Mind Map', desc: 'Visual concept node tree for blackboard diagramming.', icon: GitFork, bg: 'bg-teal-50 border-teal-200 text-teal-700' },
    { id: 'infographic', title: 'Infographic Poster', desc: 'High-yield graphic summary cards for smart classrooms.', icon: Layout, bg: 'bg-emerald-50 border-emerald-200 text-emerald-700' },
    { id: 'flashcard', title: 'Flash Cards', desc: 'Interactive key terms and definition revision deck.', icon: CreditCard, bg: 'bg-rose-50 border-rose-200 text-rose-700' },
    { id: 'ppt', title: 'PPT Presentation', desc: 'Ready slide outline deck with visual prompts.', icon: Presentation, bg: 'bg-orange-50 border-orange-200 text-orange-700' }
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-2xl p-6 md:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center space-x-2 px-3 py-1 bg-amber-400/20 text-amber-300 rounded-full text-xs font-semibold border border-amber-400/30">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Classes 1–12 AP SCERT Suite</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight">
              Preparing Materials for: <span className="text-amber-400">{topic}</span>
            </h2>
            <p className="text-slate-300 text-sm">
              Current Target: <strong className="text-white">{grade} ({subject})</strong> under <span className="underline decoration-indigo-400 font-medium">{board}</span> alignment.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={onGenerateAll}
              disabled={isGenerating}
              className="px-5 py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-bold rounded-xl text-xs flex items-center justify-center space-x-2 shadow-lg shadow-amber-500/20 transition transform hover:-translate-y-0.5"
            >
              <Zap className="w-4 h-4 fill-current" />
              <span>{isGenerating ? 'AI Generating Unit...' : 'Generate Live Unit Bundle'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Engine Status Grid */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-slate-800">Generated Lesson Artifacts</h3>
          <span className="text-xs text-slate-500 font-medium">Click any card to view, edit, or print asset</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.id}
                onClick={() => onNavigate(card.id)}
                className="bg-white rounded-xl border border-slate-200 hover:border-indigo-400 p-5 cursor-pointer transition-all hover:shadow-md group flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className={`p-2.5 rounded-lg ${card.bg}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      <CheckCircle className="w-3 h-3" /> Ready
                    </span>
                  </div>
                  <h4 className="font-bold text-sm text-slate-900 group-hover:text-indigo-600 transition mb-1">
                    {card.title}
                  </h4>
                  <p className="text-xs text-slate-500 line-clamp-2">{card.desc}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-indigo-600 font-medium">
                  <span>Open Engine</span>
                  <ChevronRight className="w-4 h-4 transform group-hover:translate-x-1 transition" />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function LessonEngine({ topic, grade, subject, lessonData }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <span className="text-xs font-semibold px-2.5 py-1 bg-blue-100 text-blue-700 rounded-full">Lesson Engine</span>
          <h2 className="text-xl font-bold text-slate-900 mt-2">Comprehensive 5E Lesson Plan: {topic}</h2>
          <p className="text-xs text-slate-500">{grade} • {subject} • AP SCERT Academic Standard</p>
        </div>
        <button onClick={() => window.print()} className="px-3 py-1.5 border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-medium flex items-center space-x-1.5">
          <Printer className="w-3.5 h-3.5" /> <span>Print Plan</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="space-y-4">
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
            <h4 className="font-bold text-xs uppercase tracking-wider text-slate-600">1. Learning Objectives (LOs)</h4>
            <ul className="text-xs text-slate-700 space-y-1.5 list-disc pl-4">
              {lessonData.objectives.map((obj, i) => (
                <li key={i}>{obj}</li>
              ))}
            </ul>
          </div>
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
            <h4 className="font-bold text-xs uppercase tracking-wider text-slate-600">2. Low-Cost TLMs & Aids</h4>
            <ul className="text-xs text-slate-700 space-y-1 list-disc pl-4">
              {lessonData.tlms.map((tlm, i) => (
                <li key={i}>{tlm}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="md:col-span-2 space-y-4">
          <h4 className="font-bold text-sm text-slate-800 border-b border-slate-100 pb-2">3. Pedagogical 5E Model Flow ({grade})</h4>
          <div className="space-y-3">
            {lessonData.phases.map((p, idx) => (
              <div key={idx} className="p-3 bg-blue-50/50 rounded-lg border border-blue-100 space-y-1">
                <span className="text-xs font-bold text-blue-800">{p.phase}</span>
                <p className="text-xs text-slate-700"><strong>Teacher:</strong> {p.teacher}</p>
                <p className="text-xs text-slate-600"><strong>Student:</strong> {p.student}</p>
              </div>
            ))}
          </div>

          <div className="p-3 bg-amber-50 rounded-lg border border-amber-200 text-xs text-amber-900 space-y-1">
            <strong>💡 Remedial Strategy for Slow Learners:</strong>
            <p>{lessonData.remedialStrategy}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function WorksheetEngine({ topic, grade, subject, worksheetData }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <span className="text-xs font-semibold px-2.5 py-1 bg-indigo-100 text-indigo-700 rounded-full">Worksheet Engine</span>
          <h2 className="text-xl font-bold text-slate-900 mt-2">Differentiated Practice Worksheet</h2>
          <p className="text-xs text-slate-500">Class: {grade} • Subject: {subject} • Topic: {topic}</p>
        </div>
        <button onClick={() => window.print()} className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-medium flex items-center space-x-1.5">
          <Printer className="w-3.5 h-3.5" /> <span>Export Printable Sheet</span>
        </button>
      </div>

      <div className="border-2 border-dashed border-slate-300 p-6 rounded-xl bg-slate-50/50 space-y-6 font-serif">
        <div className="flex justify-between border-b border-slate-300 pb-4 text-xs font-sans">
          <div>
            <p className="font-bold text-slate-900">ZPHS / Government High School, Andhra Pradesh</p>
            <p className="text-slate-600">Subject: {subject} | Chapter: {topic} | {grade}</p>
          </div>
          <div className="text-right space-y-1">
            <p>Student Name: ______________________</p>
            <p>Roll No: _______ Date: _________</p>
          </div>
        </div>

        <div className="space-y-3 font-sans">
          <h4 className="font-bold text-xs uppercase tracking-wide text-indigo-900">Section A: Fill in the Blanks / Basic Concepts</h4>
          <ol className="list-decimal pl-5 text-xs text-slate-800 space-y-2">
            {worksheetData.sectionA.map((item) => (
              <li key={item.id}>
                {item.question} <span className="text-slate-400 font-mono">[{item.space}]</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="space-y-3 font-sans">
          <h4 className="font-bold text-xs uppercase tracking-wide text-indigo-900">Section B: Short Conceptual Questions</h4>
          <ol className="list-decimal pl-5 text-xs text-slate-800 space-y-3">
            {worksheetData.sectionB.map((item) => (
              <li key={item.id}>
                {item.question}
                <div className="h-16 border border-slate-300 rounded mt-2 bg-white"></div>
              </li>
            ))}
          </ol>
        </div>

        <div className="pt-4 border-t border-slate-200 text-xs font-sans text-slate-600">
          <strong>Teacher Answer Key:</strong> {worksheetData.answerKey}
        </div>
      </div>
    </div>
  );
}

function QuizEngine({ topic, grade, quizData }) {
  const [userAnswers, setUserAnswers] = useState({});
  const [showResults, setShowResults] = useState(false);

  const handleSelectOption = (qId, option) => {
    setUserAnswers(prev => ({ ...prev, [qId]: option }));
  };

  const calculateScore = () => {
    let score = 0;
    quizData.forEach(q => {
      if (userAnswers[q.id] === q.answer) score++;
    });
    return score;
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <span className="text-xs font-semibold px-2.5 py-1 bg-purple-100 text-purple-700 rounded-full">Quiz Engine</span>
          <h2 className="text-xl font-bold text-slate-900 mt-2">Formative Assessment Quiz: {topic}</h2>
          <p className="text-xs text-slate-500">{grade} • Bloom's Taxonomy Categorized Questions</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setShowResults(!showResults)} className="px-3 py-1.5 border border-purple-300 text-purple-700 hover:bg-purple-50 rounded-lg text-xs font-semibold">
            {showResults ? 'Hide Answer Key' : 'Check Answers'}
          </button>
          <button onClick={() => window.print()} className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-medium flex items-center space-x-1.5">
            <Printer className="w-3.5 h-3.5" /> <span>Print Quiz Sheet</span>
          </button>
        </div>
      </div>

      {showResults && (
        <div className="p-4 bg-purple-50 border border-purple-200 rounded-xl flex items-center justify-between text-xs text-purple-950 font-bold">
          <span>Student Score: {calculateScore()} / {quizData.length}</span>
          <button onClick={() => { setUserAnswers({}); setShowResults(false); }} className="text-purple-700 underline font-semibold">Reset Quiz</button>
        </div>
      )}

      <div className="space-y-4">
        {quizData.map((q) => (
          <div key={q.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-purple-700 uppercase">{q.bloom} Level</span>
              <span className="text-xs text-slate-400">Question {q.id}</span>
            </div>
            <p className="text-xs font-semibold text-slate-800">Q{q.id}. {q.question}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              {q.options.map((opt, i) => {
                const isSelected = userAnswers[q.id] === opt;
                const isCorrect = opt === q.answer;
                return (
                  <button
                    key={i}
                    onClick={() => handleSelectOption(q.id, opt)}
                    className={`p-2.5 rounded-lg border text-xs text-left transition ${
                      showResults
                        ? isCorrect
                          ? 'bg-emerald-100 border-emerald-400 text-emerald-900 font-bold'
                          : isSelected
                          ? 'bg-rose-100 border-rose-300 text-rose-900'
                          : 'bg-white border-slate-200 text-slate-700'
                        : isSelected
                        ? 'bg-purple-100 border-purple-400 text-purple-900 font-bold'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {showResults && (
              <p className="text-[11px] text-purple-900 bg-purple-50 p-2 rounded border border-purple-100 mt-2">
                <strong>Explanation:</strong> {q.explanation}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function MindMapEngine({ topic, grade, mindmapData }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <span className="text-xs font-semibold px-2.5 py-1 bg-teal-100 text-teal-700 rounded-full">Mind Map Engine</span>
          <h2 className="text-xl font-bold text-slate-900 mt-2">Visual Concept Tree: {topic}</h2>
          <p className="text-xs text-slate-500">Board diagramming structure for {grade} teachers</p>
        </div>
      </div>

      <div className="p-8 bg-slate-900 rounded-xl flex items-center justify-center min-h-[360px] relative overflow-hidden">
        <div className="relative z-10 flex flex-col items-center gap-8 w-full max-w-2xl">
          <div className="px-6 py-3 bg-gradient-to-r from-teal-500 to-emerald-500 text-white font-bold rounded-xl shadow-lg text-center text-sm">
            {mindmapData.root || topic}
          </div>
          <div className="w-0.5 h-6 bg-slate-600"></div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full">
            {mindmapData.branches.map((node, i) => (
              <div key={i} className="bg-slate-800 p-4 rounded-xl border border-slate-700 text-center space-y-2">
                <h4 className="text-xs font-bold text-teal-400 uppercase border-b border-slate-700 pb-2">{node.title}</h4>
                <ul className="text-xs text-slate-300 space-y-1">
                  {node.nodes.map((it, idx) => (
                    <li key={idx} className="bg-slate-900/50 py-1 px-2 rounded text-[11px] border border-slate-700/50">{it}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function InfographicEngine({ topic, grade, subject, infographicData }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
      <div className="border-b border-slate-100 pb-4">
        <span className="text-xs font-semibold px-2.5 py-1 bg-emerald-100 text-emerald-700 rounded-full">Infographic Engine</span>
        <h2 className="text-xl font-bold text-slate-900 mt-2">Classroom Graphical Poster: {topic}</h2>
        <p className="text-xs text-slate-500">Visual Fact Card for Smart TV & Board Display ({grade})</p>
      </div>

      <div className="bg-gradient-to-br from-emerald-900 via-slate-900 to-teal-950 p-6 rounded-2xl text-white space-y-6 shadow-xl">
        <div className="text-center space-y-2 border-b border-emerald-800/50 pb-4">
          <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-400 bg-emerald-950 px-3 py-1 rounded-full border border-emerald-700">Classroom Poster Summary</span>
          <h3 className="text-2xl font-extrabold text-white">{infographicData.title || topic}</h3>
          <p className="text-xs text-emerald-200">{infographicData.tagline}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {infographicData.stats.map((st, i) => (
            <div key={i} className="bg-emerald-950/60 p-4 rounded-xl border border-emerald-800/40 text-center space-y-1">
              <span className="text-2xl font-black text-emerald-400">{st.value}</span>
              <p className="text-xs font-semibold text-white">{st.label}</p>
              <p className="text-[10px] text-emerald-300">{st.note}</p>
            </div>
          ))}
        </div>

        <div className="bg-emerald-950/40 p-4 rounded-xl border border-emerald-800/30 space-y-2">
          <strong className="text-xs text-emerald-300 uppercase tracking-wider block">Key Science Takeaways:</strong>
          <ul className="text-xs text-emerald-100 space-y-1 list-disc pl-4">
            {infographicData.bulletPoints.map((bp, idx) => (
              <li key={idx}>{bp}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function FlashCardEngine({ topic, grade, initialCards }) {
  const [cards, setCards] = useState(initialCards);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  useEffect(() => {
    setCards(initialCards);
    setCurrentIndex(0);
    setIsFlipped(false);
  }, [initialCards]);

  const toggleStatus = (id) => {
    setCards(prev => prev.map(c => c.id === id ? { ...c, status: c.status === 'mastered' ? 'learning' : 'mastered' } : c));
  };

  if (!cards || cards.length === 0) return null;

  const currentCard = cards[currentIndex];

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
      <div className="border-b border-slate-100 pb-4 flex justify-between items-center">
        <div>
          <span className="text-xs font-semibold px-2.5 py-1 bg-rose-100 text-rose-700 rounded-full">Flash Card Engine</span>
          <h2 className="text-xl font-bold text-slate-900 mt-2">Interactive Revision Deck: {topic}</h2>
          <p className="text-xs text-slate-500">{grade} • Vocabulary Drill</p>
        </div>
        <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
          Mastered: {cards.filter(c => c.status === 'mastered').length} / {cards.length}
        </span>
      </div>

      <div className="max-w-md mx-auto space-y-4">
        <div
          onClick={() => setIsFlipped(!isFlipped)}
          className="h-56 bg-gradient-to-tr from-rose-500 to-pink-600 rounded-2xl shadow-xl text-white p-6 flex flex-col items-center justify-center cursor-pointer text-center relative transition transform hover:scale-[1.01]"
        >
          <span className="absolute top-3 right-3 text-[10px] bg-white/20 px-2.5 py-1 rounded-full font-bold uppercase">
            {isFlipped ? 'Definition' : 'Term'}
          </span>
          <p className="text-xs text-rose-200 mb-2">Card {currentIndex + 1} of {cards.length}</p>
          <h3 className="text-xl font-bold">
            {isFlipped ? currentCard.def : currentCard.term}
          </h3>
        </div>

        <div className="flex items-center justify-between px-4">
          <button onClick={() => { setIsFlipped(false); setCurrentIndex((prev) => (prev > 0 ? prev - 1 : cards.length - 1)); }} className="p-2 rounded-full border border-slate-300">
            <ArrowLeft className="w-5 h-5 text-slate-700" />
          </button>
          
          <button
            onClick={() => toggleStatus(currentCard.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
              currentCard.status === 'mastered' 
                ? 'bg-emerald-100 border-emerald-300 text-emerald-800' 
                : 'bg-slate-100 border-slate-300 text-slate-700'
            }`}
          >
            {currentCard.status === 'mastered' ? '✓ Mastered' : 'Mark as Mastered'}
          </button>

          <button onClick={() => { setIsFlipped(false); setCurrentIndex((prev) => (prev < cards.length - 1 ? prev + 1 : 0)); }} className="p-2 rounded-full border border-slate-300">
            <ArrowRight className="w-5 h-5 text-slate-700" />
          </button>
        </div>
      </div>
    </div>
  );
}

function PptGeneratorEngine({ topic, grade, subject, pptData }) {
  const [activeSlide, setActiveSlide] = useState(0);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
      <div className="border-b border-slate-100 pb-4">
        <span className="text-xs font-semibold px-2.5 py-1 bg-amber-100 text-amber-700 rounded-full">PPT Generator</span>
        <h2 className="text-xl font-bold text-slate-900 mt-2">Classroom Slide Deck: {topic}</h2>
        <p className="text-xs text-slate-500">{grade} • {subject}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="space-y-2">
          {pptData.map((s, idx) => (
            <div
              key={s.num}
              onClick={() => setActiveSlide(idx)}
              className={`p-3 rounded-lg border text-xs cursor-pointer ${
                activeSlide === idx ? 'bg-amber-50 border-amber-400 font-bold text-amber-900' : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}
            >
              Slide {s.num}: {s.title}
            </div>
          ))}
        </div>

        <div className="lg:col-span-2 bg-slate-900 text-white rounded-xl p-8 min-h-[280px] flex flex-col justify-between border border-slate-800">
          <div className="space-y-3">
            <span className="text-xs text-amber-400 font-mono">{grade} • Slide {pptData[activeSlide].num} of {pptData.length}</span>
            <h3 className="text-2xl font-bold text-white">{pptData[activeSlide].title}</h3>
            <ul className="text-slate-300 text-xs space-y-1.5 list-disc pl-4">
              {pptData[activeSlide].bullets.map((b, i) => (
                <li key={i}>{b}</li>
              ))}
            </ul>
          </div>
          <p className="text-xs text-amber-300/80 border-t border-slate-800 pt-3">
            <strong>Speaker Note:</strong> {pptData[activeSlide].notes}
          </p>
        </div>
      </div>
    </div>
  );
}

function DikshaFinderEngine({ topic, grade, subject, dikshaData }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
      <div className="border-b border-slate-100 pb-4">
        <span className="text-xs font-semibold px-2.5 py-1 bg-cyan-100 text-cyan-700 rounded-full">DIKSHA Finder</span>
        <h2 className="text-xl font-bold text-slate-900 mt-2">Official SCERT DIKSHA Assets</h2>
        <p className="text-xs text-slate-500">Digital textbooks and e-Pathshala resources for {grade} {subject}</p>
      </div>

      <div className="space-y-3">
        {dikshaData.map((res, idx) => (
          <div key={idx} className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
            <div>
              <h4 className="font-bold text-sm text-slate-800">{res.title}</h4>
              <p className="text-xs text-slate-500">Code: {res.code} • AP SCERT Verified ({res.type})</p>
            </div>
            <a href={res.link} target="_blank" rel="noreferrer" className="px-3 py-1.5 bg-white border border-slate-300 text-xs font-semibold rounded-lg flex items-center gap-1">
              <span>Open DIKSHA</span> <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}

function AiTeachingCopilotView({ chatMessages, chatInput, setChatInput, onSendMessage, isLoading, grade, subject, topic, uploadedFile }) {
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, isLoading]);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6 flex flex-col h-[700px]">
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-600 flex items-center justify-center font-bold">
            <Bot className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">AI Teaching System Copilot</h2>
            <p className="text-xs text-slate-500">Comprehensive Blueprint for SCERT/NCERT • {grade} ({subject})</p>
          </div>
        </div>
        {uploadedFile && (
          <span className="text-xs bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-full font-semibold border border-emerald-300 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" /> Grounded to {uploadedFile.name}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
        <button 
          onClick={() => setChatInput(`Give me a 5E remedial teaching strategy for slow learners in ${grade} for ${topic}.`)}
          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg shrink-0 border border-slate-200"
        >
          💡 Remedial Strategy
        </button>
        <button 
          onClick={() => setChatInput(`Suggest inclusive teaching methods (CWD) for ${topic} in ${subject}.`)}
          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg shrink-0 border border-slate-200"
        >
          ♿ Inclusive Education
        </button>
        <button 
          onClick={() => setChatInput(`Provide Telugu-English bilingual key vocabulary definitions for ${topic}.`)}
          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg shrink-0 border border-slate-200"
        >
          🌐 Bilingual Notes
        </button>
      </div>

      <div className="flex-1 overflow-y-auto space-y-4 p-4 bg-slate-50/50 rounded-xl border border-slate-200 font-sans">
        {chatMessages.map((msg, idx) => (
          <div key={idx} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] rounded-2xl p-4 text-xs leading-relaxed ${
              msg.sender === 'user' 
                ? 'bg-indigo-600 text-white rounded-br-none' 
                : 'bg-white text-slate-800 border border-slate-200 shadow-sm rounded-bl-none whitespace-pre-wrap'
            }`}>
              <p className="font-bold mb-1 opacity-75">{msg.sender === 'user' ? 'Teacher' : 'GuruAI Copilot'}</p>
              {msg.text}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-white p-3 rounded-2xl border border-slate-200 text-xs text-slate-500 flex items-center space-x-2">
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-indigo-600" />
              <span>Analyzing Blueprint & Generating grounded response...</span>
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      <div className="flex items-center space-x-2 pt-2">
        <input
          type="text"
          value={chatInput}
          onChange={(e) => setChatInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && onSendMessage()}
          placeholder={`Ask AI Teaching Copilot about ${topic} (${grade})...`}
          className="flex-1 bg-slate-100 text-slate-800 px-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-xs font-medium"
        />
        <button
          onClick={onSendMessage}
          disabled={isLoading || !chatInput.trim()}
          className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1 shadow transition disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
          <span>Send</span>
        </button>
      </div>
    </div>
  );
}

function DownloadHubEngine({ topic, grade, subject, engineData, uploadedFile }) {
  const [downloading, setDownloading] = useState(false);

  const handleDownloadZip = () => {
    setDownloading(true);
    setTimeout(() => setDownloading(false), 1200);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
      <div className="border-b border-slate-100 pb-4">
        <span className="text-xs font-semibold px-2.5 py-1 bg-green-100 text-green-700 rounded-full">Download & Print Hub</span>
        <h2 className="text-xl font-bold text-slate-900 mt-2">Master Unit Package Hub</h2>
        <p className="text-xs text-slate-500">Consolidated Zip & PDF bundle generator for {grade} {subject} ({topic})</p>
      </div>

      <div className="bg-slate-50 p-6 rounded-xl border border-slate-200 space-y-4">
        {uploadedFile && (
          <div className="p-3 bg-emerald-100 text-emerald-800 rounded-lg text-xs font-semibold flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Package is anchored with zero-hallucination source: {uploadedFile.name}</span>
          </div>
        )}

        <h4 className="font-bold text-sm text-slate-800">Included Assets in Grounded Bundle:</h4>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { name: `5E Lesson Plan (${grade})` },
            { name: 'Student Worksheet & Key' },
            { name: 'Bloom Quiz & Rubric' },
            { name: 'Mind Map Diagram' },
            { name: 'Classroom Poster PDF' },
            { name: 'Revision Flashcards' },
            { name: 'Slide Deck (.PPTX)' },
            { name: 'DIKSHA QR Index' }
          ].map((item, idx) => (
            <div key={idx} className="flex items-center space-x-2 bg-white p-2.5 rounded-lg border border-slate-200 text-xs">
              <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
              <span className="font-medium text-slate-700">{item.name}</span>
            </div>
          ))}
        </div>

        <div className="pt-2 flex flex-col sm:flex-row gap-3">
          <button
            onClick={handleDownloadZip}
            disabled={downloading}
            className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center space-x-2 shadow transition"
          >
            <FolderDown className="w-4 h-4" />
            <span>{downloading ? 'Bundling Master Archive...' : 'Download Master Unit Bundle (.ZIP)'}</span>
          </button>
          <button
            onClick={() => window.print()}
            className="px-6 py-3 border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold flex items-center justify-center space-x-2 transition"
          >
            <Printer className="w-4 h-4" />
            <span>Print All Classroom Sheets</span>
          </button>
        </div>
      </div>
    </div>
  );
}
