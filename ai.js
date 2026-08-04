import { GoogleGenerativeAI } from '@google/generative-ai';

// Simple check to see if an API key is available
function getGeminiClient(userApiKey) {
  const key = userApiKey || process.env.GEMINI_API_KEY;
  if (!key || key.trim() === '' || key === 'undefined') {
    return null;
  }
  return new GoogleGenerativeAI(key);
}

// Helper to call Gemini with a structured prompt and get JSON response
async function callGeminiJSON(prompt, systemInstruction, userApiKey) {
  const genAI = getGeminiClient(userApiKey);
  if (!genAI) {
    throw new Error('Gemini API Key not configured');
  }

  const model = genAI.getGenerativeModel({
    model: 'gemini-1.5-flash',
    systemInstruction: systemInstruction,
    generationConfig: {
      responseMimeType: 'application/json'
    }
  });

  const result = await model.generateContent(prompt);
  const response = await result.response;
  const text = response.text();
  
  try {
    return JSON.parse(text);
  } catch (e) {
    console.error('Failed to parse Gemini response as JSON. Raw text:', text);
    // Attempt to extract JSON markdown block if response has formatting issues
    const match = text.match(/```json\s*([\s\S]*?)\s*```/);
    if (match) {
      return JSON.parse(match[1]);
    }
    throw new Error('AI returned an invalid JSON response format.');
  }
}

// Helper to call Gemini for text chat
async function callGeminiChat(chatHistory, systemInstruction, userApiKey) {
  const genAI = getGeminiClient(userApiKey);
  if (!genAI) {
    throw new Error('Gemini API Key not configured');
  }

  const model = genAI.getGenerativeModel({
    model: 'gemini-1.5-flash',
    systemInstruction: systemInstruction
  });

  // Reformat history into Gemini structure
  const chat = model.startChat({
    history: chatHistory.map(msg => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }]
    }))
  });

  // Send the latest message (which is the last element of chatHistory)
  const lastMsg = chatHistory[chatHistory.length - 1];
  const result = await chat.sendMessage(lastMsg.content);
  const response = await result.response;
  return response.text();
}

/* -------------------------------------------------------------------------- */
/*                        HEURISTIC/SIMULATED AI ENGINE                      */
/* -------------------------------------------------------------------------- */

// Dynamically detects the business domain based on keywords in user input
function detectDomain(idea) {
  const text = `${idea.startupName} ${idea.problem} ${idea.solution} ${idea.targetUser}`.toLowerCase();
  
  if (text.includes('food') || text.includes('delivery') || text.includes('ride') || text.includes('rent') || text.includes('on-demand') || text.includes('campus') || text.includes('cab')) {
    return 'on_demand';
  } else if (text.includes('learn') || text.includes('student') || text.includes('college') || text.includes('course') || text.includes('teach') || text.includes('exam') || text.includes('coach')) {
    return 'edtech';
  } else if (text.includes('health') || text.includes('mental') || text.includes('fit') || text.includes('doctor') || text.includes('med') || text.includes('mind') || text.includes('stress')) {
    return 'health_wellness';
  } else if (text.includes('sell') || text.includes('shop') || text.includes('buy') || text.includes('store') || text.includes('marketplace') || text.includes('clothes') || text.includes('goods')) {
    return 'ecommerce';
  } else if (text.includes('software') || text.includes('saas') || text.includes('b2b') || text.includes('tool') || text.includes('manage') || text.includes('dashboard') || text.includes('organize')) {
    return 'saas_b2b';
  } else {
    return 'general';
  }
}

// Generates highly structured assessments using domain templates
function generateSimulatedEvaluation(idea) {
  const domain = detectDomain(idea);
  const name = idea.startupName || 'Your Startup';
  const target = idea.targetUser || 'target customers';

  const templates = {
    on_demand: {
      assessment: `Initial evaluation of ${name} reveals a strong localized demand. On-demand campus/community logistics tap into dense, high-frequency user groups with unique localized pain points (e.g. delivery to specific dorms or classrooms). The main hurdle is operational efficiency and managing unit economics on low-margin services.`,
      strengths: [
        'High density of target users on campus simplifies marketing.',
        'High frequency of use drives strong customer retention.',
        'Solves an immediate, acute convenience problem.'
      ],
      weaknesses: [
        'Highly seasonal demand (drops significantly during summer/winter breaks).',
        'Thin margins require highly optimized driver logistics.',
        'Intense competition from established giants (UberEats, DoorDash).'
      ]
    },
    edtech: {
      assessment: `Initial evaluation of ${name} shows high academic utility. Peer-to-peer or AI-assisted learning solutions solve clear pain points for ${target}. The key to success will be keeping students engaged and designing a viral acquisition loop to combat high annual user churn.`,
      strengths: [
        'Direct alignment with students\' goals (better grades, career success).',
        'Strong potential for viral peer-to-peer sharing and study groups.',
        'Low marginal cost to deliver content or software features.'
      ],
      weaknesses: [
        'Students are price-sensitive, making monetization challenging.',
        'High churn rates as students graduate or complete specific courses.',
        'Requires constant content updates or algorithm training.'
      ]
    },
    health_wellness: {
      assessment: `Initial evaluation of ${name} reveals a highly timely concept. Health and wellness apps address major lifestyle challenges for ${target}. However, success will depend heavily on building trust, verifying medical or scientific claims, and maintaining long-term engagement.`,
      strengths: [
        'Growing public awareness and demand for mental wellness/health support.',
        'Opportunity for personalization creates strong competitive moats.',
        'Subscription-based model yields highly predictable recurring revenue.'
      ],
      weaknesses: [
        'High drop-off rates: users often lose motivation after 2-3 weeks.',
        'Potential regulatory/privacy concerns regarding student/user data.',
        'Requires credibility indicators (therapist/doctor endorsements).'
      ]
    },
    ecommerce: {
      assessment: `Initial evaluation of ${name} indicates a clear commercial angle. Creating a specialized marketplace or store for ${target} capitalizes on niche demands. The main barrier is managing inventory/supply chain risks and keeping customer acquisition costs below order margins.`,
      strengths: [
        'Clear, transaction-based monetization model from day one.',
        'Niche focus allows for a more tailored product catalog than Amazon.',
        'Potential for community-driven supply (e.g., student-to-student resale).'
      ],
      weaknesses: [
        'Complex supply chain logistics, shipping costs, or return management.',
        'Low initial margins require scale to achieve profitability.',
        'High advertising cost to acquire buyers and sellers.'
      ]
    },
    saas_b2b: {
      assessment: `Initial evaluation of ${name} demonstrates high productivity value. Providing workflow tools for ${target} addresses structural inefficiencies. While B2B models have excellent lifetime value, the sales cycles can be slow, and integration into existing habits is difficult.`,
      strengths: [
        'High Customer Lifetime Value (LTV) with low monthly churn.',
        'Solves concrete time/financial inefficiencies for businesses.',
        'Sticky product: once integrated, users rarely switch platforms.'
      ],
      weaknesses: [
        'Longer sales cycle to convince decision-makers to adopt the tool.',
        'Requires a high level of product polish and security assurance.',
        'Steep learning curve might hinder initial user adoption.'
      ]
    },
    general: {
      assessment: `Initial evaluation of ${name} shows solid promise. Solving problems for ${target} represents a concrete opportunity. The primary goal should be validating that this target group is willing to pay for the proposed solution.`,
      strengths: [
        'Strong focus on solving a distinct pain point described in your solution.',
        'Unique Value Proposition provides a clear hook for early adopters.',
        'Business model offers multiple paths to test monetization.'
      ],
      weaknesses: [
        'Need to refine the target audience to a specific initial niche.',
        'Unclear competitive advantages against indirect workarounds.',
        'Risk of build-complexity delaying the launch of a true MVP.'
      ]
    }
  };

  return templates[domain] || templates.general;
}

function generateSimulatedFeasibility(idea) {
  const domain = detectDomain(idea);
  
  // Set scores based on domain dynamics to make it feel extremely tailored
  let problemSolutionFit = 8;
  let marketSize = 7;
  let competitiveAdv = 6;
  let techFeasibility = 8;
  let teamCapability = 7;

  if (domain === 'on_demand') {
    problemSolutionFit = 9;
    marketSize = 8;
    competitiveAdv = 5; // Hard to compete with Uber/Doordash
    techFeasibility = 6; // Real-time mapping and dispatch is hard
  } else if (domain === 'saas_b2b') {
    problemSolutionFit = 8;
    marketSize = 6; // Smaller niche
    competitiveAdv = 7;
    techFeasibility = 7;
  } else if (domain === 'edtech') {
    problemSolutionFit = 8;
    marketSize = 7;
    competitiveAdv = 6;
    techFeasibility = 9; // Easy to build basic forums/dashboards
  }

  const overall = Math.round((problemSolutionFit + marketSize + competitiveAdv + techFeasibility + teamCapability) / 5 * 10) / 10;

  return {
    scores: {
      problemSolutionFit,
      marketSize,
      competitiveAdv,
      techFeasibility,
      teamCapability,
      overall
    },
    breakdown: {
      problemSolutionFit: `The solution directly addresses an acute pain point. Users have this problem frequently, making the value proposition immediate.`,
      marketSize: `The immediate addressable market is solid, though expansion is required to achieve venture scale.`,
      competitiveAdv: `You have some differentiation, but competitors can copy features easily. You need to build community or data network effects.`,
      techFeasibility: `The core MVP is fully buildable with modern no-code tools or simple web frameworks; no advanced technical breakthroughs required.`,
      teamCapability: `Your student profile fits the user base perfectly (great empathy), but you may need to recruit specialized technical or sales talent.`
    },
    suggestions: [
      problemSolutionFit < 8 ? 'Interview 15 target users to validate that the problem is in their top 3 daily frustrations.' : 'Conduct pre-sales/signups to measure transaction intent.',
      marketSize < 8 ? 'Map out how your beachhead market connects to adjacent user groups for future scaling.' : 'Identify high-value corporate or power-user tiers.',
      competitiveAdv < 8 ? 'Create a community loop or a database model that increases in value the more people use it.' : 'Explore proprietary integrations or exclusive partnerships.',
      techFeasibility < 8 ? 'Simplify the MVP: cut features requiring real-time syncing or custom AI models, and use manual integrations first.' : 'Select a standard stack (like MERN or Bubble) to deploy the prototype in under 3 weeks.',
      teamCapability < 8 ? 'Find a technical co-founder or advisor who has built similar applications.' : 'Assign clear roles for product development vs. user acquisition.'
    ]
  };
}

function generateSimulatedPersonas(idea) {
  const domain = detectDomain(idea);
  const target = idea.targetUser || 'students';
  
  const personaTemplates = {
    on_demand: [
      {
        name: 'Alex "Hungry & Hurried" Rivera',
        avatar: '🍔',
        quote: '"I have 15 minutes between lectures and the lines at the cafeteria are 20 minutes long. I just want food delivered directly to my study block."',
        segment: 'Time-Crunched College Students',
        demographics: { age: '20', occupation: 'Undergraduate Student (Biology)', income: '$400/month (Part-time)', location: 'University Campus' },
        psychographics: { values: 'Convenience, speed, budget-conscious', hobbies: 'Gaming, studying, group projects' },
        painPoints: ['Cannot leave study spot because of exams.', 'Cafeteria lines are too slow.', 'Major food delivery apps charge massive service fees.'],
        goals: ['Get affordable food fast.', 'Maximize study and lecture attendance.', 'Save money on delivery.'],
        behaviors: ['Orders takeout 3-4 times a week.', 'Constantly checks phone for delivery tracking.', 'Uses discount codes.'],
        preferredChannels: ['Instagram', 'TikTok', 'Word of mouth', 'Campus Discord servers']
      },
      {
        name: 'Professor Marcus Sterling',
        avatar: '☕',
        quote: '"I teach three classes back-to-back and don\'t have time to walk across campus to get my premium coffee. I\'d pay extra to have it waiting on my desk."',
        segment: 'Busy Campus Staff & Faculty',
        demographics: { age: '45', occupation: 'Associate Professor', income: '$85,000/year', location: 'University Admin Building' },
        psychographics: { values: 'Quality, reliability, professional efficiency', hobbies: 'Reading, researching, traveling' },
        painPoints: ['Short breaks between lectures.', 'Cafeteria coffee quality is poor.', 'Dislikes complex mobile setups.'],
        goals: ['Reliable, prompt delivery to specific lecture halls.', 'Premium quality food and drinks.', 'Simple corporate expense receipts.'],
        behaviors: ['Buys coffee twice daily.', 'Appreciates premium service and polite drivers.', 'Prefers web interfaces over installing another app.'],
        preferredChannels: ['Email newsletters', 'Campus portals', 'Colleague recommendations']
      }
    ],
    edtech: [
      {
        name: 'Sarah "Exam Stress" Chen',
        avatar: '📚',
        quote: '"Computer Science lectures go too fast. I get stuck on one concept and spend 4 hours debugging. I need quick help from someone who just passed the class."',
        segment: 'Struggling STEM Undergrads',
        demographics: { age: '19', occupation: 'Computer Science Sophomore', income: '$200/month', location: 'Engineering Dorms' },
        psychographics: { values: 'Academic success, peer validation, stress reduction', hobbies: 'Hackathons, anime, bubble tea' },
        painPoints: ['Office hours are crowded and held at bad times.', 'Online tutorials are generic and don\'t match the syllabus.', 'Fear of failing exams.'],
        goals: ['Pass difficult coding exams.', 'Get personalized help in under 30 minutes.', 'Connect with experienced peer mentors.'],
        behaviors: ['Stays up until 2 AM studying.', 'Uses Google and stackoverflow constantly.', 'Asks questions in student group chats.'],
        preferredChannels: ['Discord', 'Reddit (r/college)', 'Campus flyers', 'Student society meetings']
      },
      {
        name: 'Jordan "Smart Earner" Patel',
        avatar: '🎓',
        quote: '"I aced Calculus last year and want to help others, but managing schedules, payments, and finding clients is a huge headache. I need a platform that handles that."',
        segment: 'High-Performing Student Tutors',
        demographics: { age: '21', occupation: 'Senior Math Major', income: '$1,200/month (Tutor)', location: 'Off-Campus Apartment' },
        psychographics: { values: 'Independence, teaching, financial support', hobbies: 'Coding, hiking, tutoring' },
        painPoints: ['No-shows and students canceling last minute without paying.', 'Hard to advertise services on campus.', 'Scheduling conflicts.'],
        goals: ['Earn a steady side-income teaching.', 'Build a reputation and portfolio.', 'Automate bookings and payments.'],
        behaviors: ['Maintains a detailed digital calendar.', 'Very organized and punctual.', 'Creates custom study worksheets.'],
        preferredChannels: ['LinkedIn', 'Department bulletin boards', 'Peer referrals']
      }
    ],
    general: [
      {
        name: 'Chloe "Early Adopter" Miller',
        avatar: '🌟',
        quote: '"I love trying out new services that solve minor daily problems. If it saves me time or is a cooler way to do things, I\'m in!"',
        segment: 'Tech-Savvy Young Professionals',
        demographics: { age: '24', occupation: 'Marketing Associate', income: '$48,000/year', location: 'Metropolitan Area' },
        psychographics: { values: 'Efficiency, social status, design-centric', hobbies: 'Podcasts, fitness, cafe hopping' },
        painPoints: ['Clunky old-school software.', 'Wasting time on repetitive manual tasks.', 'Lack of modern design in everyday services.'],
        goals: ['Automate daily chores.', 'Discover cool emerging brands.', 'Maximize personal productivity.'],
        behaviors: ['Reads tech newsletters.', 'Recommends products to colleagues.', 'Active on Twitter/X.'],
        preferredChannels: ['Product Hunt', 'Instagram', 'Tech podcasts', 'Substack blogs']
      },
      {
        name: 'David "Practical Buyer" Woods',
        avatar: '💼',
        quote: '"Show me how this saves me money or time. I don\'t care about flashy features—it just needs to work reliably every single time."',
        segment: 'Budget-Conscious Practical Users',
        demographics: { age: '32', occupation: 'Operations Manager', income: '$65,000/year', location: 'Suburban Office' },
        psychographics: { values: 'Functionality, reliability, return on investment', hobbies: 'DIY projects, family, football' },
        painPoints: ['Hidden fees and subscriptions.', 'Over-complicated setup procedures.', 'Poor customer support.'],
        goals: ['Cut costs in daily routines.', 'Find durable, reliable solutions.', 'Keep family life organized.'],
        behaviors: ['Reads reviews before buying.', 'Uses Google sheets for budgeting.', 'Prefers clean desktop dashboards.'],
        preferredChannels: ['Google search reviews', 'Facebook groups', 'YouTube tutorials']
      }
    ]
  };

  // Default to general if domain templates aren't fully specified
  const key = personaTemplates[domain] ? domain : 'general';
  return personaTemplates[key];
}

function generateSimulatedMVP(idea) {
  const domain = detectDomain(idea);
  
  const mvpTemplates = {
    on_demand: {
      mustHave: [
        { name: 'Simple Web Ordering Form', desc: 'Allows users to input delivery location, choose food options, and enter contact details.', value: 'High', effort: 'Low' },
        { name: 'Manual Order Dispatch & Chat', desc: 'Use WhatsApp or SMS to coordinate between buyers and student delivery runners.', value: 'High', effort: 'Low' },
        { name: 'Basic Payment Link Integration', desc: 'Support UPI/Stripe/Venmo links for manual payment confirmation.', value: 'High', effort: 'Low' }
      ],
      shouldHave: [
        { name: 'Live ETA SMS Updates', desc: 'Automated text alerts sent to the customer when the runner picks up food.', value: 'High', effort: 'Medium' },
        { name: 'Runner Dashboard', desc: 'A simple mobile portal for delivery runners to view, accept, and complete jobs.', value: 'Medium', effort: 'Medium' }
      ],
      couldHave: [
        { name: 'In-app Real-time Map Tracking', desc: 'Full GPS tracking of drivers on a map interface.', value: 'Medium', effort: 'High' },
        { name: 'Group Discount Checkout', desc: 'Split delivery costs among dorm mates ordering from the same restaurant.', value: 'High', effort: 'High' }
      ],
      techStack: {
        frontend: 'HTML5, Tailwind CSS, Vanilla JS (compiled via Vite) for a lightweight mobile web app.',
        backend: 'Node.js + Express hosted on Render/Vercel.',
        database: 'Supabase (PostgreSQL) for user data and active orders.',
        services: 'Twilio API for SMS notifications, Stripe/Venmo for payment processing.'
      }
    },
    edtech: {
      mustHave: [
        { name: 'Peer-Matching Form', desc: 'Simple calendar booking system connecting students with tutors based on subjects.', value: 'High', effort: 'Low' },
        { name: 'Shared Digital Whiteboard', desc: 'Embedded open-source whiteboard (like Excalidraw) for explaining concepts.', value: 'High', effort: 'Medium' },
        { name: 'Rating & Feedback Loop', desc: 'Post-session ratings to verify tutoring quality and build tutor reputation.', value: 'High', effort: 'Low' }
      ],
      shouldHave: [
        { name: 'Auto-Booking Reminders', desc: 'Email alerts 15 minutes before the session to decrease user no-shows.', value: 'High', effort: 'Low' },
        { name: 'Resource PDF Uploads', desc: 'A central tab to upload lecture slides and past exams for session contexts.', value: 'Medium', effort: 'Medium' }
      ],
      couldHave: [
        { name: 'AI Tutor Assistant', desc: 'Gemini-powered chatbot that acts as an instant study assistant when tutors are offline.', value: 'Medium', effort: 'High' },
        { name: 'Syllabus Progress Tracker', desc: 'Visual progress map tracking user grades and syllabus coverage.', value: 'Low', effort: 'Medium' }
      ],
      techStack: {
        frontend: 'Next.js with Tailwind CSS for rapid responsive dashboard layout.',
        backend: 'Next.js API Routes (Serverless functions).',
        database: 'MongoDB Atlas for flexible subject and session storage.',
        services: 'Zoom API / Jitsi Meet for embedded video chat, Resend for email schedules.'
      }
    },
    general: {
      mustHave: [
        { name: 'User Registration & Profile', desc: 'Secure email login and user onboarding survey.', value: 'High', effort: 'Low' },
        { name: 'Core Functionality Dashboard', desc: 'Simple, focused page showing the primary tool or service value.', value: 'High', effort: 'Medium' },
        { name: 'Feedback Widget', desc: 'Floating button for users to report bugs and suggest features.', value: 'High', effort: 'Low' }
      ],
      shouldHave: [
        { name: 'Analytics Tracker', desc: 'Integrate simple event logging (Mixpanel/PostHog) to understand user flow.', value: 'Medium', effort: 'Low' },
        { name: 'Dark Mode & Custom Themes', desc: 'Styling toggles to increase daily app engagement.', value: 'Low', effort: 'Low' }
      ],
      couldHave: [
        { name: 'CSV Data Export', desc: 'Allows power users to export their reports and workflows.', value: 'Medium', effort: 'Low' },
        { name: 'Integrations Panel', desc: 'Connect with tools like Slack, Notion, or Google Calendar.', value: 'Medium', effort: 'High' }
      ],
      techStack: {
        frontend: 'Vue.js or React SPA for smooth interactive dashboard transitions.',
        backend: 'Express.js backend running on Render.',
        database: 'PostgreSQL (Neon database) for structured relational schemas.',
        services: 'Auth0 for OAuth/Social sign-in, SendGrid for notifications.'
      }
    }
  };

  const key = mvpTemplates[domain] ? domain : 'general';
  return mvpTemplates[key];
}

function generateSimulatedPitch(idea) {
  const name = idea.startupName || 'NicheStart';
  const problem = idea.problem || 'Lack of specialized services.';
  const solution = idea.solution || 'A custom portal.';
  const target = idea.targetUser || 'target demographic';
  const uvp = idea.uvp || 'The fastest way to solve the problem.';
  const bizModel = idea.businessModel || 'Monthly subscription.';

  const script = `Hello everyone! Imagine you are a ${target.replace(/s$/, '')}. You're going about your day when suddenly you run into a massive frustration: ${problem.substring(0, 120)}. It's stressful, wastes precious hours, and there's no good solution. Current alternatives are outdated or way too expensive. 

That is why we built ${name}. ${name} is ${solution.substring(0, 150)}. What makes us truly unique is our value proposition: ${uvp.substring(0, 100)}.

Let's talk about the opportunity. There are thousands of ${target} in our target launch area alone. By capturing just 5% of this beachhead market, we unlock a massive initial opportunity. Our business model is simple and sustainable: we run a ${bizModel}. This aligns our revenue directly with user satisfaction.

Our team possesses the perfect mix of domain empathy and technical skill to pull this off. We are launching our MVP next month, and today we are asking for your advice, support, and connections to help us reach our first 100 beta testers. Thank you!`;

  return {
    script: script,
    slides: [
      { slideNum: 1, title: 'Title & Hook', visual: `Clean, stunning visual of ${name}'s logo with a tagline highlighting its unique value: "${uvp.substring(0, 60)}"`, notes: `Introduce myself, the name of the startup, and immediately transition into the student story.` },
      { slideNum: 2, title: 'The Problem', visual: `Contrast graphic showing the chaotic, frustrating reality of: "${problem.substring(0, 80)}"`, notes: `Make the problem personal. Use a short anecdote that the audience can instantly relate to.` },
      { slideNum: 3, title: 'The Solution', visual: `Product mockups showing a simple, elegant UI of ${name} in action solving the exact pain point.`, notes: `Show, don't just tell. Walk through the main feature and show how friction disappears.` },
      { slideNum: 4, title: 'Market Opportunity', visual: `Market sizing chart: TAM (Total Market), SAM (Serviceable Market), and SOM (our Beachhead student community).`, notes: `Demonstrate that this is a large, reachable audience. Explain why our initial focus is this specific niche.` },
      { slideNum: 5, title: 'Business Model', visual: `Simple flowchart showing how value flows and how we charge: "${bizModel}"`, notes: `Explain the pricing structure clearly. Show how we acquire customers cheaply and make revenue.` },
      { slideNum: 6, title: 'The Ask & Next Steps', visual: `Launch roadmap showing beta release timeline next month and clear contact info.`, notes: `State exactly what we need: beta signups, expert advisors, or developer talent. Invite them to join us.` }
    ],
    tips: [
      'Hook the audience in the first 15 seconds. Don\'t start with long introductions; start with the problem.',
      'Show physical or digital mockups. Investors want to see that you\'ve moved beyond just thinking about an idea.',
      'Keep slides text-light. Use big fonts and diagrams; let the slides support you, not replace you.'
    ],
    mistakes: [
      'Reading from the slides. Use them only as visual cues.',
      'Overcomplicating the business model. Keep it simple (e.g., standard fee or monthly subscription).',
      'Ignoring competition. Acknowledge alternatives but clearly state why your solution is faster, cheaper, or better.'
    ]
  };
}

// Simulated chatbot responses acting as the startup mentor
function generateSimulatedChat(chatHistory, ideaData, userInput) {
  const cleanInput = userInput.trim().toLowerCase();
  const name = ideaData.startupName || 'your project';
  const target = ideaData.targetUser || 'users';

  // State awareness: check what we have already filled out
  const emptyFields = Object.entries(ideaData)
    .filter(([k, v]) => !v || v.trim() === '')
    .map(([k, v]) => k);

  if (cleanInput.includes('hello') || cleanInput.includes('hi ') || cleanInput.includes('hey')) {
    return `Hello! I am your AI Startup Mentor. I've reviewed your current idea description for **${name}**. 
    ${emptyFields.length > 0 
      ? `To help you refine this further, we still need to flesh out: **${emptyFields.join(', ')}**. What specific problem are you focusing on solving?` 
      : `Your idea canvas is looking complete! We can proceed through the wizard to score your feasibility, analyze target personas, and draft your pitch. Ask me anything about your business model or UVP!`}`;
  }

  if (cleanInput.includes('model') || cleanInput.includes('monetize') || cleanInput.includes('pricing') || cleanInput.includes('money')) {
    return `Monetization is key for **${name}**. Given your target audience of **${target}**, standard subscription rates might feel high. Have you considered:
    1. **Freemium tier**: Offer core tools for free, charge a small fee for premium upgrades or convenience.
    2. **Micro-transactions**: Charge a tiny commission per transaction (great for marketplaces or delivery).
    3. **Sponsorships/Partnerships**: Partner with local vendors who want access to your audience.
    
    Which of these feels most aligned with your operation?`;
  }

  if (cleanInput.includes('persona') || cleanInput.includes('customer') || cleanInput.includes('who is')) {
    return `Identifying your early adopters is critical. For **${name}**, we want to find people who feel the pain of the problem *today* and are actively seeking workarounds. In the next tab, we will map out specific personas. I suggest targeting a small, passionate group first rather than trying to sell to everyone.`;
  }

  if (cleanInput.includes('mvp') || cleanInput.includes('feature') || cleanInput.includes('build')) {
    return `When building an MVP for **${name}**, follow the rule of thumb: "If you aren't embarrassed by the first version of your product, you shipped too late." Keep it simple. Can we validate your idea using a simple Google Form, a manual WhatsApp chat, or a landing page with a waitlist? What is the *one* feature that MUST work?`;
  }

  if (cleanInput.includes('improve') || cleanInput.includes('score') || cleanInput.includes('weakness')) {
    return `To improve the potential of **${name}**, focus on two things:
    1. **Customer Discovery**: Talk to 10 more potential users this week. Ask about their habits, not just if they like your idea.
    2. **Distribution**: How will you get your first 50 users for free? Viral loops, campus partnerships, or direct outreach?
    
    What is your current plan for launch marketing?`;
  }

  // General responsive feedback
  return `That's a very interesting point about **${name}**. Let's think about how that affects your target audience (**${target}**). If you want to refine your inputs, you can edit the idea details directly in the form at Step 1, or tell me more about your thoughts and I will help you formulate them! What aspect of the business should we double-click on next?`;
}

/* -------------------------------------------------------------------------- */
/*                                PUBLIC API                                  */
/* -------------------------------------------------------------------------- */

export const ai = {
  // 1. Initial Assessment / Form Processor
  async evaluateIdea(ideaData, apiKey) {
    const isMock = !getGeminiClient(apiKey);
    if (isMock) {
      return generateSimulatedEvaluation(ideaData);
    }

    const systemInstruction = `You are a critical, experienced startup incubator manager and seed investor. 
    Analyze the student's startup idea and return a JSON object with:
    - assessment (string: 2-3 sentences overview of the idea's potential and immediate hurdles)
    - strengths (array of 3 strings: concrete advantages of this idea)
    - weaknesses (array of 3 strings: concrete pitfalls or business risks to watch out for)`;

    const prompt = `Evaluate this startup idea:
    Startup Name: ${ideaData.startupName}
    Problem: ${ideaData.problem}
    Target User: ${ideaData.targetUser}
    Solution: ${ideaData.solution}
    Unique Value Proposition: ${ideaData.uvp}
    Business Model: ${ideaData.businessModel}
    
    Return ONLY a raw JSON object matching the requested schema.`;

    return await callGeminiJSON(prompt, systemInstruction, apiKey);
  },

  // 2. Feasibility Scorer
  async scoreFeasibility(ideaData, apiKey) {
    const isMock = !getGeminiClient(apiKey);
    if (isMock) {
      return generateSimulatedFeasibility(ideaData);
    }

    const systemInstruction = `You are a startup feasibility scoring engine. Evaluate the startup idea across 5 key dimensions:
    1. problemSolutionFit (fit of the solution to the target user's problem)
    2. marketSize (addressable size and scaling potential of the target market)
    3. competitiveAdv (strength of barrier to entry and differentiation)
    4. techFeasibility (simplicity of building the MVP vs. need for complex tech research)
    5. teamCapability (fit of student-level founders to execute this business)
    
    Return a JSON object with:
    - scores: { problemSolutionFit: integer(1-10), marketSize: integer(1-10), competitiveAdv: integer(1-10), techFeasibility: integer(1-10), teamCapability: integer(1-10), overall: number(average of the 5 scores rounded to 1 decimal place) }
    - breakdown: { problemSolutionFit: string, marketSize: string, competitiveAdv: string, techFeasibility: string, teamCapability: string } (1-2 sentence critical rationale for each score)
    - suggestions: array of 4-5 strings (actionable, concrete steps to improve the lowest-scoring areas)`;

    const prompt = `Evaluate the feasibility of this startup idea:
    Startup Name: ${ideaData.startupName}
    Problem: ${ideaData.problem}
    Target User: ${ideaData.targetUser}
    Solution: ${ideaData.solution}
    Unique Value Proposition: ${ideaData.uvp}
    Business Model: ${ideaData.businessModel}
    
    Return ONLY a raw JSON object matching the requested schema.`;

    return await callGeminiJSON(prompt, systemInstruction, apiKey);
  },

  // 3. Customer Persona Generator
  async generatePersona(ideaData, apiKey) {
    const isMock = !getGeminiClient(apiKey);
    if (isMock) {
      return generateSimulatedPersonas(ideaData);
    }

    const systemInstruction = `You are a customer research agent. Generate 2 detailed target customer personas/segments for the startup idea.
    Return a JSON array containing exactly 2 persona objects, where each object has:
    - name (string: a catchy persona name like "Busy Student Bella" or "Dorm Chef Dave")
    - avatar (string: a single emoji representing them)
    - quote (string: a direct quote showing their frustration or mindset)
    - segment (string: title of their customer segment)
    - demographics: { age: string, occupation: string, income: string, location: string }
    - psychographics: { values: string, hobbies: string }
    - painPoints: array of 3 strings
    - goals: array of 3 strings
    - behaviors: array of 3 strings (habits related to this solution)
    - preferredChannels: array of 3-4 strings (where to reach them, e.g. TikTok, Reddit, Campus Flyers)`;

    const prompt = `Generate 2 customer personas for this startup idea:
    Startup Name: ${ideaData.startupName}
    Problem: ${ideaData.problem}
    Target User: ${ideaData.targetUser}
    Solution: ${ideaData.solution}
    
    Return ONLY a raw JSON array matching the requested schema.`;

    return await callGeminiJSON(prompt, systemInstruction, apiKey);
  },

  // 4. MVP Feature Suggester
  async suggestMVP(ideaData, apiKey) {
    const isMock = !getGeminiClient(apiKey);
    if (isMock) {
      return generateSimulatedMVP(ideaData);
    }

    const systemInstruction = `You are a product management agent specializing in lean start-up MVPs.
    Categorize MVP features into Must-Have, Should-Have, and Could-Have buckets.
    Return a JSON object with:
    - mustHave: array of objects { name: string, desc: string, value: 'High'|'Medium'|'Low', effort: 'High'|'Medium'|'Low' }
    - shouldHave: array of objects { name: string, desc: string, value: 'High'|'Medium'|'Low', effort: 'High'|'Medium'|'Low' }
    - couldHave: array of objects { name: string, desc: string, value: 'High'|'Medium'|'Low', effort: 'High'|'Medium'|'Low' }
    - techStack: { frontend: string, backend: string, database: string, services: string } (specific recommendation for quick, low-cost student development, e.g., Bubble, Next.js, Firebase)`;

    const prompt = `Suggest MVP features and tech stack for this startup idea:
    Startup Name: ${ideaData.startupName}
    Problem: ${ideaData.problem}
    Solution: ${ideaData.solution}
    Target User: ${ideaData.targetUser}
    
    Provide 3 must-have features, 2 should-have features, and 2 could-have features.
    Return ONLY a raw JSON object matching the requested schema.`;

    return await callGeminiJSON(prompt, systemInstruction, apiKey);
  },

  // 5. Pitch Script & Slide Builder
  async buildPitchScript(ideaData, apiKey) {
    const isMock = !getGeminiClient(apiKey);
    if (isMock) {
      return generateSimulatedPitch(ideaData);
    }

    const systemInstruction = `You are a professional pitch coach. Create a compelling, high-impact 3-minute pitch script (approximately 400 words) and a matching 5-7 slide visual deck outline.
    Return a JSON object with:
    - script (string: The complete speech formatted with paragraph breaks, structured as Hook → Problem → Solution → Market Opportunity → Business Model → Team → Ask)
    - slides: array of objects { slideNum: integer, title: string, visual: string(description of diagram, mockup or graphic to put on the slide), notes: string(short presenter delivery tips for this slide) }
    - tips: array of 3 strings (verbal/body language delivery tips)
    - mistakes: array of 3 strings (common presentation pitfalls to avoid for this concept)`;

    const prompt = `Write a 3-minute pitch script and create a slide deck outline for:
    Startup Name: ${ideaData.startupName}
    Problem: ${ideaData.problem}
    Solution: ${ideaData.solution}
    Target User: ${ideaData.targetUser}
    Unique Value Proposition: ${ideaData.uvp}
    Business Model: ${ideaData.businessModel}
    
    Ensure the script reads naturally and fits within a 3-minute presentation.
    Return ONLY a raw JSON object matching the requested schema.`;

    return await callGeminiJSON(prompt, systemInstruction, apiKey);
  },

  // 6. Mentor Chat Interface
  async chatWithMentor(chatHistory, ideaData, userInput, apiKey) {
    const isMock = !getGeminiClient(apiKey);
    if (isMock) {
      return generateSimulatedChat(chatHistory, ideaData, userInput);
    }

    const systemInstruction = `You are "Professor Serenity", a warm, insightful, and critical startup mentor at a university incubator.
    Your goal is to guide students to refine their startup ideas using structured Socratic questioning.
    - Keep your responses concise, encouraging, yet analytical (max 150 words).
    - Reflect on their current canvas data:
      Startup Name: ${ideaData.startupName || 'Unnamed'}
      Problem: ${ideaData.problem || 'Not specified'}
      Target User: ${ideaData.targetUser || 'Not specified'}
      Solution: ${ideaData.solution || 'Not specified'}
      UVP: ${ideaData.uvp || 'Not specified'}
      Business Model: ${ideaData.businessModel || 'Not specified'}
    - Ask exactly one clear, targeted clarifying question at the end of your response to help them sharpen their canvas inputs.
    - If they ask for advice on pricing, marketing, or tech stack, give brief, specific advice based on best-practice startup theories (Lean Startup, Customer Development).`;

    // Append user input to history for generating response
    const activeHistory = [...chatHistory, { role: 'user', content: userInput }];

    return await callGeminiChat(activeHistory, systemInstruction, apiKey);
  }
};
