// =====================================================
//  YOUR PROFILE — Yahan apni info fill karo
//  Claude AI yeh use karega har job ke liye tailored CV banane ke liye
// =====================================================

const USER_PROFILE = {
  // --- Personal Info ---
  name: "Muhammad Zeeshan Farooq",
  email: "zeeshanfarooq637@gmail.com",
  phone: "+92-333-2059674",
  location: "Karachi, Pakistan",
  linkedin: "https://www.linkedin.com/in/muhammad-zeeshan-farooq",
  github: "",
  portfolio: "https://zeeshan-dev.web.app/",

  // --- Professional Summary (base — Claude modify karega per job) ---
  summary: `Senior Software Engineer with 4+ years of experience building mission-critical Fintech, Banking, and Healthcare applications. 
Expert in Flutter, React Native, React.js, Next.js, and TypeScript with a strong focus on Clean Architecture, scalable state management, and high-security API integrations. 
Proven track record delivering cross-platform mobile and web solutions with 99.9% uptime in regulated financial environments.`,

  // --- Skills ---
  skills: {
    mobile:    ["Flutter", "Dart", "React Native", "Riverpod", "GetX", "Provider", "Redux", "Push Notifications"],
    frontend:  ["React.js", "Next.js", "TypeScript", "JavaScript (ES6+)", "Ant Design", "Material UI", "Tailwind CSS"],
    backend:   ["Node.js", "Express.js", "GraphQL", "RESTful APIs", "Socket.io", "WebSockets", "Vonage (WebRTC)"],
    databases: ["MongoDB", "Firebase"],
    security:  ["NADRA Integration", "IdWise SDK", "Biometric Auth", "KYC Systems", "RBAC", "Interswitch"],
    architecture: ["Clean (Onion) Architecture", "State Management", "Microservices", "Cross-Platform Development"],
    tools:     ["Git", "Android Studio", "Xcode", "Postman", "Axios", "Agile/Scrum"],
    ai:        ["AI Chatbot Integration", "AI-Powered Portfolio", "LLM API Integration"],
  },

  // --- Work Experience ---
  experience: [
    {
      title: "Senior Software Engineer",
      company: "Codebase Technologies",
      location: "Karachi, Pakistan",
      period: "Aug 2020 – Present",
      bullets: [
        "Engineered mission-critical Fintech & Banking applications using Flutter & Dart with focus on high availability and seamless UX across 6+ production apps",
        "Architected cross-platform mobile and web solutions with React Native & Redux, reducing code redundancy by 25% through streamlined state management",
        "Designed scalable Clean (Onion) Architecture for healthcare and fintech platforms ensuring long-term maintainability and 30% faster testing cycles",
        "Integrated high-security third-party SDKs including NADRA verification, IdWise biometric KYC, and Interswitch payment gateway with 99.9% transaction success rate",
        "Implemented real-time features using Socket.io and WebSockets, improving doctor-patient communication efficiency by 40%",
        "Built Role-Based Access Control (RBAC) systems ensuring 100% data privacy compliance in regulated financial environments",
      ],
    },
  ],

  // --- Education ---
  education: [
    {
      degree: "Master of Science in Computer Science (In Progress)",
      institution: "University of Karachi",
      period: "Sep 2025 – Present",
      grade: "",
    },
    {
      degree: "Bachelor of Science in Computer Science",
      institution: "Shah Abdul Latif University",
      period: "Completed May 2024",
      grade: "",
    },
  ],

  // --- Projects ---
  projects: [
    {
      name: "Tabeeby — Telemedicine Ecosystem",
      tech: "React.js, React Native, Redux, Vonage, Socket.io, Ant Design",
      description: "Complete telemedicine platform (Web, Mobile & Admin Portal) with video consultations, real-time scheduling, RBAC, and 99.9% uptime — improved booking efficiency by 35%.",
      link: "",
    },
    {
      name: "Raqami Digital Banking App",
      tech: "Flutter, Dart, Riverpod, GetX, NADRA, NIC Scanning",
      description: "Secure digital banking app with NADRA identity verification, NIC scanning for automated KYC, and Material Design UI for seamless onboarding.",
      link: "",
    },
    {
      name: "Ignite Banking App",
      tech: "Flutter, Dart, Clean Architecture, IdWise SDK, Biometric Auth",
      description: "Scalable banking app with Clean Architecture, IdWise biometric KYC reducing onboarding time by 40%, and optimized state management for 20% smoother transitions.",
      link: "",
    },
    {
      name: "Wink Banking App",
      tech: "Flutter, Dart, Provider, GetX, Riverpod, Banking APIs",
      description: "Secure mobile banking app with real-time transaction APIs, 15% app size reduction, and multi-state management reducing UI bugs by 35%.",
      link: "",
    },
    {
      name: "AI Portfolio with Chatbot",
      tech: "React.js / Next.js, AI/LLM Integration",
      description: "Personal developer portfolio featuring an AI-powered chatbot for interactive experience, showcasing full-stack and AI integration capabilities.",
      link: "https://zeeshan-dev.web.app/",
    },
    {
      name: "Dakhter — Healthcare Platform",
      tech: "React.js, React Native, Redux, Vonage WebRTC, Socket.io",
      description: "Scalable healthcare ecosystem with virtual consultations, real-time chat, push notifications, and reusable UI components accelerating module deployment by 30%.",
      link: "",
    },
  ],

  // --- Certifications ---
  certifications: [
    "JavaScript (Basic) Certificate — HackerRank",
    "Front-End Developer (React) Certificate — HackerRank",
  ],

  // --- Languages ---
  languages: ["English (Fluent)", "Urdu (Native)"],
};

module.exports = USER_PROFILE;
