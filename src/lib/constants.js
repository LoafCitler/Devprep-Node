export const SECTION_LABELS = {
  home: "Home",
  dashboard: "Dashboard",
  skillpath: "SkillPath AI",
  arena: "Practice Problems",
  "arena-contests": "Contests",
  "arena-playground": "Coding Playground",
  "arena-ai-interview": "AI Mock Interview",
  opportunities: "Opportunities",
  teamforge: "TeamForge",
  progress: "My Progress",
  saved: "Saved",
  notifications: "Notifications",
  settings: "Settings",
  profile: "Profile",
};

export const PUBLIC_SECTIONS = new Set(["home"]);

export const DASH_PANELS = new Set([
  "dashboard",
  "skillpath",
  "arena",
  "arena-contests",
  "arena-playground",
  "arena-ai-interview",
  "opportunities",
  "teamforge",
  "progress",
  "saved",
  "notifications",
  "settings",
  "profile",
]);

export const SKILLPATH_SUBVIEWS = new Set([
  "skillpath",
  "arena-ai-interview",
]);

export const ARENA_SUBVIEWS = new Set([
  "arena",
  "arena-contests",
  "arena-playground",
]);

export const ROUTE_TO_VIEW = {
  "/": "home",
  "/login": "login",
  "/dashboard": "dashboard",
  "/skillpath": "skillpath",
  "/skillpath/ai-interview": "arena-ai-interview",
  "/coding-arena": "arena",
  "/coding-arena/practice": "arena",
  "/coding-arena/contests": "arena-contests",
  "/coding-arena/playground": "arena-playground",
  "/coding-arena/ai-interview": "arena-ai-interview",
  "/opportunities": "opportunities",
  "/teamforge": "teamforge",
  "/progress": "progress",
  "/saved": "saved",
  "/notifications": "notifications",
  "/settings": "settings",
  "/profile": "profile",
};

export const VIEW_TO_ROUTE = {
  home: "/",
  login: "/login",
  dashboard: "/dashboard",
  skillpath: "/skillpath",
  arena: "/coding-arena/practice",
  "arena-contests": "/coding-arena/contests",
  "arena-playground": "/coding-arena/playground",
  "arena-ai-interview": "/skillpath/ai-interview",
  opportunities: "/opportunities",
  teamforge: "/teamforge",
  progress: "/progress",
  saved: "/saved",
  notifications: "/notifications",
  settings: "/settings",
  profile: "/profile",
};

export const STORAGE_KEYS = {
  AUTH_TOKEN: "devprep_auth_token",
  SESSION_HINT: "devprep_session_hint",
  THEME: "devprep-theme",
  LAST_VIEW: "devprep-last-view",
  TF_TAB: "devprep-tf-tab",
  TF_DRAFT: "devprep-tf-draft",
  TF_CREATE_OPEN: "devprep-tf-create-open",
  OPP_TAB: "devprep-opp-tab",
  ARENA_MODE: "devprep-arena-mode",
  ARENA_STARS: "devprep_arena_stars_v1",
  SAVED_OPP: "devprep_saved_opp_v1",
  NOTIFS: "devprep_notifications_v1",
  SETTINGS: "devprep_settings_v1",
  PROFILE: "devprep_profile_v1",
  TF_STORAGE: "devprep_teamforge_listings_v1",
  TF_APPLIED: "devprep_teamforge_applied_v1",
  AI_SESSION: "devprep_ai_session_id",
};

export const DEFAULT_PROFILE = {
  name: "Developer",
  sub: "",
  email: "",
  track: "",
  skills: "",
  github: "",
  xUrl: "",
  linkedin: "",
  portfolio: "",
  bio: "",
  avatarUrl: "",
  authProvider: "email",
  codingPlatforms: [],
};

export const DEFAULT_SETTINGS = {
  defaultLang: "javascript",
  fontSize: "13.5px",
  alertHack: true,
  alertTeam: true,
  publicProfile: true,
  darkMode: false,
  teamforgeRecommendOptIn: false,
  teamforgeShowEmailOnRecommend: false,
  teamforgeRecommendTipSeen: false,
  teamforgePreferredRoles: "",
  teamShareBio: true,
  teamShareLinks: true,
  teamShareEmail: false,
  teamShareContact: false,
  teamContactHandle: "",
};

export const DEFAULT_ACTIVITY = {
  streakDays: 0,
  weeklyCounts: [],
  totalActionsLast7Days: 0,
  interviewsCompleted: 0,
};

export const ROADMAP_TEMPLATES = [
  {
    match: /web|react|frontend|html|css|javascript|full[\s-]?stack|mern|next/i,
    title: "Full-Stack Web Development",
    modules: [
      {
        title: "Week 1: Modern HTML5, CSS3 & Responsive Layouts",
        detail: "Semantic HTML, Flexbox, CSS Grid, and mobile-first breakpoints.",
      },
      {
        title: "Week 2: JavaScript ES6+ & Async Programming",
        detail: "DOM manipulation, closures, Fetch API, Promises, and async/await.",
      },
      {
        title: "Week 3: React Components, State & Routing",
        detail: "Hooks (useState, useEffect), reusable UI components, and REST integration.",
      },
      {
        title: "Week 4: Node.js, Express APIs & Database Project",
        detail: "Authentication, MongoDB/PostgreSQL CRUD, and deploying a full-stack app.",
      },
    ],
  },
  {
    match: /dsa|algorithm|interview|placement|coding|leetcode|cpp|c\+\+|java/i,
    title: "DSA & Coding Interview Prep",
    modules: [
      {
        title: "Week 1: Arrays, Strings, Hashing & Two Pointers",
        detail: "Sliding window, prefix sums, frequency maps, and 15 core problems.",
      },
      {
        title: "Week 2: Recursion, Linked Lists, Stacks & Queues",
        detail: "Fast/slow pointers, monotonic stacks, and backtracking patterns.",
      },
      {
        title: "Week 3: Trees, Binary Search & Heaps",
        detail: "DFS/BFS traversals, BST properties, priority queues, and binary search on answers.",
      },
      {
        title: "Week 4: Graphs, Dynamic Programming & Mock Battles",
        detail: "Shortest paths, topological sort, 1D/2D DP, and timed 1v1 Coding Arena rounds.",
      },
    ],
  },
  {
    match: /\bai\b|\bml\b|machine learning|python|data science|deep learning|genai/i,
    title: "Python, AI & Machine Learning",
    modules: [
      {
        title: "Week 1: Python Foundations, NumPy & Pandas",
        detail: "Data structures, vectorized arrays, data cleaning, and exploratory analysis.",
      },
      {
        title: "Week 2: Supervised ML with Scikit-Learn",
        detail: "Linear/Logistic regression, decision trees, evaluation metrics, and cross-validation.",
      },
      {
        title: "Week 3: Neural Networks & PyTorch Essentials",
        detail: "Backpropagation, CNNs/Transformers overview, and training your first model.",
      },
      {
        title: "Week 4: LLM Apps, RAG & Portfolio Deployment",
        detail: "Prompt engineering, embeddings, API integration, and deploying an AI demo.",
      },
    ],
  },
  {
    match: /android|kotlin|flutter|mobile|app dev|ios|react native/i,
    title: "Mobile App Development",
    modules: [
      {
        title: "Week 1: Language Core & UI Components",
        detail: "Kotlin/Dart fundamentals, layouts, theming, and responsive mobile screens.",
      },
      {
        title: "Week 2: Navigation, State Management & Forms",
        detail: "Multi-screen routing, ViewModel/Provider state, and input validation.",
      },
      {
        title: "Week 3: REST APIs, Local Storage & Auth",
        detail: "Networking, offline caching, Firebase/JWT login, and push notifications.",
      },
      {
        title: "Week 4: Performance Polish & Play Store Release",
        detail: "Testing on multiple screen sizes, animations, and building release APK/AAB.",
      },
    ],
  },
];

export const PG_LANG_CONFIG = {
  javascript: {
    monacoId: "javascript",
    ext: "js",
    defaultFile: "main.js",
    starter: `// DevPrep Coding Playground (JavaScript - Node.js Isolated Sandbox)\nconst fs = require("fs");\nconst raw = fs.readFileSync(0, "utf8").trim();\n\nfunction solve(input) {\n  if (!input) return "Hello from DevPrep Coding Playground!";\n  const nums = input.split(/\\s+/).map(Number);\n  const sum = nums.reduce((a, b) => a + b, 0);\n  return "Sum = " + sum;\n}\n\nconsole.log(solve(raw));`,
  },
  python: {
    monacoId: "python",
    ext: "py",
    defaultFile: "main.py",
    starter: `# DevPrep Coding Playground (Python 3 Isolated Sandbox)\nimport sys\n\ndata = sys.stdin.read().strip().split()\nif not data:\n    print("Hello from DevPrep Python Playground!")\nelse:\n    nums = [int(x) for x in data]\n    print("Sum =", sum(nums))`,
  },
  cpp: {
    monacoId: "cpp",
    ext: "cpp",
    defaultFile: "main.cpp",
    starter: `// DevPrep Coding Playground (C++17 GCC 13 Isolated Sandbox)\n#include <iostream>\nusing namespace std;\n\nint main() {\n    long long x, sum = 0;\n    bool any = false;\n    while (cin >> x) { sum += x; any = true; }\n    if (!any) cout << "Hello from DevPrep C++ Playground!" << endl;\n    else cout << "Sum = " << sum << endl;\n    return 0;\n}`,
  },
  c: {
    monacoId: "c",
    ext: "c",
    defaultFile: "main.c",
    starter: `/* DevPrep Coding Playground (C GCC 13 Isolated Sandbox) */\n#include <stdio.h>\n\nint main(void) {\n    long long x, sum = 0;\n    int any = 0;\n    while (scanf("%lld", &x) == 1) { sum += x; any = 1; }\n    if (!any) printf("Hello from DevPrep C Playground!\\n");\n    else printf("Sum = %lld\\n", sum);\n    return 0;\n}`,
  },
  java: {
    monacoId: "java",
    ext: "java",
    defaultFile: "Main.java",
    starter: `// DevPrep Coding Playground (Java JDK 22 Isolated Sandbox)\nimport java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        long sum = 0;\n        boolean any = false;\n        while (sc.hasNextLong()) {\n            sum += sc.nextLong();\n            any = true;\n        }\n        if (!any) System.out.println("Hello from DevPrep Java Playground!");\n        else System.out.println("Sum = " + sum);\n    }\n}`,
  },
};

export const PG_CHALLENGES = [
  {
    id: "pg-chal-daily",
    title: "Sum of Unique Elements",
    difficulty: "Beginner",
    topic: "Arrays",
    isDaily: true,
    desc: "Read space-separated integers from stdin and print the sum of elements that appear exactly once.",
    sampleInput: "1 2 3 2",
    testCases: [
      { input: "1 2 3 2", expected: "4" },
      { input: "1 1 1 1", expected: "0" },
      { input: "1 2 3 4 5", expected: "15" },
    ],
  },
  {
    id: "pg-chal-2",
    title: "Count Vowels in String",
    difficulty: "Beginner",
    topic: "Strings",
    isDaily: false,
    desc: "Read a single line string from stdin and print total count of vowels (a, e, i, o, u, case-insensitive).",
    sampleInput: "DevPrep Playground",
    testCases: [
      { input: "DevPrep Playground", expected: "5" },
      { input: "xyz", expected: "0" },
      { input: "AEIOU", expected: "5" },
    ],
  },
  {
    id: "pg-chal-3",
    title: "Fibonacci Modulo 10^9+7",
    difficulty: "Intermediate",
    topic: "Math",
    isDaily: false,
    desc: "Read integer N (0 <= N <= 100000) from stdin and print the N-th Fibonacci number modulo 1000000007.",
    sampleInput: "10",
    testCases: [
      { input: "0", expected: "0" },
      { input: "10", expected: "55" },
      { input: "50", expected: "586268941" },
    ],
  },
  {
    id: "pg-chal-4",
    title: "Maximum Subarray Sum (Kadane)",
    difficulty: "Intermediate",
    topic: "DP",
    isDaily: false,
    desc: "Read space-separated integers from stdin and print the maximum contiguous subarray sum.",
    sampleInput: "-2 1 -3 4 -1 2 1 -5 4",
    testCases: [
      { input: "-2 1 -3 4 -1 2 1 -5 4", expected: "6" },
      { input: "1", expected: "1" },
      { input: "-5 -2 -9", expected: "-2" },
    ],
  },
  {
    id: "pg-chal-5",
    title: "Longest Increasing Subsequence Length",
    difficulty: "Advanced",
    topic: "DP",
    isDaily: false,
    desc: "Read space-separated integers from stdin and print the length of the strictly longest increasing subsequence.",
    sampleInput: "10 9 2 5 3 7 101 18",
    testCases: [
      { input: "10 9 2 5 3 7 101 18", expected: "4" },
      { input: "0 1 0 3 2 3", expected: "4" },
      { input: "7 7 7 7", expected: "1" },
    ],
  },
];

export const TF_ROLE_CHIPS = [
  "Frontend Dev",
  "Backend Dev",
  "AI / ML",
  "UI/UX Designer",
  "Mobile Dev",
  "Blockchain",
  "Data / Cloud",
  "Pitch / Product",
];
