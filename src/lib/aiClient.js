import { getAuthToken } from "./api";
import { ROADMAP_TEMPLATES, STORAGE_KEYS } from "./constants";

const KNOWLEDGE_BASE = [
  {
    id: "recursion",
    match: /\brecursion|recursive|base case\b/i,
    en: "Recursion is when a function solves a problem by calling itself on a smaller input until it hits a **base case**.\n\nExample (Factorial):\nfact(n) = n == 0 ? 1 : n * fact(n - 1)\n\nKey rule: Always write the base case first so it doesn't cause a stack overflow.",
    hi: "Recursion ka matlab hai jab ek function khud ko chhote input par call karta hai jab tak **base case** na aa jaye.\n\nExample (Factorial):\nfact(n) = n == 0 ? 1 : n * fact(n - 1)\n\nTip: Hamesha base case sabse pehle likho taaki infinite loop / stack overflow na ho.",
    example: "Trace fact(3): 3 * fact(2) -> 3 * 2 * fact(1) -> 3 * 2 * 1 * 1 = 6.",
  },
  {
    id: "binary search",
    match: /\bbinary search|sorted array|log n\b/i,
    en: "Binary Search finds an element in a **sorted** array in O(log N) time by halving the search space each step.\n\nSteps:\n1. mid = low + Math.floor((high - low) / 2)\n2. If arr[mid] === target -> return mid\n3. Else shift low = mid + 1 or high = mid - 1.",
    hi: "Binary Search **sorted** array mein element ko O(log N) time mein dhoondhta hai — har step par half array skip kar deta hai.\n\nFormula: mid = low + Math.floor((high - low) / 2)\nAgar target chhota hai toh left half dekho, bada hai toh right half.",
    example: "In [2, 5, 8, 12, 16, 23] searching 16 checks index 2 (8), then 4 (16) -> found in 2 steps!",
  },
  {
    id: "array vs linked list",
    match: /\barray|linked list|linkedlist\b/i,
    en: "**Array vs Linked List**:\n• Array: Contiguous memory, O(1) index access, slower middle insert/delete O(N).\n• Linked List: Non-contiguous nodes with pointers, O(N) access, fast O(1) insert/delete at known node.",
    hi: "**Array vs Linked List**:\n• Array mein data lagatar memory mein hota hai -> index se O(1) access milta hai.\n• Linked List mein har node agle node ka pointer rakhta hai -> insert/delete fast hota hai, par index access O(N) lagta hai.",
    example: "Use Arrays for fast lookups (Two Sum); use Linked Lists for LRU Cache or frequent insertions.",
  },
  {
    id: "dynamic programming",
    match: /\bdp\b|dynamic programming|memoization|tabulation/i,
    en: "Dynamic Programming (DP) optimizes recursive problems with **overlapping subproblems** by storing answers.\n\n• Memoization (Top-Down): Recursion + cache.\n• Tabulation (Bottom-Up): Iterative table from base cases.",
    hi: "Dynamic Programming (DP) ka use tab hota hai jab same subproblems baar-baar repeat ho rahe hon. Hum answer save kar lete hain taaki dubara calculate na karna pade.\n\n1. Top-Down (Memoization)\n2. Bottom-Up (Tabulation)",
    example: "Fibonacci: fib(5) needs fib(3) twice — caching turns O(2^N) into O(N)!",
  },
  {
    id: "graph",
    match: /\bgraph|bfs|dfs|dijkstra|topological\b/i,
    en: "Graphs model networks (nodes + edges).\n• **BFS** (Queue): Level-by-level, great for shortest path in unweighted graphs.\n• **DFS** (Recursion/Stack): Deep exploration, great for cycles, islands, and topological sort.",
    hi: "Graph nodes aur edges ka network hota hai.\n• **BFS** (Queue): Level by level chalta hai — unweighted shortest path ke liye best.\n• **DFS** (Stack/Recursion): Depth mein jata hai — cycle detection aur connected components ke liye best.",
    example: "Try 'Course Schedule II' in Coding Arena to practice Topological Sort (BFS/DFS)!",
  },
  {
    id: "react",
    match: /\breact|usestate|useeffect|component|jsx|hooks\b/i,
    en: "React builds UIs using reusable **components**.\n• **Props**: Data passed from parent to child (read-only).\n• **State (`useState`)**: Component's internal reactive data.\n• **`useEffect`**: Runs side effects like API calls after render.",
    hi: "React mein UI chhote reusable **components** se banta hai.\n• **Props**: Parent se child ko data bhejne ke liye.\n• **State (`useState`)**: Component ka apna data jo change hone par UI update karta hai.\n• **`useEffect`**: API fetch ya side effects ke liye.",
    example: "const [count, setCount] = useState(0); — calling setCount(count + 1) re-renders cleanly!",
  },
  {
    id: "javascript async",
    match: /\basync|await|promise|javascript|closure|event loop\b/i,
    en: "JavaScript handles asynchronous tasks (API calls, timers) without blocking the UI using **Promises** and **async/await**.\n\nExample:\nasync function load() {\n  const res = await fetch(url);\n  return await res.json();\n}",
    hi: "JavaScript mein **Promises** aur **async/await** use hote hain taaki API calls ya timers main thread ko block na karein.\n\n`await` promise complete hone ka wait karta hai bina code ko messy callbacks mein dale.",
    example: "Always wrap `await fetch(...)` in `try { ... } catch (err) { ... }` to handle network errors!",
  },
  {
    id: "rest api",
    match: /\bapi|rest|http|backend|express|node\b/i,
    en: "A **REST API** lets your frontend talk to a backend server using HTTP methods:\n• `GET` (read data)\n• `POST` (create)\n• `PUT/PATCH` (update)\n• `DELETE` (remove)\nResponses usually return JSON with status codes like `200`, `201`, `400`, `404`.",
    hi: "**REST API** frontend aur backend ke beech bridge hai HTTP methods ke through:\n• `GET` data laane ke liye\n• `POST` naya data bhejne ke liye\n• `PUT/PATCH` update aur `DELETE` hatane ke liye.",
    example: "POST /api/login with { email, password } -> Server validates & returns 200 OK + session cookie.",
  },
  {
    id: "python",
    match: /\bpython|django|flask|pandas|numpy\b/i,
    en: "Python is clean, beginner-friendly, and dominant in **AI/ML, Backend (FastAPI/Django), and Automation**.\nStart with: variables, lists/dicts, functions, OOP, and then pick either Web (FastAPI) or AI (NumPy/Pandas/Scikit-Learn).",
    hi: "Python syntax bahut easy hai aur **AI/ML, Backend (Django/FastAPI), aur Automation** mein sabse zyada use hoti hai.\nStart karo: lists, dicts, functions, aur phir projects banao!",
    example: "List comprehension: squares = [x*x for x in range(1, 6)] -> [1, 4, 9, 16, 25]",
  },
  {
    id: "hackathon",
    match: /\bhackathon|sih|smart india|teamforge|idea|project idea\b/i,
    en: "To win hackathons like **SIH** or **Tata Imagination**:\n1. Pick a real pain point with measurable impact.\n2. Build a working live prototype (don't spend 80% time on slides).\n3. Team up via **TeamForge**: 1 Frontend, 1 Backend, 1 AI/ML, 1 UI/Pitch lead.",
    hi: "Hackathon (jaise **SIH 2025**) jeetne ke 3 golden rules:\n1. Real problem solve karo jiska demo dikh sake.\n2. Working prototype par focus karo, sirf PPT par nahi.\n3. **TeamForge** par balanced squad banao (Frontend + Backend + AI/Design).",
    example: "Hot ideas: AI Campus Placement Coach, Smart Crop/Waste Vision App, or FinTech Student Budgeter.",
  },
  {
    id: "sql",
    match: /\bsql|database|mysql|postgres|mongodb\b/i,
    en: "**SQL vs NoSQL**:\n• SQL (PostgreSQL/MySQL): Structured tables, strict schema, ACID transactions, JOINs.\n• NoSQL (MongoDB): Flexible JSON documents, great for rapid prototyping.",
    hi: "**SQL vs NoSQL**:\n• SQL (MySQL/Postgres) mein data tables/rows mein hota hai — banking/orders ke liye best.\n• NoSQL (MongoDB) mein JSON documents hote hain — flexible schemas ke liye fast hai.",
    example: "SELECT name, score FROM users WHERE score > 80 ORDER BY score DESC;",
  },
];

const QUIZ_BANK = [
  {
    q: "What is the worst-case time complexity of Binary Search on a sorted array of size N?",
    options: ["A) O(N)", "B) O(log N)", "C) O(N log N)", "D) O(1)"],
    correct: "b",
    explain: "Correct! Binary Search cuts the search interval in half on each step, giving O(log N).",
  },
  {
    q: "Which React hook is used to run side effects like fetching data after a component renders?",
    options: ["A) useState", "B) useRef", "C) useEffect", "D) useMemo"],
    correct: "c",
    explain: "Spot on! `useEffect` handles side effects such as API calls, subscriptions, and timers.",
  },
  {
    q: "Which data structure uses FIFO (First In, First Out) order — commonly used in BFS?",
    options: ["A) Stack", "B) Queue", "C) Hash Map", "D) Binary Tree"],
    correct: "b",
    explain: "Yes! A Queue follows FIFO and is the standard structure for Breadth-First Search (BFS).",
  },
];

const SKILL_CATALOG = [
  { match: /full[\s-]?stack|mern|web dev|website|html|css/i, label: "Full-Stack Web Development" },
  { match: /\breact\b|next\.?js/i, label: "React & Modern Frontend" },
  { match: /\bnode\.?js\b|express|backend/i, label: "Backend Development (Node.js & APIs)" },
  { match: /\bjavascript\b|\bjs\b|typescript/i, label: "JavaScript & TypeScript" },
  { match: /\bdsa\b|data structure|algorithm|placement|coding interview|leetcode/i, label: "DSA & Coding Interviews" },
  { match: /\bc\+\+\b|\bcpp\b/i, label: "C++ & DSA Foundations" },
  { match: /\bjava\b|spring/i, label: "Java & Backend Engineering" },
  { match: /\bai\b|\bml\b|machine learning|deep learning|data science|genai/i, label: "Python, AI & Machine Learning" },
  { match: /\bpython\b/i, label: "Python Programming" },
  { match: /android|kotlin/i, label: "Android Development (Kotlin)" },
  { match: /flutter|react native|mobile app|app dev/i, label: "Mobile App Development" },
  { match: /cyber[\s-]?security|ethical hacking|hacking/i, label: "Cybersecurity & Ethical Hacking" },
  { match: /cloud|aws|devops|docker|kubernetes/i, label: "Cloud & DevOps" },
  { match: /\bsql\b|database|mongodb|postgres/i, label: "SQL & Databases" },
  { match: /ui[\s/]?ux|figma|design/i, label: "UI/UX Design" },
  { match: /blockchain|web3|solidity/i, label: "Blockchain & Web3" },
  { match: /\brust\b/i, label: "Rust Programming" },
  { match: /\bgolang\b|\bgo\b/i, label: "Go (Golang) Backend" },
];

const aiMemory = { lastConcept: null, activeQuiz: null, quizIndex: 0 };

export function isHinglishText(text) {
  return /\b(mujhe|mera|meri|kya|kaise|hai|hoon|hu|sikhna|seekhna|batao|samjhao|karna|chahiye|bhai|yaar|aur|nahi|nhi|banao|bolo|haan|ha|acha|theek|kuch|ko|se|mein|par|krna|sikho|sikha|padhna)\b/i.test(
    text
  );
}

export function getDevPrepSessionId() {
  try {
    let sid = sessionStorage.getItem(STORAGE_KEYS.AI_SESSION);
    if (!sid) {
      sid = `devprep-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      sessionStorage.setItem(STORAGE_KEYS.AI_SESSION, sid);
    }
    return sid;
  } catch {
    return "devprep-default-session";
  }
}

export async function callDevPrepAI({ chatInput, section, userName = "Developer", context = {}, signal }) {
  try {
    const headers = { "Content-Type": "application/json" };
    const token = getAuthToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const res = await fetch("/api/devprep-ai", {
      method: "POST",
      headers,
      credentials: "same-origin",
      signal,
      body: JSON.stringify({
        chatInput,
        sessionId: getDevPrepSessionId(),
        section,
        userName,
        context,
      }),
    });
    if (!res.ok) return { ok: false };
    const json = await res.json();
    if (json && json.ok && json.data && typeof json.data.reply === "string") {
      return { ok: true, data: json.data };
    }
    return { ok: false, error: json && json.error };
  } catch (err) {
    if (err && err.name === "AbortError") return { ok: false, aborted: true };
    return { ok: false };
  }
}

export function extractSkillTopic(text) {
  const found = SKILL_CATALOG.find((item) => item.match.test(text));
  if (found) return found.label;
  const isQuestionOrSentence =
    /\b(kya|kaise|kaun|konsa|recommend|recomend|suggest|advice|first year|1st year|2nd year|second year|3rd year|third year|should i|can you|help me|confused|which|what|why|how|skill|skills)\b/i.test(
      text
    ) || text.split(/\s+/).length > 4;
  if (isQuestionOrSentence) return null;
  const cleaned = text.replace(/i want to learn|teach me|learn|roadmap for/gi, "").trim();
  if (!cleaned || cleaned.length < 2) return null;
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

export function detectLevelAndTimeline(text) {
  let level = "Beginner";
  if (/advanced|pro|expert|deep/i.test(text)) level = "Advanced";
  else if (/intermediate|basic.*done|thoda|some experience|medium/i.test(text)) level = "Intermediate";

  let timeline = "4 Weeks";
  const match = text.match(/(\d+)\s*(week|weeks|month|months|day|days|din|hafte)/i);
  if (match) {
    const unit = match[2].toLowerCase().startsWith("month")
      ? "Months"
      : match[2].toLowerCase().startsWith("day") || match[2].toLowerCase() === "din"
        ? "Days"
        : "Weeks";
    timeline = `${match[1]} ${unit}`;
  } else if (/2\s*week|fast/i.test(text)) {
    timeline = "2 Weeks";
  } else if (/8\s*week|2\s*month/i.test(text)) {
    timeline = "8 Weeks";
  }
  return { level, timeline };
}

export function buildCustomModules(rawTopic, level, timeline) {
  const matched = ROADMAP_TEMPLATES.find((tpl) => tpl.match.test(rawTopic));
  if (matched) {
    return {
      title: matched.title,
      modules: matched.modules.map((m) => ({ ...m, done: false })),
    };
  }
  const cleanTopic =
    rawTopic
      .replace(
        /i want to learn|teach me|build a roadmap for|roadmap for|mujhe|sikhna hai|seekhna hai|sikhao|learn|from scratch|for placements|please/gi,
        ""
      )
      .trim() || "Software Engineering";
  const formatted = cleanTopic.charAt(0).toUpperCase() + cleanTopic.slice(1);
  return {
    title: formatted,
    modules: [
      {
        title: `Phase 1: Core Fundamentals of ${formatted}`,
        detail: `Set up your environment, master syntax/concepts, and build mini ${level.toLowerCase()} exercises.`,
        done: false,
      },
      {
        title: `Phase 2: Practical Patterns & Problem Solving`,
        detail: `Apply ${formatted} to real coding challenges and strengthen debugging & architecture habits.`,
        done: false,
      },
      {
        title: `Phase 3: Hands-On Guided Project`,
        detail: `Build a deployable ${formatted} project in ${timeline} with clean documentation.`,
        done: false,
      },
      {
        title: `Phase 4: Portfolio, Optimization & Interview Readiness`,
        detail: `Review best practices, optimize performance, and practice explaining your ${formatted} work.`,
        done: false,
      },
    ],
  };
}

function buildAdviceOrComparisonReply(text, firstName, hinglish) {
  if (/\bvs\b|or\b|better|farak|difference between/i.test(text)) {
    if (/python/i.test(text) && /java/i.test(text)) {
      return {
        text: hinglish
          ? `**Python vs Java**:\n• **Python**: Syntax bahut easy hai — 1st year beginners, AI/ML, aur fast scripting ke liye best.\n• **Java**: Placements, enterprise backend (Spring Boot), aur OOPs strong karne ke liye solid hai.\n\nAgar AI/ML ya jaldi start karna hai toh **Python** lo; agar backend/placements target hai toh **Java/C++** best rahega. Aap kaunsa choose karna chahoge?`
          : `**Python vs Java**:\n• **Python**: Super beginner-friendly, fastest for AI/ML, data science, and quick prototypes.\n• **Java**: Strong OOP discipline, widely used in enterprise backends and campus placements.\n\nWhich direction sounds closer to your goal?`,
        replies: ["Python Programming", "Java & Backend Engineering", "C++ & DSA Foundations"],
      };
    }
    if (/web/i.test(text) && /(app|android|mobile|flutter)/i.test(text)) {
      return {
        text: hinglish
          ? `**Web Dev vs App Dev**:\n• **Web Dev (HTML, CSS, JS, React)**: Seekhna easy hai, har laptop par chalta hai, aur hackathon + freelance projects jaldi bante hain.\n• **App Dev (Kotlin / Flutter)**: Phone apps banane mein maza aata hai aur mobile internships ke liye badhiya hai.\n\n1st year mein ho toh **Web Development** se start karna fastest rehta hai! Kya hum Web Dev ka roadmap banayein?`
          : `**Web Dev vs App Dev**:\n• **Web Dev**: Fastest to learn, works on every device, huge demand in hackathons and internships.\n• **App Dev**: Great if you love mobile experiences (Kotlin or Flutter).\n\nWant to start with Web Development or Mobile App Dev?`,
        replies: ["Full-Stack Web Development", "Mobile App Development"],
      };
    }
  }
  if (/first year|1st year|fresher|abhi start|starting college/i.test(text)) {
    return {
      text: hinglish
        ? `1st year mein coding start karna bahut smart step hai ${firstName}! 👍\n\nMere top 3 recommendations:\n1. **C++ ya Python + Basic Logic**\n2. **Web Development (HTML, CSS, JS, React)**\n3. **Git & GitHub**\n\nBatao inme se kaunsi skill seekhna chahoge?`
        : `Starting in your 1st year is the best advantage you can have, ${firstName}! 👍 Top 3 recommendations:\n\n1. **Python or C++ Basics**\n2. **Web Development (HTML, CSS, JS, React)**\n3. **Git & GitHub**\n\nWhich one excites you most?`,
      replies: ["Full-Stack Web Development", "Python Programming", "C++ & DSA Foundations", "Python, AI & Machine Learning"],
    };
  }
  if (/2nd year|second year|3rd year|third year|final year|4th year|internship|placement|job/i.test(text)) {
    return {
      text: hinglish
        ? `Internships aur placements ke liye best combo:\n1. **DSA (Arrays, Trees, Graphs, DP)**\n2. **Ek Development Stack** (Full-Stack Web Dev ya Backend/AI)\n3. **Mock Interviews & Hackathons**\n\nPehle **DSA** par focus karein ya **Full-Stack Web Dev** par?`
        : `For internships and placements, the winning combo is:\n1. **DSA** (online assessments & coding interviews)\n2. **One Development Stack** with 2 deployed projects\n\nWhich track should we build first?`,
      replies: ["DSA & Coding Interviews", "Full-Stack Web Development", "Python, AI & Machine Learning"],
    };
  }
  if (/freelanc|earn|paise|money|client/i.test(text)) {
    return {
      text: hinglish
        ? `Freelancing ke liye fastest skills:\n1. **Frontend / Full-Stack Web Dev (React / Next.js)**\n2. **UI/UX Design (Figma)**\n3. **Python Automation / AI Chatbots**`
        : `Fastest skills to start freelancing:\n1. **React / Next.js Web Development**\n2. **UI/UX Design with Figma**\n3. **Python Automation & AI Integrations**`,
      replies: ["Full-Stack Web Development", "UI/UX Design", "Python Programming"],
    };
  }
  return {
    text: hinglish
      ? `Bilkul ${firstName}, main aapki help karta hoon! Aapka interest kis cheez mein hai — **Websites**, **Mobile Apps**, **AI / Data Science**, ya **DSA**?`
      : `I'd love to help you choose, ${firstName}! Tell me what excites you most — **Websites**, **Mobile Apps**, **AI & Machine Learning**, or **DSA**?`,
    replies: ["Full-Stack Web Development", "Python, AI & Machine Learning", "DSA & Coding Interviews", "Mobile App Development"],
  };
}

export function buildGeneralAgentReply(rawText, fullName = "Developer") {
  const text = String(rawText || "").trim();
  const hinglish = isHinglishText(text);
  const firstName = (fullName || "Developer").split(" ")[0];

  if (aiMemory.activeQuiz && /^[abcd]\b/i.test(text)) {
    const choice = text.trim()[0].toLowerCase();
    const quiz = aiMemory.activeQuiz;
    aiMemory.activeQuiz = null;
    if (choice === quiz.correct) {
      return {
        text: hinglish ? `Bilkul sahi ${firstName}! ${quiz.explain}` : `Nice work, ${firstName}! ${quiz.explain}`,
        replies: ["Another quiz question", "Explain another concept"],
      };
    }
    return {
      text: hinglish
        ? `Close try! Sahi answer **${quiz.correct.toUpperCase()}** hai. ${quiz.explain}`
        : `Good try! The correct answer is **${quiz.correct.toUpperCase()}**. ${quiz.explain}`,
      replies: ["Another quiz question", "Explain this more"],
    };
  }

  if (/^(hi+|hello+|hey+|hii+|namaste|hola|good (morning|evening|afternoon)|kya haal|kaise ho|how are you)\b/i.test(text)) {
    return {
      text: hinglish
        ? `Hey ${firstName}! Main bilkul badhiya hoon. Batao aaj kya help karun — concept samjhana hai, code debug karna hai, ya SkillPath AI mein roadmap banana hai?`
        : `Hey ${firstName}! I'm doing great and ready to help. Would you like to understand a concept, debug some code, take a quick quiz, or plan a learning roadmap?`,
      replies: ["Explain Recursion", "Quiz me", "Suggest a learning path"],
    };
  }

  if (/who are you|what can you do|tum kaun|kya kar sakte/i.test(text)) {
    return {
      text: hinglish
        ? `Main DevPrep AI Agent hoon!\n1. Coding & DSA concepts samjha sakta hoon\n2. Code errors debug karne mein help\n3. Quick quizzes\n4. SkillPath AI mein custom roadmap banana.`
        : `I'm the DevPrep AI Agent! I can:\n1. Explain DSA, Web Dev, Python, and System Design\n2. Help debug code and analyze complexity\n3. Run interactive coding quizzes\n4. Build a personalized learning roadmap in SkillPath AI.`,
      replies: ["Explain Binary Search", "Quiz me", "Help with my code"],
    };
  }

  if (/^(thanks|thank you|thx|shukriya|dhanyawad|nice|awesome|cool|ok|okay|done|great)\b/i.test(text)) {
    return {
      text: hinglish ? `Anytime ${firstName}! Koi aur doubt ho toh seedha pooch lena.` : `Anytime, ${firstName}! Let me know whenever you want to dive into the next topic.`,
      replies: ["Quiz me", "Give me a practice problem"],
    };
  }

  if (/quiz|test me|another quiz|question do|practice problem|mcq/i.test(text)) {
    const quiz = QUIZ_BANK[aiMemory.quizIndex % QUIZ_BANK.length];
    aiMemory.quizIndex += 1;
    aiMemory.activeQuiz = quiz;
    return {
      text: `Quick Challenge:\n${quiz.q}\n\n${quiz.options.join("\n")}\n\nTap or type A, B, C, or D!`,
      replies: ["A", "B", "C", "D"],
    };
  }

  if (aiMemory.lastConcept && /example|aur|simpler|easy|detail|more/i.test(text)) {
    return {
      text: `${aiMemory.lastConcept.example}\n\nWant to test yourself on this or explore another topic?`,
      replies: ["Quiz me", "Explain another concept"],
    };
  }

  const topicHit = KNOWLEDGE_BASE.find((entry) => entry.match.test(text));
  if (topicHit) {
    aiMemory.lastConcept = topicHit;
    return {
      text: hinglish ? topicHit.hi : topicHit.en,
      replies: ["Give an example", "Quiz me", "Open SkillPath AI"],
    };
  }

  if (/debug|error|bug|fix|help with my code|[{};()]|console\.log|def |function /i.test(text)) {
    const hasSnippet = /[{};()]|def |function |=>|for\s*\(|while\s*\(/i.test(text);
    if (hasSnippet) {
      const hints = [];
      if (/if\s*\([^=]*=[^=]/i.test(text)) hints.push("Check assignment `=` vs comparison `===` inside your `if` condition.");
      if (/for\s*\([^;]*;[^;]*<=[^;]*\.length/i.test(text)) hints.push("Watch out for `<= array.length` — it can cause an out-of-bounds read.");
      if (/while\s*\(/i.test(text) && !/break|return|\+\+|--/i.test(text)) hints.push("Make sure your `while` loop updates its condition so it doesn't run infinitely.");
      const hintText = hints.length > 0 ? hints.join("\n• ") : "Check edge cases (empty input, null/undefined, or off-by-one bounds).";
      return {
        text: hinglish
          ? `Maine aapka code dekha:\n• ${hintText}\n\nExact error message bataoge toh main exact line fix bata dunga!`
          : `I looked at your snippet:\n• ${hintText}\n\nShare the exact error output if you want me to trace it line by line!`,
        replies: ["Explain time complexity", "Quiz me"],
      };
    }
    return {
      text: hinglish
        ? "Bilkul! Apna code snippet aur error yahan paste karo — main line-by-line check kar dunga."
        : "Sure! Paste your code snippet and the error output here — I'll help trace the bug and complexity.",
      replies: ["Explain time complexity", "Give me a practice problem"],
    };
  }

  if (/explain this concept|suggest a learning path/i.test(text)) {
    if (/learning path/i.test(text)) {
      return {
        text: "To build a personalized step-by-step roadmap, head to **SkillPath AI** in the sidebar and tell the agent what skill you want to learn!",
        replies: ["Open SkillPath AI", "Explain Graph BFS/DFS"],
      };
    }
    return {
      text: "Which concept would you like me to explain? You can ask about Recursion, Binary Search, DP, React Hooks, REST APIs, Python, or SQL!",
      replies: ["Explain Recursion", "Explain REST API", "Explain React Hooks"],
    };
  }

  if (
    /recommend|recomend|suggest|advice|confused|konsa|kaun sa|konsi|kaunsi|kya sikhu|kya seekhu|first year|1st year|2nd year|second year|3rd year|third year|final year|4th year|internship|freelanc|\bvs\b|which is better/i.test(
      text
    )
  ) {
    return buildAdviceOrComparisonReply(text, firstName, hinglish);
  }

  return {
    text: hinglish
      ? `"${text}" ek achha topic hai! Iska concept samajhna chahte ho, code example, ya SkillPath AI mein roadmap banana chahte ho?`
      : `Good question about "${text}"! Would you like me to break down its core concepts, show a code example, or turn it into a custom learning roadmap in SkillPath AI?`,
    replies: ["Open SkillPath AI", "Quiz me", "Explain Recursion"],
  };
}
