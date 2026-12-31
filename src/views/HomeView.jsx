import { useApp } from "../context/AppContext";

export default function HomeView() {
  const { hasAccess, navigateTo, openLoginPage, scrollToLandingSection } = useApp();

  const handleNavClick = (e) => {
    const target = e.currentTarget.getAttribute("data-nav");
    if (target) navigateTo(target);
  };
  const handleScrollClick = (e) => {
    const target = e.currentTarget.getAttribute("data-scroll-target");
    if (target) scrollToLandingSection(target);
  };

  return (
    <section className="view-section active-view" id="view-home">
      <div className="hero-backdrop">
        <div className="container hero-grid">
          
          <div className="hero-content">
            <div className="hero-pill">
              <span className="pill-sparkle" aria-hidden="true">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2L14.3 9.7L22 12L14.3 14.3L12 22L9.7 14.3L2 12L9.7 9.7L12 2Z" />
                </svg>
              </span>
              <span>DevPrep &bull; AI-Powered Student Developer Platform</span>
            </div>

            <h1 className="hero-title">
              Code. Compete.<br />
              Build. <span className="title-accent">Together.</span>
            </h1>

            <p className="hero-subtitle">
              Your all-in-one AI-powered launchpad for personalized learning roadmaps, DSA practice, hackathons, and developer teams.
            </p>

            <div className="hero-cta-row">
              <button type="button" className="btn-hero-primary" id="hero-start-btn" onClick={() => (hasAccess ? navigateTo("dashboard") : openLoginPage({ defaultMode: "signup" }))}>
                Start Your Dev Journey <span aria-hidden="true">&rarr;</span>
              </button>
              <button type="button" className="btn-hero-secondary" id="hero-opportunities-btn" onClick={() => navigateTo("opportunities")}>
                Explore Opportunities
              </button>
            </div>

            <p className="hero-footnote">Free for students &bull; No credit card required</p>
          </div>

          
          <div className="hero-mockup-wrap">
            <div className="dot-grid dot-grid-tl" aria-hidden="true"></div>
            <div className="dot-grid dot-grid-br" aria-hidden="true"></div>

            <div className="browser-window" aria-label="DevPrep Dashboard Preview">
              
              <div className="browser-chrome">
                <div className="window-dots">
                  <span className="dot red"></span>
                  <span className="dot yellow"></span>
                  <span className="dot green"></span>
                </div>
                <div className="window-nav-arrows" aria-hidden="true">
                  <span>&lsaquo;</span>
                  <span>&rsaquo;</span>
                </div>
                <div className="window-address">devprep.com/dashboard</div>
                <div className="window-tools" aria-hidden="true">
                  <span>&#8635;</span>
                </div>
              </div>

              
              <div className="mock-app">
                
                <aside className="mock-sidebar">
                  <div className="mock-brand">
                    <span className="mock-brand-icon">&lt;/&gt;</span>
                    <span>DevPrep</span>
                  </div>

                  <ul className="mock-nav">
                    <li className="active">
                      <span className="m-ico">&#8962;</span> Home
                    </li>
                    <li><span className="m-ico">&#9733;</span> SkillPath AI</li>
                    <li><span className="m-ico">&lt;/&gt;</span> Coding Arena</li>
                    <li><span className="m-ico">&#9873;</span> Opportunities</li>
                    <li><span className="m-ico">&#9881;</span> TeamForge</li>
                  </ul>

                  <div className="mock-divider"></div>

                  <ul className="mock-nav secondary">
                    <li><span className="m-ico">&#9673;</span> My Progress</li>
                    <li><span className="m-ico">&#9734;</span> Saved</li>
                    <li>
                      <span className="m-ico">&#9888;</span> Notifications
                      <span className="mock-badge-red">1</span>
                    </li>
                    <li><span className="m-ico">&#9881;</span> Settings</li>
                  </ul>

                  <div className="mock-promo-card">
                    <strong>Build Your Future</strong>
                    <p>Level up with skills, hackathons &amp; team projects</p>
                    <span className="mock-promo-btn">View Plans</span>
                  </div>

                  <div className="mock-user-card">
                    <span className="mock-avatar" aria-hidden="true">
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                    </span>
                    <div className="mock-user-lines">
                      <strong>User</strong>
                      <span className="mock-redact-line" aria-hidden="true"></span>
                    </div>
                  </div>
                </aside>

                
                <div className="mock-canvas">
                  
                  <div className="mock-topbar">
                    <div className="mock-search">
                      <span>&#128269;</span>
                      <span>Search for hackathons, internships, coding challenges, or teams...</span>
                    </div>
                    <div className="mock-topbar-right">
                      <span className="mock-icon-btn">&#128276;<i className="tiny-dot"></i></span>
                      <span className="mock-icon-btn">&#127942;</span>
                      <span className="mock-top-user">
                        <span className="mock-avatar sm" aria-hidden="true">
                          <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                        </span>
                        <span>User</span>
                      </span>
                    </div>
                  </div>

                  
                  <div className="mock-grid">
                    
                    <div className="mock-card">
                      <div className="mock-card-head">
                        <div className="mock-card-title">
                          <span className="mini-tag-icon purple">&#10022;</span>
                          <span>SkillPath AI</span>
                        </div>
                        <span className="mini-pill purple">Learning Path</span>
                      </div>

                      <div className="mock-roadmap-flow">
                        <div className="roadmap-node main-node">
                          <strong>SkillPath AI</strong>
                          <span>Personalized learning paths &amp; career tracks</span>
                        </div>
                        <div className="roadmap-track">
                          <div className="track-step done">
                            <span className="step-dot">&#10003;</span>
                            <div>
                              <strong>SkillPath AI</strong>
                              <span>DSA Foundations</span>
                            </div>
                          </div>
                          <div className="track-line"></div>
                          <div className="track-step active">
                            <span className="step-dot">2</span>
                            <div>
                              <strong>SkillPath AI</strong>
                              <span>Graphs &amp; DP</span>
                            </div>
                          </div>
                          <div className="track-line"></div>
                          <div className="track-step">
                            <span className="step-dot">3</span>
                            <div>
                              <strong>Daily Challenge</strong>
                              <span>System Design</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    
                    <div className="mock-card">
                      <div className="mock-card-head">
                        <div className="mock-card-title">
                          <span className="mini-tag-icon teal">&lt;/&gt;</span>
                          <span>Coding Arena</span>
                        </div>
                        <span className="mini-pill green">Daily Challenge</span>
                      </div>
                      <p className="mock-card-sub">Practice DSA, solve algorithmic problems and compete</p>

                      <div className="mock-stats-grid">
                        <div className="mock-stat">
                          <span className="stat-ico green">&#10003;</span>
                          <div>
                            <strong>3</strong>
                            <span>Courses Completed</span>
                          </div>
                        </div>
                        <div className="mock-stat">
                          <span className="stat-ico blue">&#9670;</span>
                          <div>
                            <strong>12</strong>
                            <span>Problems Solved</span>
                          </div>
                        </div>
                        <div className="mock-stat">
                          <span className="stat-ico purple">&#9878;</span>
                          <div>
                            <strong>2</strong>
                            <span>Active Teams</span>
                          </div>
                        </div>
                        <div className="mock-stat">
                          <span className="stat-ico amber">&#9733;</span>
                          <div>
                            <strong>1</strong>
                            <span>Hackathons Won</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    
                    <div className="mock-card">
                      <div className="mock-card-head">
                        <div className="mock-card-title">
                          <span className="mini-tag-icon amber">&#127942;</span>
                          <span>Hackathons</span>
                        </div>
                        <span className="mini-link">View All &rsaquo;</span>
                      </div>

                      <div className="mock-hackathons-row">
                        <div className="mini-hack-card">
                          <div className="hack-banner dark">
                            <span>Twilio Voice<br />AI Hackathon</span>
                          </div>
                          <div className="hack-body">
                            <strong>Twilio Voice AI Hackathon</strong>
                            <div className="hack-tags">
                              <span>AI / ML</span><span>Online</span>
                            </div>
                            <p>Ends: 25 Jan 2027</p>
                            <p className="prize">Prize: $30,000</p>
                            <span className="hack-btn">View Details</span>
                          </div>
                        </div>

                        <div className="mini-hack-card">
                          <div className="hack-banner blue">
                            <span>AGENTIC<br />WEB</span>
                          </div>
                          <div className="hack-body">
                            <strong>Open Agentic Web Challenge</strong>
                            <div className="hack-tags">
                              <span>AI Agents</span><span>Online</span>
                            </div>
                            <p>Ends: 11 Jan 2027</p>
                            <p className="prize">Prize: $10,000</p>
                            <span className="hack-btn">View Details</span>
                          </div>
                        </div>

                        <div className="mini-hack-card">
                          <div className="hack-banner light">
                            <span className="google-word">
                              <b className="g-b">C</b><b className="g-r">l</b><b className="g-y">o</b><b className="g-b">u</b><b className="g-g">d</b><b className="g-r">9</b>
                            </span>
                          </div>
                          <div className="hack-body">
                            <strong>Cloud9 x JetBrains 2026</strong>
                            <div className="hack-tags">
                              <span>Tech</span><span>Online</span>
                            </div>
                            <p>Ends: 12 Jan 2027</p>
                            <p className="prize">Prize: $25,000</p>
                            <span className="hack-btn">View Details</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    
                    <div className="mock-card stack-card">
                      <div className="mock-subblock">
                        <div className="mock-card-head">
                          <div className="mock-card-title">
                            <span className="mini-tag-icon rose">&#128101;</span>
                            <span>TeamForge</span>
                          </div>
                          <span className="mini-link">View All &rsaquo;</span>
                        </div>
                        <div className="mini-list-row">
                          <div>
                            <strong>JustCodeIt Hackathon</strong>
                            <span>26 Dec 2026</span>
                          </div>
                          <span className="mini-status orange">3 days left</span>
                        </div>
                        <div className="mini-list-row">
                          <div>
                            <strong>Kaggle S6E12 Challenge</strong>
                            <span>31 Dec 2026</span>
                          </div>
                          <span className="mini-status green">8 days left</span>
                        </div>
                      </div>

                      <div className="mock-subblock">
                        <div className="mock-card-head">
                          <div className="mock-card-title">
                            <span className="mini-tag-icon purple">&#129302;</span>
                            <span>DevPrep AI Mentor</span>
                          </div>
                          <span className="mini-link">View All &rsaquo;</span>
                        </div>
                        <div className="mini-list-row">
                          <div>
                            <strong>Microsoft Learn Program</strong>
                            <span>Updated</span>
                          </div>
                          <span className="mini-status green">14 days ago</span>
                        </div>
                        <div className="mini-list-row">
                          <div>
                            <strong>Google GDG Registrations</strong>
                            <span>Active</span>
                          </div>
                          <span className="mini-status green">14 days ago</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      
      <div className="container feature-cards-section">
        <div className="feature-cards-grid">
          <button type="button" className="feature-card card-purple" data-scroll-target="landing-skillpath" onClick={handleScrollClick}>
            <div className="fc-top">
              <span className="fc-icon purple">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 4.44-2.54Z" />
                  <path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-4.44-2.54Z" />
                </svg>
              </span>
              <span className="fc-badge purple">AI</span>
            </div>
            <h3>SkillPath AI</h3>
            <p>Personalized learning roadmaps, conversational mentoring &amp; career track tracking.</p>
          </button>

          <button type="button" className="feature-card card-teal" data-scroll-target="landing-arena" onClick={handleScrollClick}>
            <div className="fc-top">
              <span className="fc-icon teal">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="16 18 22 12 16 6"></polyline>
                  <polyline points="8 6 2 12 8 18"></polyline>
                </svg>
              </span>
              <span className="fc-badge teal">Practice</span>
            </div>
            <h3>Coding Arena</h3>
            <p>100 DSA problems, live contests, multi-language playground &amp; AI mock interviews.</p>
          </button>

          <button type="button" className="feature-card card-amber" data-scroll-target="landing-opportunities" onClick={handleScrollClick}>
            <div className="fc-top">
              <span className="fc-icon amber">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
                  <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
                  <path d="M4 22h16" />
                  <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
                  <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
                  <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
                </svg>
              </span>
              <span className="fc-badge amber">Discover</span>
            </div>
            <h3>Opportunities</h3>
            <p>Hackathons, internships, fellowships &amp; tech jobs with direct official links.</p>
          </button>

          <button type="button" className="feature-card card-rose" data-scroll-target="landing-teamforge" onClick={handleScrollClick}>
            <div className="fc-top">
              <span className="fc-icon rose">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              </span>
              <span className="fc-badge rose">Collaborate</span>
            </div>
            <h3>TeamForge</h3>
            <p>Collaborate, form hackathon squads &amp; build real-world projects.</p>
          </button>
        </div>
      </div>

      
      <section className="landing-feature-section" id="landing-skillpath" aria-labelledby="landing-skillpath-title">
        <div className="container lf-grid">
          <div className="lf-copy">
            <span className="lf-eyebrow slate">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5Z"></path>
              </svg>
              SkillPath AI
            </span>
            <h2 id="landing-skillpath-title">Build a Custom Learning Roadmap Just by Chatting</h2>
            <p className="lf-desc">
              No generic one-size-fits-all syllabus. Talk with the bilingual (English &amp; Hinglish) SkillPath AI Agent about your target role, current level, and available weeks &mdash; or build your own roadmap manually with custom modules tracked right beside your chat.
            </p>
            <ul className="lf-list">
              <li>
                <span className="lf-check slate" aria-hidden="true">&#10003;</span>
                <span>Conversational mentor tailored for Full-Stack, DSA, Python AI/ML, and Android</span>
              </li>
              <li>
                <span className="lf-check slate" aria-hidden="true">&#10003;</span>
                <span>Step-by-step weekly modules with manual add-module support &amp; completion tracking</span>
              </li>
              <li>
                <span className="lf-check slate" aria-hidden="true">&#10003;</span>
                <span>Reset or refine your plan anytime as your goals and schedule evolve</span>
              </li>
            </ul>
            <div className="lf-actions">
              <button type="button" className="btn-hero-primary" data-nav="skillpath" onClick={handleNavClick}>
                Try SkillPath AI <span aria-hidden="true">&rarr;</span>
              </button>
            </div>
          </div>

          <div className="lf-visual">
            <div className="lf-visual-card slate">
              <div className="lf-card-head">
                <div className="lf-card-title">
                  <span className="lf-mini-ico slate">&#10022;</span>
                  <strong>SkillPath AI Agent</strong>
                </div>
                <span className="fc-badge purple">Live Plan</span>
              </div>
              <div className="lf-chat-preview">
                <div className="lf-bubble user">Prepare me for DSA &amp; coding interviews in 6 weeks</div>
                <div className="lf-bubble bot">Got it! Here&rsquo;s a 6-week roadmap covering Arrays, Trees, Graphs &amp; DP with daily Arena targets.</div>
              </div>
              <div className="lf-roadmap-preview">
                <div className="lf-rm-top">
                  <strong>DSA &amp; Placements Track</strong>
                  <span>33% Done</span>
                </div>
                <div className="lf-progress-track">
                  <div className="lf-progress-fill" style={{"width":"33%"}}></div>
                </div>
                <div className="lf-rm-steps">
                  <div className="lf-rm-step done">
                    <span className="lf-rm-dot">&#10003;</span>
                    <div>
                      <strong>Week 1&ndash;2: Foundations</strong>
                      <span>Arrays, Hashing &amp; Two Pointers</span>
                    </div>
                  </div>
                  <div className="lf-rm-step active">
                    <span className="lf-rm-dot">2</span>
                    <div>
                      <strong>Week 3&ndash;4: Core Structures</strong>
                      <span>Stacks, Linked Lists, Trees &amp; Graphs</span>
                    </div>
                  </div>
                  <div className="lf-rm-step">
                    <span className="lf-rm-dot">3</span>
                    <div>
                      <strong>Week 5&ndash;6: Interviews</strong>
                      <span>Dynamic Programming &amp; Mock Contests</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-feature-section alt-bg" id="landing-arena" aria-labelledby="landing-arena-title">
        <div className="container lf-grid reverse">
          <div className="lf-visual">
            <div className="lf-visual-card teal">
              <div className="lf-card-head">
                <div className="lf-card-title">
                  <span className="lf-mini-ico teal">&lt;/&gt;</span>
                  <strong>Coding Arena IDE</strong>
                </div>
                <span className="fc-badge teal">100 Problems</span>
              </div>
              <div className="lf-arena-stats">
                <div className="lf-stat-pill easy"><strong>Easy</strong><span>Arrays &amp; Strings</span></div>
                <div className="lf-stat-pill med"><strong>Medium</strong><span>Trees &amp; Graphs</span></div>
                <div className="lf-stat-pill hard"><strong>Hard</strong><span>DP &amp; Design</span></div>
              </div>
              <div className="lf-code-window" aria-hidden="true">
                <div className="lf-code-bar">
                  <div className="window-dots">
                    <span className="dot red"></span>
                    <span className="dot yellow"></span>
                    <span className="dot green"></span>
                  </div>
                  <span className="lf-code-lang">JavaScript &bull; Python &bull; C++ &bull; Java</span>
                </div>
                <pre className="lf-code-body"><code><span className="ck">function</span> <span className="cf">twoSum</span>(nums, target) {"{"}
  <span className="ck">const</span> seen = <span className="ck">new</span> Map();
  <span className="ck">for</span> (<span className="ck">let</span> i = <span className="cn">0</span>; i &lt; nums.length; i++) {"{"}
    <span className="ck">const</span> diff = target - nums[i];
    <span className="ck">if</span> (seen.has(diff)) <span className="ck">return</span> [seen.get(diff), i];
    seen.set(nums[i], i);
  {"}"}
{"}"}</code></pre>
                <div className="lf-code-foot">
                  <span className="lf-pass-badge">&#10003; All test cases passed</span>
                  <span className="lf-runtime">O(n) time &bull; O(n) space</span>
                </div>
              </div>
            </div>
          </div>

          <div className="lf-copy">
            <span className="lf-eyebrow teal">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="16 18 22 12 16 6"></polyline>
                <polyline points="8 6 2 12 8 18"></polyline>
              </svg>
              Coding Arena
            </span>
            <h2 id="landing-arena-title">Master DSA With 100 Problems, Contests, Playground &amp; AI Interviews</h2>
            <p className="lf-desc">
              Filter by difficulty, status, or topic across 100 interview-ready DSA problems with daily streak tracking and a split-screen IDE. Then expand your prep with live contests, a multi-file coding playground, cross-platform question tracking, and AI mock interviews.
            </p>
            <ul className="lf-list">
              <li>
                <span className="lf-check teal" aria-hidden="true">&#10003;</span>
                <span>In-browser judge &amp; optimal editorials for JavaScript, Python, C++, and Java</span>
              </li>
              <li>
                <span className="lf-check teal" aria-hidden="true">&#10003;</span>
                <span>Real-time Contests dashboard with rating history graph &amp; custom contest logging</span>
              </li>
              <li>
                <span className="lf-check teal" aria-hidden="true">&#10003;</span>
                <span>AI Mock Interview room with voice, resume upload, DSA coding &amp; detailed reports</span>
              </li>
            </ul>
            <div className="lf-actions">
              <button type="button" className="btn-hero-primary" data-nav="arena" onClick={handleNavClick}>
                Open Coding Arena <span aria-hidden="true">&rarr;</span>
              </button>
            </div>
          </div>
        </div>

        
        <div className="container lf-suite-wrap">
          <div className="lf-suite-head">
            <span className="lf-eyebrow slate">Complete Coding Arena Suite</span>
            <h3>Four Integrated Prep Tools Beyond the Problem List</h3>
          </div>
          <div className="lf-suite-grid">
            <button type="button" className="lf-suite-card" data-nav="arena-contests" onClick={handleNavClick}>
              <div className="lf-suite-top">
                <span className="lf-mini-ico amber">&#127942;</span>
                <span className="fc-badge amber">Live Sync</span>
              </div>
              <h4>Contests &amp; Rating Graph</h4>
              <p>Track live, upcoming, and past contests, log your ranks, and visualize rating progression over time.</p>
              <span className="lf-suite-link">Open Contests &rarr;</span>
            </button>

            <button type="button" className="lf-suite-card" data-nav="arena-playground" onClick={handleNavClick}>
              <div className="lf-suite-top">
                <span className="lf-mini-ico teal">&gt;_</span>
                <span className="fc-badge teal">Multi-Lang IDE</span>
              </div>
              <h4>Coding Playground</h4>
              <p>Multi-file workspace with C, C++, Java, Python &amp; JS execution, stdin/stdout, test cases &amp; AI copilot.</p>
              <span className="lf-suite-link">Launch Playground &rarr;</span>
            </button>

            <button type="button" className="lf-suite-card" data-nav="arena-ai-interview" onClick={handleNavClick}>
              <div className="lf-suite-top">
                <span className="lf-mini-ico slate">&#129302;</span>
                <span className="fc-badge purple">Voice + Resume</span>
              </div>
              <h4>AI Mock Interview</h4>
              <p>Company-targeted DSA, system design &amp; behavioral sessions with voice/TTS, scoring &amp; study plans.</p>
              <span className="lf-suite-link">Start Mock Interview &rarr;</span>
            </button>

            <button type="button" className="lf-suite-card" data-nav="arena" onClick={handleNavClick}>
              <div className="lf-suite-top">
                <span className="lf-mini-ico rose">&#128278;</span>
                <span className="fc-badge rose">Revision</span>
              </div>
              <h4>Question Tracker</h4>
              <p>Bookmark tricky questions across LeetCode, Codeforces, GFG &amp; more with notes and revision status.</p>
              <span className="lf-suite-link">Open Tracker &rarr;</span>
            </button>
          </div>
        </div>
      </section>

      <section className="landing-feature-section" id="landing-opportunities" aria-labelledby="landing-opportunities-title">
        <div className="container lf-grid">
          <div className="lf-copy">
            <span className="lf-eyebrow amber">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
                <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
                <path d="M4 22h16" />
                <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
              </svg>
              Opportunities
            </span>
            <h2 id="landing-opportunities-title">Live Hackathons, Internships &amp; Tech Jobs in One Feed</h2>
            <p className="lf-desc">
              Stop juggling ten open tabs to find your next competition or role. Switch cleanly between live hackathons and open jobs &amp; internships with category filters, keyword search, custom opportunity tracking, rich detail modals, and direct official links.
            </p>
            <ul className="lf-list">
              <li>
                <span className="lf-check amber" aria-hidden="true">&#10003;</span>
                <span>Separated Hackathons and Jobs &amp; Internships tabs with live feed sync</span>
              </li>
              <li>
                <span className="lf-check amber" aria-hidden="true">&#10003;</span>
                <span>Save favorites or add your own opportunities so you never miss a deadline</span>
              </li>
              <li>
                <span className="lf-check amber" aria-hidden="true">&#10003;</span>
                <span>Jump straight from any hackathon modal into TeamForge to recruit teammates</span>
              </li>
            </ul>
            <div className="lf-actions">
              <button type="button" className="btn-hero-primary" data-nav="opportunities" onClick={handleNavClick}>
                Explore Opportunities <span aria-hidden="true">&rarr;</span>
              </button>
            </div>
          </div>

          <div className="lf-visual">
            <div className="lf-visual-card amber">
              <div className="lf-card-head">
                <div className="lf-opp-tabs-mock">
                  <span className="active">Hackathons (15)</span>
                  <span>Jobs &amp; Internships (15)</span>
                </div>
                <span className="fc-badge amber">Live Sync</span>
              </div>
              <div className="lf-opp-list">
                <div className="lf-opp-item">
                  <div className="lf-opp-top">
                    <strong>Twilio Voice AI Hackathon</strong>
                    <span className="lf-status-live">Live Now</span>
                  </div>
                  <p>Build voice-first AI apps with real-time speech APIs &amp; LLM agents.</p>
                  <div className="lf-opp-meta">
                    <div className="lf-tag-row">
                      <span>AI / ML</span><span>Online</span>
                    </div>
                    <strong className="lf-prize">$30,000</strong>
                  </div>
                </div>
                <div className="lf-opp-item">
                  <div className="lf-opp-top">
                    <strong>Open Agentic Web Challenge</strong>
                    <span className="lf-status-live">Live Now</span>
                  </div>
                  <p>Create autonomous multi-step web agents for productivity &amp; social good.</p>
                  <div className="lf-opp-meta">
                    <div className="lf-tag-row">
                      <span>AI Agents</span><span>Web</span>
                    </div>
                    <strong className="lf-prize">$10,000</strong>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-feature-section alt-bg" id="landing-teamforge" aria-labelledby="landing-teamforge-title">
        <div className="container lf-grid reverse">
          <div className="lf-visual">
            <div className="lf-visual-card rose">
              <div className="lf-card-head">
                <div className="lf-card-title">
                  <span className="lf-mini-ico rose">&#128101;</span>
                  <strong>TeamForge Squads</strong>
                </div>
                <span className="fc-badge rose">Recruiting</span>
              </div>
              <div className="lf-team-list">
                <div className="lf-team-item">
                  <div className="lf-team-head">
                    <strong>NeuralNinjas &bull; AI Track</strong>
                    <span className="lf-slots">2 spots left</span>
                  </div>
                  <p>Building a real-time developer copilot for voice-guided debugging.</p>
                  <div className="lf-tag-row rose">
                    <span>Frontend</span><span>AI / ML</span><span>UI/UX</span>
                  </div>
                </div>
                <div className="lf-team-item">
                  <div className="lf-team-head">
                    <strong>ByteBuilders &bull; Web3 &amp; Web</strong>
                    <span className="lf-slots">1 spot left</span>
                  </div>
                  <p>Shipping an automated campus opportunity tracker before submission day.</p>
                  <div className="lf-tag-row rose">
                    <span>Backend</span><span>React</span>
                  </div>
                </div>
              </div>
              <div className="lf-manage-bar">
                <span>Your Teams</span>
                <div className="lf-manage-pills">
                  <span>Create Team</span>
                  <span>Edit Anytime</span>
                  <span>Delete</span>
                </div>
              </div>
            </div>
          </div>

          <div className="lf-copy">
            <span className="lf-eyebrow rose">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
              TeamForge
            </span>
            <h2 id="landing-teamforge-title">Find Your Hackathon Squad &amp; Manage Team Listings</h2>
            <p className="lf-desc">
              Great projects happen with the right teammates. Browse open Team Listings filtered by role or hackathon, apply in one click, or publish your own squad listing to recruit frontend, backend, AI/ML, UI/UX, or app developers.
            </p>
            <ul className="lf-list">
              <li>
                <span className="lf-check rose" aria-hidden="true">&#10003;</span>
                <span>Role-based filtering across Frontend, Backend, AI/ML, UI/UX, and App Dev</span>
              </li>
              <li>
                <span className="lf-check rose" aria-hidden="true">&#10003;</span>
                <span>Dedicated Team Listings and Your Teams tabs to stay organized</span>
              </li>
              <li>
                <span className="lf-check rose" aria-hidden="true">&#10003;</span>
                <span>Create new team posts, review join requests, or edit listings anytime</span>
              </li>
            </ul>
            <div className="lf-actions">
              <button type="button" className="btn-hero-primary" data-nav="teamforge" onClick={handleNavClick}>
                Open TeamForge <span aria-hidden="true">&rarr;</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      
      <section className="landing-cta-section">
        <div className="container">
          <div className="landing-cta-band">
            <div>
              <h2>Ready to Code, Compete &amp; Build Together?</h2>
              <p>Unlock SkillPath AI, Coding Arena, Contests, Playground, AI Mock Interviews, Opportunities, and TeamForge completely free.</p>
            </div>
            <div className="landing-cta-actions">
              <button type="button" className="btn-cta-light" id="landing-bottom-start-btn" onClick={() => (hasAccess ? navigateTo("dashboard") : openLoginPage({ defaultMode: "signup" }))}>
                Get Started Free <span aria-hidden="true">&rarr;</span>
              </button>
              <button type="button" className="btn-cta-ghost" id="landing-bottom-login-btn" onClick={() => openLoginPage({ defaultMode: "login" })}>Log in</button>
            </div>
          </div>
        </div>
      </section>

      
      <footer className="landing-footer">
        <div className="container landing-footer-inner">
          <div className="lf-brand-note">
            <span className="brand-icon sm-icon" aria-hidden="true">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="16 18 22 12 16 6"></polyline>
                <polyline points="8 6 2 12 8 18"></polyline>
              </svg>
            </span>
            <strong>DevPrep</strong>
            <span className="footer-sep">&bull;</span>
            <span className="footer-tagline">AI-Powered Student Developer Platform</span>
          </div>
          <div className="landing-footer-links">
            <button type="button" data-scroll-target="landing-skillpath" onClick={handleScrollClick}>SkillPath AI</button>
            <button type="button" data-scroll-target="landing-arena" onClick={handleScrollClick}>Coding Arena</button>
            <button type="button" data-scroll-target="landing-opportunities" onClick={handleScrollClick}>Opportunities</button>
            <button type="button" data-scroll-target="landing-teamforge" onClick={handleScrollClick}>TeamForge</button>
            <button type="button" id="landing-back-to-top" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="footer-top-btn">Back to top &uarr;</button>
          </div>
        </div>
      </footer>
    </section>

  );
}
