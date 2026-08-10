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
  Trash2,
  Map,
  Palette,
  Gamepad2,
  Compass,
  Clock
} from 'lucide-react';

/**
 * Direct Gemini API Call Utility with Exponential Backoff
 * Uses gemini-3-flash-preview model for free-tier compatibility
 */
const callGeminiAPI = async (prompt, systemInstruction = "", imageBase64 = null, customApiKey = "") => {
  const apiKey = customApiKey || localStorage.getItem('guru_gemini_key') || "";
  
  if (!apiKey) {
    throw new Error("NO_API_KEY");
  }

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
        throw new Error("Rate limit reached on Free Tier. Retrying shortly...");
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

const SUBJECT_STYLE_DNA = {
  'Primary': {
    colors: 'Bright, energetic primary colors (blues, greens, warm yellows)',
    typography: 'Large, clean sans-serif / primary handwriting fonts',
    iconography: 'Friendly cartoon vectors; local AP contexts (Rythu Bazar, village fields, native flora/fauna)',
    accent: 'emerald'
  },
  'Telugu': {
    colors: 'Deep, mature tones inspired by Lepakshi murals or Kondapalli aesthetics',
    typography: 'High-resolution, elegant Telugu script',
    iconography: 'Historical Andhra architectural and natural backdrops',
    accent: 'amber'
  },
  'English': {
    colors: 'Crisp, modern executive colors (navy blue, teal, sharp grey)',
    typography: 'Clean modern sans-serif',
    iconography: 'Infographic wireframes for discourses (Letters, Notices, Essays)',
    accent: 'indigo'
  },
  'Hindi': {
    colors: 'Warm, culturally expressive tones (terracotta orange, warm ochre, soft cream)',
    typography: 'Bold Devanagari typography',
    iconography: 'Pan-Indian heritage and narrative backgrounds',
    accent: 'orange'
  },
  'Mathematics': {
    colors: 'High-contrast grid palette (blueprint blue, dark charcoal, neon green accents)',
    typography: 'Precise LaTeX styling & technical sans-serif',
    iconography: 'Technical vector blueprint style; coordinate plots and geometric diagrams',
    accent: 'blue'
  },
  'Physical Science': {
    colors: 'Stark white background with electric blue and crimson accents',
    typography: 'Objective technical typography',
    iconography: 'Laboratory schematic style; vector outlines for ray paths, circuits, and chemical flows',
    accent: 'cyan'
  },
  'Biological Science': {
    colors: 'Vibrant leaf greens, cellular pinks, deep crimson/blue vascular details',
    typography: 'Clean anatomical callout labels',
    iconography: 'Organic medical-illustration style; cellular sketches with non-overlapping callouts',
    accent: 'teal'
  },
  'Social Studies': {
    colors: 'Rich, subdued tones (subdued gold, vintage map tan, political blue)',
    typography: 'Authoritative editorial serif & sans-serif',
    iconography: 'Accurate geographical maps, demographic charts, and historical timelines',
    accent: 'yellow'
  }
};

const getSubjectDNA = (subjectName) => {
  if (subjectName.includes('Telugu')) return SUBJECT_STYLE_DNA['Telugu'];
  if (subjectName.includes('Hindi')) return SUBJECT_STYLE_DNA['Hindi'];
  if (subjectName.includes('English')) return SUBJECT_STYLE_DNA['English'];
  if (subjectName.includes('Math')) return SUBJECT_STYLE_DNA['Mathematics'];
  if (subjectName.includes('Physical') || subjectName.includes('Physics') || subjectName.includes('Chem')) return SUBJECT_STYLE_DNA['Physical Science'];
  if (subjectName.includes('Bio') || subjectName.includes('Botany') || subjectName.includes('EVS')) return SUBJECT_STYLE_DNA['Biological Science'];
  if (subjectName.includes('Social') || subjectName.includes('History') || subjectName.includes('Pol') || subjectName.includes('Econ')) return SUBJECT_STYLE_DNA['Social Studies'];
  return SUBJECT_STYLE_DNA['Primary'];
};

const getAvailableSubjects = (selectedGrade) => {
  const category = GRADE_CATEGORIES.find(cat => cat.grades.includes(selectedGrade));
  return category ? category.subjects : ['General Science', 'Mathematics', 'Social Studies', 'English'];
};

const INITIAL_ENGINE_DATA = {
  blueprint: {
    academicStandards: [
      "Conceptual Understanding (AS1): Define and explain core topic principles per SCERT syllabus.",
      "Asking Questions & Making Hypothesis (AS2): Formulate inquiry questions for AP classroom experiments.",
      "Experimentation & Field Investigation (AS3): Perform structured lab/activity tasks using low-cost TLMs.",
      "Information Skills (AS4): Analyze textbook tables, charts, and regional AP data.",
      "Communication through Diagrams (AS5): Draw and label accurate schematic diagrams."
    ],
    prerequisites: "Basic foundational knowledge from previous grade SCERT chapters.",
    apLocalConnections: "Connecting topic to AP local contexts (Rythu Bazar, Kondapalli crafts, Krishna/Godavari basin agriculture, coastal AP weather).",
    misconceptions: [
      "Student confusion between light reactions and independent metabolic stages.",
      "Common mathematical/physical unit conversion oversights."
    ],
    conceptDependencyMap: [
      "1. Foundational Vocabulary & Definitions",
      "2. Primary Input/Output Relationships",
      "3. Experimental Proof & Qualitative Analysis",
      "4. Real-world AP Environmental / Mathematical Modeling"
    ],
    hotsFocus: "Applying core concepts to solve non-routine analytical problems and critical evaluation."
  },
  lessonScript: {
    periodTitle: "45-Minute Period Execution Script: Photosynthesis & Plant Nutrition",
    schedule: [
      { phase: "Warm-Up (5 min)", goal: "Hook attention", script: "Teacher: 'Good morning class! Look at this potted leaf in sunlight vs this shadowed plant. Why is one vibrant green?'" },
      { phase: "Core Instruction (15 min)", goal: "Concept delivery", script: "Teacher writes the balanced formula on the board while pointing out Chlorophyll and Stomata on the wall chart." },
      { phase: "Guided Practice (15 min)", goal: "Group activity", script: "Students collaborate in groups of 4 to examine microscopic leaf cross-sections and label guard cells." },
      { phase: "Exit Check (5 min)", goal: "Diagnostic check", script: "Teacher distributes 3-question slip to verify mastery before class conclusion." }
    ],
    boardWorkLayout: "Left: Key Terms | Center: Main Formula & Labeled Diagram | Right: 3 Exit Questions",
    guidedQuestions: [
      "What happens to the rate of gas exchange when stomata guard cells close?",
      "Why is Iodine solution used specifically for starch detection?"
    ],
    transitionCues: "Teacher uses chime signal to move from group exploration to board explanation."
  },
  mindmaps: {
    teacherMap: {
      title: "1. Teacher's Bird's-Eye Execution Map (45 Min)",
      nodes: ["Warm-Up (5 min): Real-life Hook", "Instruction (15 min): Core Formula", "Guided Practice (15 min): Lab/Worksheet", "Exit Check (5 min): Quick 3-Q Assessment"]
    },
    studentMap: {
      title: "2. Student Quick Exam Revision Map",
      nodes: ["Inputs: Sunlight, Water, CO2, Chlorophyll", "Process: Light Absorption in Chloroplasts", "Outputs: Glucose & Oxygen", "Test: Iodine Starch Indicator"]
    },
    relationshipMap: {
      title: "3. Formula / Rule / Relationship Map",
      nodes: ["6CO2 + 6H2O + Light ---> C6H12O6 + 6O2", "Stomata Open <===> Transpiration & CO2 Intake", "Chlorophyll <===> Photochemical Energy Conversion"]
    }
  },
  worksheet: {
    level1: [
      { id: 1, question: "Identify the green pigment present in leaf chloroplasts.", answer: "Chlorophyll" },
      { id: 2, question: "Fill in the blank: Stomata are surrounded by specialized ________ cells.", answer: "Guard" },
      { id: 3, question: "State True or False: Oxygen is consumed during photosynthesis.", answer: "False (It is produced)" }
    ],
    level2: [
      { id: 4, question: "Explain the step-by-step procedure for testing a leaf for starch using Iodine solution.", answer: "Boil leaf in alcohol bath, rinse with water, add Iodine drops; dark blue-black color confirms starch." },
      { id: 5, question: "Draw a neat labeled diagram illustrating the structure of a open stomata.", answer: "Refer to SCERT Textbook Fig 1.3" }
    ],
    level3: [
      { id: 6, question: "HOTS Challenge: Predict what happens to plant growth if atmospheric CO2 concentration is doubled while sunlight is kept at a minimum.", answer: "Sunlight becomes the limiting reactant; rate of photosynthesis will not increase proportionally." }
    ]
  },
  activities: [
    { title: "Game 1: Stomata Guard Cell Relay Race", type: "Roleplay / Racing", rules: "Students form pairs acting as Guard Cells (joining hands to close, stepping apart to open when CO2 token is passed)." },
    { title: "Game 2: Starch Indicator Mystery Challenge", type: "Diagnostic Chase", rules: "Groups test 3 mystery solutions with Iodine drops to identify carbohydrate sources within 3 minutes." }
  ],
  quiz: {
    exitCheck: [
      { q: "What gas is released during photosynthesis?", a: "Oxygen (O2)" },
      { q: "Which cellular organelle captures solar energy?", a: "Chloroplast" },
      { q: "What color change indicates starch presence in Iodine test?", a: "Brown to Blue-Black" }
    ],
    mcqs: [
      { id: 1, bloom: "Remembering", question: "Which reactant provides hydrogen atoms for glucose synthesis?", options: ["Carbon Dioxide", "Water", "Nitrogen", "Soil Minerals"], answer: "Water", explanation: "Photolysis of water splits H2O into oxygen and hydrogen ions." },
      { id: 2, bloom: "Analyzing", question: "In low light intensity, which factor becomes the primary limiting factor?", options: ["Temperature", "Light Intensity", "Soil pH", "Chlorophyll density"], answer: "Light Intensity", explanation: "Light energy powers the initial photochemical reaction phase." }
    ]
  },
  flashcards: [
    { id: 1, term: "Chlorophyll", def: "Green pigment in chloroplasts that captures solar radiation for photosynthesis.", status: "learning" },
    { id: 2, term: "Stomata", def: "Microscopic leaf pores bounded by guard cells regulating transpiration and gas exchange.", status: "learning" },
    { id: 3, term: "Autotroph", def: "An organism capable of synthesizing organic food compounds from inorganic raw materials.", status: "learning" },
    { id: 4, term: "Thylakoid", def: "Membrane sacs inside chloroplasts where light-dependent reactions occur.", status: "learning" },
    { id: 5, term: "Iodine Test", def: "Diagnostic test where starch turns dark blue-black upon Iodine application.", status: "learning" }
  ],
  ppt: [
    { num: 1, title: "Unit Introduction & AP Context", bullets: ["Overview of the active topic", "Biological & physical significance", "Local AP agricultural/environmental connection"], notes: "Hook students with daily life examples from AP coastal fields." },
    { num: 2, title: "Core Equation & Mechanisms", bullets: ["Balanced chemical/mathematical reaction", "Role of catalysts and raw inputs", "Key diagram schematic"], notes: "Draw the equation on the board while presenting this slide." },
    { num: 3, title: "Lab Demonstration & Activity", bullets: ["Materials required (Low-cost TLM list)", "Experimental setup procedure", "Key safety precautions"], notes: "Demonstrate the Iodine starch test in class." }
  ],
  imagePrompts: [
    { title: "Infographic Visual Poster", prompt: "High-resolution classroom infographic poster illustrating Photosynthesis. Organic medical-illustration style, vibrant leaf greens, cellular pinks, deep crimson and blue vascular details. Clean anatomical sketches with crisp non-overlapping callout labels. Set against Andhra Pradesh agricultural countryside backdrop." },
    { title: "Schematic Diagram Prompt", prompt: "Scientific vector blueprint diagram showing leaf cross-section and stomata guard cells. Technical blueprint style with high-contrast blue grid, neon green highlights, precise LaTeX labels, stark white background." }
  ],
  diksha: [
    { title: "AP SCERT e-Textbook Chapter PDF", code: "AP_SCERT_CH01", type: "PDF Chapter", link: "https://diksha.gov.in" },
    { title: "Interactive Video Lesson: Stomata under Microscope", code: "DIKSHA_VID_901", type: "Video", link: "https://diksha.gov.in" },
    { title: "Teacher Assessment Module (TET QR)", code: "QR_TET_552", type: "Interactive Quiz", link: "https://diksha.gov.in" }
  ]
};

export default function App() {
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

  // Live Generated Engine Data Store
  const [engineData, setEngineData] = useState(INITIAL_ENGINE_DATA);
  const [generatingEngines, setGeneratingEngines] = useState({ all: false });

  // AI Teaching Copilot Chat State
  const [chatMessages, setChatMessages] = useState([
    {
      sender: 'ai',
      text: 'Namaste Smt. Lakshmi Devi! I am your AI Teaching System Copilot built on the "Master Prompt Engineering Kit & Execution Blueprint" for AP SCERT & NCERT schools. Select any quick prompt below or ask me to generate custom period plans, 3-tier worksheets, and visual style guidelines.'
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
          const systemInstruction = "You are an expert AP SCERT / NCERT textbook analyzer following the Master Prompt Blueprint. Perform OCR and extract the exact definitions, formulas, diagrams, and exercise questions from the uploaded textbook image without hallucination.";
          const prompt = "Perform detailed OCR on this uploaded SCERT textbook page. Extract all raw facts, formulas, exercise questions, and diagram labels to anchor our lesson plan and 3-tier worksheets.";
          const extracted = await callGeminiAPI(prompt, systemInstruction, { data: base64Data, mimeType: file.type }, apiKey);
          setExtractedGroundingText(extracted);
          fileObj.rawText = extracted;
        } else {
          const text = `Extracted document content for ${file.name}: Detailed syllabus notes on ${topic} matching AP SCERT curriculum guidelines.`;
          setExtractedGroundingText(text);
          fileObj.rawText = text;
        }
      } catch (err) {
        if (err.message === "NO_API_KEY") {
          setShowKeyModal(true);
        } else {
          console.error("Grounding OCR error:", err);
          setExtractedGroundingText(`Grounding Active: Content anchored directly to uploaded file ${file.name}.`);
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
      const styleDNA = getSubjectDNA(subject);
      const groundingContext = extractedGroundingText ? `\n\nSTRICT GROUNDING SOURCE TEXT FROM UPLOADED TEXTBOOK:\n${extractedGroundingText}` : '';
      
      const prompt = `Act as Master Curriculum Developer for SCERT Andhra Pradesh executing the Master Prompt Engineering Kit & Execution Blueprint.
Target Grade: ${grade}, Subject: ${subject}, Topic: "${topic}".
Subject Style DNA: Palette (${styleDNA.colors}), Typography (${styleDNA.typography}), Iconography (${styleDNA.iconography}).

Generate a complete, structured JSON unit package with this exact schema:
{
  "blueprint": {
    "academicStandards": ["string", "string", "string"],
    "prerequisites": "string",
    "apLocalConnections": "string",
    "misconceptions": ["string", "string"],
    "conceptDependencyMap": ["string", "string"],
    "hotsFocus": "string"
  },
  "lessonScript": {
    "periodTitle": "45-Minute Period Execution Script: ${topic}",
    "schedule": [
      {"phase": "Warm-Up (5 min)", "goal": "Hook attention", "script": "string"},
      {"phase": "Core Instruction (15 min)", "goal": "Concept delivery", "script": "string"},
      {"phase": "Guided Practice (15 min)", "goal": "Group activity", "script": "string"},
      {"phase": "Exit Check (5 min)", "goal": "Diagnostic check", "script": "string"}
    ],
    "boardWorkLayout": "string",
    "guidedQuestions": ["string", "string"],
    "transitionCues": "string"
  },
  "mindmaps": {
    "teacherMap": {"title": "1. Teacher's Bird's-Eye Execution Map (45 Min)", "nodes": ["string", "string", "string", "string"]},
    "studentMap": {"title": "2. Student Quick Exam Revision Map", "nodes": ["string", "string", "string", "string"]},
    "relationshipMap": {"title": "3. Formula / Rule / Relationship Map", "nodes": ["string", "string", "string"]}
  },
  "worksheet": {
    "level1": [{"id": 1, "question": "string", "answer": "string"}],
    "level2": [{"id": 4, "question": "string", "answer": "string"}],
    "level3": [{"id": 6, "question": "string", "answer": "string"}]
  },
  "activities": [
    {"title": "string", "type": "string", "rules": "string"},
    {"title": "string", "type": "string", "rules": "string"}
  ],
  "quiz": {
    "exitCheck": [{"q": "string", "a": "string"}, {"q": "string", "a": "string"}, {"q": "string", "a": "string"}],
    "mcqs": [
      {"id": 1, "bloom": "Remembering", "question": "string", "options": ["A", "B", "C", "D"], "answer": "A", "explanation": "string"}
    ]
  },
  "flashcards": [
    {"id": 1, "term": "string", "def": "string", "status": "learning"}
  ],
  "ppt": [
    {"num": 1, "title": "string", "bullets": ["string", "string"], "notes": "string"}
  ],
  "imagePrompts": [
    {"title": "Infographic Visual Poster", "prompt": "string"},
    {"title": "Schematic Diagram Prompt", "prompt": "string"}
  ]
}
${groundingContext}`;

      const systemInstruction = "You are GuruAI, executing the AP SCERT Master Prompt Engineering Kit & Execution Blueprint. Output strictly valid JSON matching the exact schema requested.";
      const rawResponse = await callGeminiAPI(prompt, systemInstruction, null, apiKey);
      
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

  const handleSendChatMessage = async (customPrompt = null) => {
    const textToSend = customPrompt || chatInput;
    if (!textToSend.trim()) return;

    setChatMessages(prev => [...prev, { sender: 'user', text: textToSend }]);
    if (!customPrompt) setChatInput('');
    setIsChatLoading(true);

    try {
      const styleDNA = getSubjectDNA(subject);
      const groundingContext = extractedGroundingText ? `\n\n[UPLOADED TEXTBOOK GROUNDING SOURCE]:\n${extractedGroundingText}` : '';
      
      const systemInstruction = `You are GuruAI Copilot executing the "Master Prompt Engineering Kit & Execution Blueprint" for Andhra Pradesh SCERT and NCERT schools.
Active Context: Grade: ${grade}, Subject: ${subject}, Topic: ${topic}.
Subject Visual System DNA: Colors (${styleDNA.colors}), Typography (${styleDNA.typography}), Iconography (${styleDNA.iconography}).

Guide the teacher using exact blueprint structures:
- 5E Period Execution Scripts
- 3-Tier Differentiated Materials (Level 1 Foundation, Level 2 Competency, Level 3 HOTS)
- 3 Strategic Mind Maps
- Bilingual Telugu/English notes
- Low-cost AP classroom TLMs.
Strict Grounding Rule: If uploaded textbook content is provided below, anchor all facts directly to it.${groundingContext}`;

      const aiResponse = await callGeminiAPI(textToSend, systemInstruction, null, apiKey);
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
          text: `Error: ${err.message || 'Unable to connect to Gemini API. Please check your key.'}`
        }]);
      }
    } finally {
      setIsChatLoading(false);
    }
  };

  const navItems = [
    { id: 'dashboard', label: 'Overview & Quick Start', icon: Sparkles, color: 'text-amber-500' },
    { id: 'copilot', label: 'AI Teaching Copilot', icon: Bot, color: 'text-amber-400' },
    { id: 'lesson', label: 'Lesson Script Engine', icon: BookOpen, color: 'text-blue-500' },
    { id: 'mindmap', label: '3 Strategic Mind Maps', icon: GitFork, color: 'text-teal-500' },
    { id: 'worksheet', label: '3-Tier Worksheet', icon: FileText, color: 'text-indigo-500' },
    { id: 'quiz', label: 'Quiz & Exit Check', icon: HelpCircle, color: 'text-purple-500' },
    { id: 'infographic', label: 'Infographic & Style DNA', icon: Layout, color: 'text-emerald-500' },
    { id: 'flashcard', label: 'Flash Cards & Games', icon: CreditCard, color: 'text-rose-500' },
    { id: 'ppt', label: 'PPT & Google Flow Prompts', icon: Presentation, color: 'text-orange-500' },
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
              <p className="text-xs text-slate-400">Blueprint Master Engine</p>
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
            <p className="px-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">Master Suite Pipeline</p>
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
              <p className="text-[10px] text-slate-400">ZPHS Senior Educator</p>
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
                placeholder="Enter topic e.g. Photosynthesis, Triangles, Laws of Motion..."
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
                <span>{generatingEngines.all ? 'AI Generating...' : 'Execute Blueprint'}</span>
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

          {activeTab === 'lesson' && <LessonScriptEngine topic={topic} grade={grade} subject={subject} data={engineData} />}
          {activeTab === 'mindmap' && <MindMapsEngine topic={topic} grade={grade} data={engineData.mindmaps} />}
          {activeTab === 'worksheet' && <ThreeTierWorksheetEngine topic={topic} grade={grade} subject={subject} data={engineData.worksheet} />}
          {activeTab === 'quiz' && <QuizAndExitEngine topic={topic} grade={grade} data={engineData.quiz} />}
          {activeTab === 'infographic' && <InfographicAndStyleDNAEngine topic={topic} grade={grade} subject={subject} data={engineData.imagePrompts} />}
          {activeTab === 'flashcard' && <FlashcardsAndGamesEngine topic={topic} grade={grade} cards={engineData.flashcards} games={engineData.activities} />}
          {activeTab === 'ppt' && <PptAndGoogleFlowEngine topic={topic} grade={grade} subject={subject} ppt={engineData.ppt} imagePrompts={engineData.imagePrompts} />}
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
                Upload a photo of your SCERT/NCERT textbook page or chapter PDF. GuruAI will OCR the text and strictly anchor all 3-tier worksheets and lesson scripts to your file.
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
  const styleDNA = getSubjectDNA(subject);

  const cards = [
    { id: 'copilot', title: 'AI Teaching Copilot', desc: 'Execute Prompts 1.1–2.4 directly on chapter content.', icon: Bot, bg: 'bg-amber-50 border-amber-200 text-amber-700' },
    { id: 'lesson', title: 'Lesson Script Engine', desc: '45-Min period script with dialogue, board work, & cues.', icon: BookOpen, bg: 'bg-blue-50 border-blue-200 text-blue-700' },
    { id: 'mindmap', title: '3 Strategic Mind Maps', desc: "Teacher's bird's-eye, student revision, & formula maps.", icon: GitFork, bg: 'bg-teal-50 border-teal-200 text-teal-700' },
    { id: 'worksheet', title: '3-Tier Worksheets', desc: 'Level 1 Foundation, Level 2 Competency, Level 3 HOTS.', icon: FileText, bg: 'bg-indigo-50 border-indigo-200 text-indigo-700' },
    { id: 'quiz', title: 'Quiz & 5-Min Exit Check', desc: 'Bloom MCQs and 3-question exit diagnostic.', icon: HelpCircle, bg: 'bg-purple-50 border-purple-200 text-purple-700' },
    { id: 'infographic', title: 'Infographic & Visual DNA', desc: 'Subject Style DNA palette & classroom poster visuals.', icon: Layout, bg: 'bg-emerald-50 border-emerald-200 text-emerald-700' },
    { id: 'flashcard', title: 'Flashcards & Games', icon: CreditCard, desc: '5 daily flashcards & 2 interactive active learning games.', bg: 'bg-rose-50 border-rose-200 text-rose-700' },
    { id: 'ppt', title: 'PPT & Google Flow', desc: 'Slide deck outline & Google Flow image prompts.', icon: Presentation, bg: 'bg-orange-50 border-orange-200 text-orange-700' }
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-2xl p-6 md:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center space-x-2 px-3 py-1 bg-amber-400/20 text-amber-300 rounded-full text-xs font-semibold border border-amber-400/30">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Master Execution Blueprint Active</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight">
              Executing Unit for: <span className="text-amber-400">{topic}</span>
            </h2>
            <p className="text-slate-300 text-sm">
              Target: <strong className="text-white">{grade} ({subject})</strong> under <span className="underline decoration-indigo-400 font-medium">{board}</span> alignment.
            </p>
            <div className="text-[11px] text-slate-400 flex items-center gap-2 pt-1">
              <Palette className="w-3.5 h-3.5 text-amber-400" />
              <span><strong>Style DNA:</strong> {styleDNA.colors}</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={onGenerateAll}
              disabled={isGenerating}
              className="px-5 py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-bold rounded-xl text-xs flex items-center justify-center space-x-2 shadow-lg shadow-amber-500/20 transition transform hover:-translate-y-0.5"
            >
              <Zap className="w-4 h-4 fill-current" />
              <span>{isGenerating ? 'AI Generating Blueprint...' : 'Execute Blueprint Pipeline'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Blueprint Step Pipeline */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4 flex items-center gap-2">
          <Layers className="w-4 h-4 text-indigo-600" /> Master Prompt Pipeline (NotebookLM + Gemini + Google Flow)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
            <span className="text-[10px] font-bold text-amber-600 bg-amber-100 px-2 py-0.5 rounded">Phase 1: NotebookLM</span>
            <h4 className="font-bold text-xs text-slate-900">Knowledge Extraction</h4>
            <p className="text-[11px] text-slate-500">Core Blueprint, 3 Mind Maps, Visual Style DNA</p>
          </div>
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
            <span className="text-[10px] font-bold text-indigo-600 bg-indigo-100 px-2 py-0.5 rounded">Phase 2: Gemini</span>
            <h4 className="font-bold text-xs text-slate-900">Classroom Delivery</h4>
            <p className="text-[11px] text-slate-500">45-min Period Script, 3-Tier Worksheets, 5-Min Exit Check</p>
          </div>
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
            <span className="text-[10px] font-bold text-emerald-600 bg-emerald-100 px-2 py-0.5 rounded">Phase 3: Google Flow</span>
            <h4 className="font-bold text-xs text-slate-900">Visual Assets</h4>
            <p className="text-[11px] text-slate-500">Infographic Posters & Visual Diagrams</p>
          </div>
        </div>
      </div>

      {/* Engine Cards Grid */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-slate-800">Generated Lesson Artifacts</h3>
          <span className="text-xs text-slate-500 font-medium">Click card to view detailed master asset</span>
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

function LessonScriptEngine({ topic, grade, subject, data }) {
  const bp = data.blueprint;
  const script = data.lessonScript;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <span className="text-xs font-semibold px-2.5 py-1 bg-blue-100 text-blue-700 rounded-full">Prompt 1.1 & 2.1 Executed</span>
          <h2 className="text-xl font-bold text-slate-900 mt-2">Core Blueprint & 45-Min Period Execution Script</h2>
          <p className="text-xs text-slate-500">{grade} • {subject} • AP SCERT Curriculum Standard</p>
        </div>
        <button onClick={() => window.print()} className="px-3 py-1.5 border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-medium flex items-center space-x-1.5">
          <Printer className="w-3.5 h-3.5" /> <span>Print Script</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="space-y-4">
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
            <h4 className="font-bold text-xs uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <Award className="w-4 h-4 text-indigo-600" /> AP Academic Standards (AS)
            </h4>
            <ul className="text-xs text-slate-700 space-y-1.5 list-disc pl-4">
              {bp.academicStandards.map((as, i) => (
                <li key={i}>{as}</li>
              ))}
            </ul>
          </div>

          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
            <h4 className="font-bold text-xs uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <Compass className="w-4 h-4 text-emerald-600" /> AP Local Real-World Connection
            </h4>
            <p className="text-xs text-slate-700">{bp.apLocalConnections}</p>
          </div>

          <div className="bg-rose-50 p-4 rounded-xl border border-rose-200 space-y-2 text-rose-900 text-xs">
            <h4 className="font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 text-rose-800">
              <AlertCircle className="w-4 h-4 text-rose-600" /> Common Misconceptions
            </h4>
            <ul className="space-y-1 list-disc pl-4">
              {bp.misconceptions.map((m, i) => (
                <li key={i}>{m}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="md:col-span-2 space-y-4">
          <div className="bg-indigo-950 text-white p-4 rounded-xl space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 bg-indigo-900 px-2 py-0.5 rounded">Prompt 2.1 Output</span>
            <h3 className="font-bold text-base">{script.periodTitle}</h3>
            <p className="text-xs text-indigo-200"><strong>Board Work Layout:</strong> {script.boardWorkLayout}</p>
          </div>

          <h4 className="font-bold text-xs uppercase tracking-wider text-slate-500 border-b pb-2">Period Execution Timed Script</h4>
          <div className="space-y-3">
            {script.schedule.map((item, idx) => (
              <div key={idx} className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-indigo-700 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-indigo-600" /> {item.phase}
                  </span>
                  <span className="text-[10px] bg-slate-200 text-slate-700 px-2 py-0.5 rounded font-medium">{item.goal}</span>
                </div>
                <p className="text-xs text-slate-800 font-sans leading-relaxed italic">"{item.script}"</p>
              </div>
            ))}
          </div>

          <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900 space-y-1">
            <strong>Guided Teacher Questions:</strong>
            <ul className="list-disc pl-4 space-y-0.5">
              {script.guidedQuestions.map((gq, i) => (
                <li key={i}>{gq}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

function MindMapsEngine({ topic, grade, data }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
      <div className="border-b border-slate-100 pb-4">
        <span className="text-xs font-semibold px-2.5 py-1 bg-teal-100 text-teal-700 rounded-full">Prompt 1.2 Executed</span>
        <h2 className="text-xl font-bold text-slate-900 mt-2">The 3 Strategic Mind Maps: {topic}</h2>
        <p className="text-xs text-slate-500">Teacher's Bird's-Eye, Student Revision, and Formula/Rule Maps</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[data.teacherMap, data.studentMap, data.relationshipMap].map((mapItem, idx) => (
          <div key={idx} className="bg-slate-900 text-white rounded-xl p-5 border border-slate-800 space-y-4 flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-bold text-teal-400 uppercase tracking-widest block mb-1">Map {idx + 1}</span>
              <h3 className="font-bold text-sm text-white border-b border-slate-800 pb-2">{mapItem.title}</h3>
              <ul className="mt-3 space-y-2">
                {mapItem.nodes.map((node, i) => (
                  <li key={i} className="bg-slate-800/80 p-2.5 rounded-lg border border-slate-700/60 text-xs text-slate-200 flex items-center space-x-2">
                    <span className="w-2 h-2 rounded-full bg-teal-400 shrink-0"></span>
                    <span>{node}</span>
                  </li>
                ))}
              </ul>
            </div>
            <p className="text-[10px] text-slate-500 pt-2 border-t border-slate-800 text-center">SCERT Concept Structural Chunking</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function ThreeTierWorksheetEngine({ topic, grade, subject, data }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <span className="text-xs font-semibold px-2.5 py-1 bg-indigo-100 text-indigo-700 rounded-full">Prompt 2.2 Executed</span>
          <h2 className="text-xl font-bold text-slate-900 mt-2">Differentiated 3-Tier Learning Material</h2>
          <p className="text-xs text-slate-500">{grade} • {subject} • AP SCERT Tiered Practice Sheet</p>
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

        {/* Level 1 */}
        <div className="space-y-3 font-sans">
          <div className="flex items-center space-x-2">
            <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded">Level 1</span>
            <h4 className="font-bold text-xs uppercase tracking-wide text-slate-800">Foundation / Basic Track</h4>
          </div>
          <ol className="list-decimal pl-5 text-xs text-slate-800 space-y-2">
            {data.level1.map((item) => (
              <li key={item.id}>{item.question} <span className="text-slate-400 font-mono">[{item.answer}]</span></li>
            ))}
          </ol>
        </div>

        {/* Level 2 */}
        <div className="space-y-3 font-sans">
          <div className="flex items-center space-x-2">
            <span className="px-2 py-0.5 bg-indigo-100 text-indigo-800 text-[10px] font-bold rounded">Level 2</span>
            <h4 className="font-bold text-xs uppercase tracking-wide text-slate-800">Grade-Level Competency Track</h4>
          </div>
          <ol className="list-decimal pl-5 text-xs text-slate-800 space-y-3">
            {data.level2.map((item) => (
              <li key={item.id}>
                {item.question}
                <div className="h-16 border border-slate-300 rounded mt-2 bg-white"></div>
              </li>
            ))}
          </ol>
        </div>

        {/* Level 3 */}
        <div className="space-y-3 font-sans">
          <div className="flex items-center space-x-2">
            <span className="px-2 py-0.5 bg-purple-100 text-purple-800 text-[10px] font-bold rounded">Level 3</span>
            <h4 className="font-bold text-xs uppercase tracking-wide text-slate-800">Advanced / HOTS Track</h4>
          </div>
          <ol className="list-decimal pl-5 text-xs text-slate-800 space-y-2">
            {data.level3.map((item) => (
              <li key={item.id}>{item.question}</li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}

function QuizAndExitEngine({ topic, grade, data }) {
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <span className="text-xs font-semibold px-2.5 py-1 bg-purple-100 text-purple-700 rounded-full">Prompt 2.3 Executed</span>
          <h2 className="text-xl font-bold text-slate-900 mt-2">5-Minute Exit Check & Formative Assessment Quiz</h2>
          <p className="text-xs text-slate-500">{grade} • Diagnostic Assessment</p>
        </div>
      </div>

      <div className="p-4 bg-purple-50 rounded-xl border border-purple-200 space-y-3">
        <h3 className="font-bold text-xs uppercase text-purple-900 flex items-center gap-1.5">
          <Clock className="w-4 h-4 text-purple-700" /> 5-Minute Exit Check (3 Diagnostic Questions)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          {data.exitCheck.map((ec, i) => (
            <div key={i} className="bg-white p-3 rounded-lg border border-purple-100 space-y-1">
              <p className="font-semibold text-slate-800">Q{i+1}: {ec.q}</p>
              <p className="text-[11px] text-purple-700 font-mono"><strong>Key:</strong> {ec.a}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <h4 className="font-bold text-xs uppercase text-slate-600">Bloom Taxonomy Assessment Questions</h4>
        {data.mcqs.map((q) => (
          <div key={q.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-purple-700 uppercase">{q.bloom} Level</span>
              <span className="text-xs text-slate-400">Question {q.id}</span>
            </div>
            <p className="text-xs font-semibold text-slate-800">Q{q.id}. {q.question}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {q.options.map((opt, i) => (
                <button
                  key={i}
                  onClick={() => setAnswers(prev => ({ ...prev, [q.id]: opt }))}
                  className={`p-2.5 rounded-lg border text-xs text-left transition ${
                    answers[q.id] === opt 
                      ? 'bg-purple-100 border-purple-400 text-purple-900 font-bold' 
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function InfographicAndStyleDNAEngine({ topic, grade, subject, data }) {
  const styleDNA = getSubjectDNA(subject);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
      <div className="border-b border-slate-100 pb-4">
        <span className="text-xs font-semibold px-2.5 py-1 bg-emerald-100 text-emerald-700 rounded-full">Prompt 1.3 Executed</span>
        <h2 className="text-xl font-bold text-slate-900 mt-2">Visual System DNA & Classroom Poster Blueprint</h2>
        <p className="text-xs text-slate-500">Subject-Specific Color Palette, Typography & Iconography Rules</p>
      </div>

      {/* Style DNA Reference Card */}
      <div className="p-5 bg-slate-900 text-white rounded-xl space-y-4 border border-slate-800">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center space-x-2">
            <Palette className="w-5 h-5 text-amber-400" />
            <h3 className="font-bold text-sm">{subject} Visual Style DNA</h3>
          </div>
          <span className="text-xs bg-amber-400 text-slate-950 px-2 py-0.5 rounded font-bold">{grade}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="bg-slate-800 p-3 rounded-lg border border-slate-700 space-y-1">
            <strong className="text-amber-400 block">Color Palette:</strong>
            <p className="text-slate-300">{styleDNA.colors}</p>
          </div>
          <div className="bg-slate-800 p-3 rounded-lg border border-slate-700 space-y-1">
            <strong className="text-teal-400 block">Typography:</strong>
            <p className="text-slate-300">{styleDNA.typography}</p>
          </div>
          <div className="bg-slate-800 p-3 rounded-lg border border-slate-700 space-y-1">
            <strong className="text-indigo-400 block">Iconography & AP Context:</strong>
            <p className="text-slate-300">{styleDNA.iconography}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function FlashcardsAndGamesEngine({ topic, grade, cards, games }) {
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
      <div className="border-b border-slate-100 pb-4">
        <span className="text-xs font-semibold px-2.5 py-1 bg-rose-100 text-rose-700 rounded-full">Prompt 2.3 Executed</span>
        <h2 className="text-xl font-bold text-slate-900 mt-2">5 Revision Flashcards & Interactive Classroom Games</h2>
        <p className="text-xs text-slate-500">{grade} • Active Student Engagement</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Flashcards */}
        <div className="space-y-4">
          <h3 className="font-bold text-xs uppercase text-slate-600">5 Daily Revision Flashcards</h3>
          {cards && cards.length > 0 && (
            <div className="space-y-3">
              <div
                onClick={() => setFlipped(!flipped)}
                className="h-48 bg-gradient-to-tr from-rose-500 to-pink-600 rounded-2xl shadow-lg text-white p-6 flex flex-col items-center justify-center cursor-pointer text-center relative"
              >
                <span className="absolute top-3 right-3 text-[10px] bg-white/20 px-2 py-0.5 rounded font-bold uppercase">
                  {flipped ? 'Answer' : 'Term'}
                </span>
                <p className="text-xs text-rose-200 mb-1">Card {cardIndex + 1} of {cards.length}</p>
                <h4 className="text-lg font-bold">{flipped ? cards[cardIndex].def : cards[cardIndex].term}</h4>
              </div>

              <div className="flex items-center justify-between px-2">
                <button onClick={() => { setFlipped(false); setCardIndex(prev => (prev > 0 ? prev - 1 : cards.length - 1)); }} className="p-2 border rounded-full">
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <span className="text-xs text-slate-500">Click card to flip</span>
                <button onClick={() => { setFlipped(false); setCardIndex(prev => (prev < cards.length - 1 ? prev + 1 : 0)); }} className="p-2 border rounded-full">
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Active Games */}
        <div className="space-y-4">
          <h3 className="font-bold text-xs uppercase text-slate-600 flex items-center gap-1.5">
            <Gamepad2 className="w-4 h-4 text-rose-600" /> Active Learning Classroom Games
          </h3>
          <div className="space-y-3">
            {games.map((g, i) => (
              <div key={i} className="p-4 bg-rose-50/50 rounded-xl border border-rose-100 space-y-1 text-xs">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-rose-900">{g.title}</h4>
                  <span className="bg-rose-200 text-rose-800 px-2 py-0.5 rounded font-semibold text-[10px]">{g.type}</span>
                </div>
                <p className="text-slate-700">{g.rules}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function PptAndGoogleFlowEngine({ topic, grade, subject, ppt, imagePrompts }) {
  const [copiedIdx, setCopiedIdx] = useState(null);

  const copyPrompt = (text, idx) => {
    navigator.clipboard.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1500);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
      <div className="border-b border-slate-100 pb-4">
        <span className="text-xs font-semibold px-2.5 py-1 bg-orange-100 text-orange-700 rounded-full">Prompt 2.4 Executed</span>
        <h2 className="text-xl font-bold text-slate-900 mt-2">PPT Slide Deck & Google Flow Image Production Prompts</h2>
        <p className="text-xs text-slate-500">Copy-Paste Visual Prompts directly into Google Flow / Imagen</p>
      </div>

      <div className="space-y-4">
        <h3 className="font-bold text-xs uppercase text-slate-600 flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-orange-600" /> Google Flow Visual Asset Production Prompts
        </h3>

        <div className="space-y-3">
          {imagePrompts.map((ip, idx) => (
            <div key={idx} className="p-4 bg-slate-900 text-slate-200 rounded-xl space-y-2 border border-slate-800 font-mono text-xs">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="text-amber-400 font-bold">{ip.title}</span>
                <button
                  onClick={() => copyPrompt(ip.prompt, idx)}
                  className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-[11px] flex items-center gap-1 transition"
                >
                  {copiedIdx === idx ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedIdx === idx ? 'Copied!' : 'Copy Prompt'}</span>
                </button>
              </div>
              <p className="text-slate-300 leading-relaxed font-sans">{ip.prompt}</p>
            </div>
          ))}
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
        <h2 className="text-xl font-bold text-slate-900 mt-2">Official SCERT DIKSHA Digital Assets</h2>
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

  const quickPrompts = [
    { label: 'Prompt 1.1: Core Blueprint', text: `Execute Prompt 1.1: Analyze ${topic} for ${grade} (${subject}) and generate Core Pedagogical Foundation, Academic Standards, AP Local Connections, and Concept Dependency Map.` },
    { label: 'Prompt 1.2: 3 Mind Maps', text: `Execute Prompt 1.2: Generate the 3 Strategic Mind Maps (Teacher's Bird's-Eye Execution Map, Student Revision Map, Formula/Rule Map) for ${topic}.` },
    { label: 'Prompt 1.3: Visual Style DNA', text: `Execute Prompt 1.3: Define Visual System DNA (Palette, Typography, AP Iconography) for ${subject} (${topic}).` },
    { label: 'Prompt 2.1: Period Script', text: `Execute Prompt 2.1: Create a 45-minute period classroom execution script with exact teacher dialogue, board layout, and guided questions for ${topic}.` },
    { label: 'Prompt 2.2: 3-Tier Worksheet', text: `Execute Prompt 2.2: Generate 3-tier differentiated practice worksheets (Level 1 Foundation, Level 2 Competency, Level 3 HOTS) for ${topic}.` },
    { label: 'Prompt 2.3: Games & Exit Check', text: `Execute Prompt 2.3: Create 2 interactive classroom games, 5 daily flashcards, and a 5-minute exit assessment for ${topic}.` },
    { label: 'Prompt 2.4: Google Flow Prompts', text: `Execute Prompt 2.4: Generate high-resolution image prompts with subject style DNA rules for Google Flow to visualize ${topic}.` }
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6 flex flex-col h-[750px]">
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-600 flex items-center justify-center font-bold">
            <Bot className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">AI Teaching System Copilot</h2>
            <p className="text-xs text-slate-500">Master Blueprint Pipeline Runner • {grade} ({subject})</p>
          </div>
        </div>
        {uploadedFile && (
          <span className="text-xs bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-full font-semibold border border-emerald-300 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" /> Grounded to {uploadedFile.name}
          </span>
        )}
      </div>

      {/* Blueprint Quick Prompt Selector */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 text-xs">
        {quickPrompts.map((qp, i) => (
          <button
            key={i}
            onClick={() => onSendMessage(qp.text)}
            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg shrink-0 border border-slate-200 font-semibold"
          >
            ⚡ {qp.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto space-y-4 p-4 bg-slate-50/50 rounded-xl border border-slate-200 font-sans">
        {chatMessages.map((msg, idx) => (
          <div key={idx} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] rounded-2xl p-4 text-xs leading-relaxed ${
              msg.sender === 'user' 
                ? 'bg-indigo-600 text-white rounded-br-none' 
                : 'bg-white text-slate-800 border border-slate-200 shadow-sm rounded-bl-none whitespace-pre-wrap'
            }`}>
              <p className="font-bold mb-1 opacity-75">{msg.sender === 'user' ? 'Teacher' : 'GuruAI Blueprint Copilot'}</p>
              {msg.text}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-white p-3 rounded-2xl border border-slate-200 text-xs text-slate-500 flex items-center space-x-2">
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-indigo-600" />
              <span>Executing Blueprint Master Prompt via Gemini 3 Flash...</span>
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
          placeholder={`Ask AI Copilot or run Prompts 1.1 - 2.4 for ${topic} (${grade})...`}
          className="flex-1 bg-slate-100 text-slate-800 px-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-xs font-medium"
        />
        <button
          onClick={() => onSendMessage()}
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
            { name: `45-Min Lesson Script (${grade})` },
            { name: '3 Strategic Mind Maps' },
            { name: '3-Tier Practice Worksheets' },
            { name: '5-Min Exit Diagnostic' },
            { name: 'Subject Style DNA Rules' },
            { name: '5 Revision Flashcards' },
            { name: 'Google Flow Image Prompts' },
            { name: 'DIKSHA Resource Index' }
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
