export interface ProjectItem {
  id: string;
  index: string;
  title: string;
  subtitle: string;
  status: 'Completed' | 'In Progress';
  category: 'AI & Automation' | 'Computer Vision' | 'Algorithms' | 'Web & ML' | 'Full-Stack';
  description: string;
  highlights: string[];
  tech: string[];
  labMode?: 'cube' | 'wiki' | 'pipeline' | 'cloth';
  accent: string;
  architecture: string[];
}

export interface SkillGroup {
  id: string;
  title: string;
  badge: string;
  items: string[];
  accentColor: string;
}

export const PROFILE = {
  name: 'Ikjot Singh',
  initials: 'IS',
  role: 'AI/ML Intern | Computer Science & Engineering',
  location: 'Chitkara University · Rajpura, Punjab, India',
  tagline:
    'AI & Machine Learning undergraduate at Chitkara University with a 9.39/10 CGPA, building practical software systems across computer vision, algorithmic problem-solving, web automation, and AI-powered content generation.',
  summary:
    'AI & Machine Learning undergraduate at Chitkara University with a 9.39/10 CGPA and a focus on building practical software systems. Develops independent projects across computer vision, algorithmic problem-solving, web automation and AI-powered content generation. Seeking an AI/ML internship to contribute strong programming fundamentals while gaining hands-on experience with real-world intelligent systems.',
  email: 'ikjot3568.beai25@chitkara.edu.in',
  phone: '+91 7696546979',
  linkedin: 'https://www.linkedin.com/in/ikjot-singh-b94607309/',
  github: 'https://github.com/IkjotSingh-13',
  portraitPath: `${import.meta.env.BASE_URL}images/ikjot-portrait.jpg`,
  cvPdfPath: `${import.meta.env.BASE_URL}Ikjot_Singh_CV.pdf`,
  cvPdfName: 'Ikjot_Singh_CV.pdf',
  education: {
    institution: 'Chitkara University',
    degree: 'B.E. Computer Science & Engineering (AI & ML)',
    semester: '3rd Semester',
    graduation: 'Expected Graduation: 2029',
    cgpa: '9.39',
    cgpaScale: '10',
  },
  experience: {
    title: 'Independent Software Developer | Personal Projects',
    period: 'Ongoing',
    bullets: [
      'Independently design, build and iterate on software projects involving AI-powered automation, computer vision, web applications and algorithmic problem-solving.',
      'Take projects from concept to working prototypes, integrating APIs, development tools and application components as required.',
    ],
  },
  interests: [
    {
      title: 'Automated 3D Animation Pipelines',
      description:
        'Combining procedural 3D animation, Blender scripting, and generative AI to turn structured topics into end-to-end visual explanations.',
      tag: '3D + AI',
    },
    {
      title: 'Hardware-Based Projects',
      description:
        'Hands-on prototyping with physical systems, sensors, and real-world computer vision interfaces beyond pure software sandboxes.',
      tag: 'Hardware',
    },
    {
      title: 'AI Agent Workflows & MCP Integrations',
      description:
        'Designing multi-step agentic orchestration, Model Context Protocol (MCP) bridges, and deterministic API-based automation.',
      tag: 'Agents & MCP',
    },
  ],
};

export const PROJECTS: ProjectItem[] = [
  {
    id: 'video-pipeline',
    index: '01',
    title: 'Automated Educational Video Generation Pipeline',
    subtitle: 'Python | LLM APIs | Text-to-Speech | Video Processing',
    status: 'Completed',
    category: 'AI & Automation',
    description:
      'Built an automated pipeline that turns a user-provided topic into an explanatory video, connecting AI script generation, narration, and video rendering in one unified workflow.',
    highlights: [
      'Built a pipeline that turns a user-provided topic into an explanatory video.',
      'Connected AI script generation, narration and video rendering in one automated workflow.',
    ],
    tech: ['Python', 'LLM APIs', 'Text-to-Speech', 'Video Processing'],
    labMode: 'pipeline',
    accent: '#38BDF8',
    architecture: ['Topic Input', 'LLM Script Gen', 'Text-to-Speech', 'Scene Render', 'Video Output'],
  },
  {
    id: 'rubiks-solver',
    index: '02',
    title: "Rubik's Cube Vision-Based Solver",
    subtitle: 'Python | OpenCV | Computer Vision | Algorithm Design',
    status: 'Completed',
    category: 'Computer Vision',
    description:
      'Developed a system to interpret cube faces from visual input, convert detected colours into a structured cube state, and independently calculate the exact moves required to solve the cube.',
    highlights: [
      'Developed a system to interpret cube faces from visual input and convert detected colours into a structured cube state.',
      'Implemented the solving logic independently to calculate the moves required to solve the cube.',
    ],
    tech: ['Python', 'OpenCV', 'Computer Vision', 'Algorithm Design'],
    labMode: 'cube',
    accent: '#F59E0B',
    architecture: ['Visual Input', 'OpenCV Detection', 'Cube State', 'Solver Logic', 'Move Sequence'],
  },
  {
    id: 'wiki-optimizer',
    index: '03',
    title: 'Wikipedia Navigation Path Optimizer',
    subtitle: 'Python | Web Scraping | BeautifulSoup | Graph Search',
    status: 'Completed',
    category: 'Algorithms',
    description:
      'Built a solver that finds efficient routes between Wikipedia articles using only page hyperlinks and directed graph traversal techniques.',
    highlights: [
      'Built a solver that finds routes between Wikipedia articles using page hyperlinks and graph traversal techniques.',
      'Respects live hyperlink topology and game constraints while optimizing hop efficiency.',
    ],
    tech: ['Python', 'Web Scraping', 'BeautifulSoup', 'Graph Search'],
    labMode: 'wiki',
    accent: '#818CF8',
    architecture: ['Start Article', 'BeautifulSoup', 'Link Graph', 'Graph Search', 'Optimal Route'],
  },
  {
    id: 'virtual-tryon',
    index: '04',
    title: 'Virtual Clothing Try-On Website',
    subtitle: 'JavaScript | React | Tailwind CSS | API Integration',
    status: 'Completed',
    category: 'Web & ML',
    description:
      'Developed a web application for uploading images and previewing clothing through an integrated virtual try-on workflow.',
    highlights: [
      'Developed a web application for uploading images and previewing clothing through an integrated virtual try-on workflow.',
      'Streamlined React + Tailwind CSS interface backed by API-driven garment fitting.',
    ],
    tech: ['JavaScript', 'React', 'Tailwind CSS', 'API Integration'],
    labMode: 'cloth',
    accent: '#2DD4BF',
    architecture: ['Image Upload', 'Garment Select', 'API Workflow', 'Try-On Blend', 'Live Preview'],
  },
  {
    id: 'attendance-system',
    index: '05',
    title: 'University Attendance Management System',
    subtitle: 'Python | Streamlit | Database Management',
    status: 'In Progress',
    category: 'Full-Stack',
    description:
      'Developing a university attendance application for managing student records, real-time attendance tracking, and structured reporting.',
    highlights: [
      'Developing an attendance application for student records, attendance tracking and reporting.',
      'Built with Python, Streamlit, and structured relational database management.',
    ],
    tech: ['Python', 'Streamlit', 'Database Management', 'SQL'],
    accent: '#A855F7',
    architecture: ['Student Records', 'Streamlit UI', 'Attendance Log', 'DBMS Storage', 'Reports'],
  },
];

export const SKILL_GROUPS: SkillGroup[] = [
  {
    id: 'programming',
    title: 'Programming',
    badge: 'Core Languages',
    items: ['Python', 'Java', 'C', 'JavaScript', 'SQL'],
    accentColor: '#38BDF8',
  },
  {
    id: 'web',
    title: 'Web Development',
    badge: 'Frontend & APIs',
    items: ['React.js', 'HTML5', 'CSS3', 'Tailwind CSS', 'REST API integration'],
    accentColor: '#2DD4BF',
  },
  {
    id: 'aiml',
    title: 'AI & Computer Vision',
    badge: 'ML & Vision Stack',
    items: ['OpenCV', 'NumPy', 'Pandas', 'scikit-learn', 'Machine Learning Fundamentals'],
    accentColor: '#818CF8',
  },
  {
    id: 'databases',
    title: 'Databases',
    badge: 'Data Persistence',
    items: ['MySQL', 'SQLite', 'MongoDB', 'DBMS'],
    accentColor: '#F59E0B',
  },
  {
    id: 'tools',
    title: 'Tools',
    badge: 'Workflow & Infra',
    items: ['Git', 'GitHub', 'Docker', 'Streamlit', 'Postman'],
    accentColor: '#38BDF8',
  },
  {
    id: 'additional',
    title: 'Additional & 3D',
    badge: 'Agentic & Creative',
    items: ['MCP', 'LLM API integration', 'Prompt Engineering', 'Blender', '3D Modelling'],
    accentColor: '#EC4899',
  },
];

export function triggerCVDownload() {
  const link = document.createElement('a');
  link.href = PROFILE.cvPdfPath;
  link.download = PROFILE.cvPdfName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
