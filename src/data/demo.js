export function getDefaultData() {
  return {
    settings: {
      brandName: 'Heroes',
      ownerName: 'Daniel Carter',
      ownerEmail: 'daniel@heroes.example',
      plan: 'Free Trial (7 Days Left)',
      currency: 'USD',
      emailAlerts: true,
      slackDigest: true,
      showUpgradeCard: true,
    },
    ui: {
      revenueMode: 'revenue', // 'revenue' | 'expense' | 'both'
      revenueRange: '6M',     // '6M' | '1Y'
      highlightedMemberId: 'TM-02',
      highlightedClientId: 'CL-04',
      countdownSeconds: 15 * 3600 + 25 * 60 + 34, // Exact 15:25:34 starting display
    },
    projects: [
      { id: 'PRJ-101', name: 'Website Redesign', client: 'James Anderson', category: 'Design', status: 'In Progress', progress: 74, budget: 38500, deadline: '2026-12-28', icon: 'layout-template', color: '#4F46E5', description: 'Complete responsive overhaul of the corporate web portal with new Heroes design system.' },
      { id: 'PRJ-102', name: 'App Development', client: 'Sarah Johnson', category: 'Mobile', status: 'In Progress', progress: 88, budget: 64200, deadline: '2027-01-12', icon: 'smartphone', color: '#10B981', description: 'Native iOS and Android customer loyalty app with real-time order tracking.' },
      { id: 'PRJ-103', name: 'Brand Campaign', client: 'Michael Klark', category: 'Marketing', status: 'In Review', progress: 62, budget: 29800, deadline: '2026-12-22', icon: 'megaphone', color: '#F59E0B', description: 'Q1 multi-channel product launch campaign, motion reels, and landing funnel.' },
      { id: 'PRJ-104', name: 'Landing Page Design', client: 'Abdur Rahman', category: 'Design', status: 'On Hold', progress: 35, budget: 18400, deadline: '2027-01-05', icon: 'app-window', color: '#F43F5E', description: 'High-converting SaaS conversion landing page with interactive ROI calculator.' },
      { id: 'PRJ-105', name: 'Cloud ERP Migration', client: 'Elena Vance', category: 'Engineering', status: 'Completed', progress: 100, budget: 92000, deadline: '2026-12-04', icon: 'database', color: '#10B981', description: 'Zero-downtime database and microservices migration to cloud infrastructure.' },
      { id: 'PRJ-106', name: 'Checkout Optimization', client: 'Marcus Vance', category: 'Engineering', status: 'In Progress', progress: 56, budget: 41500, deadline: '2027-01-18', icon: 'credit-card', color: '#4F46E5', description: 'One-click wallet payments and localized subscription billing checkout flow.' },
      { id: 'PRJ-107', name: 'AI Support Assistant', client: 'Priya Patel', category: 'AI & Data', status: 'Completed', progress: 100, budget: 54000, deadline: '2026-11-29', icon: 'sparkles', color: '#10B981', description: 'Automated helpdesk triage bot trained on product documentation.' },
      { id: 'PRJ-108', name: 'Analytics Data Lake', client: 'James Anderson', category: 'AI & Data', status: 'In Review', progress: 91, budget: 48600, deadline: '2026-12-20', icon: 'bar-chart-3', color: '#F59E0B', description: 'Unified executive BI warehouse syncing CRM, billing, and product telemetry.' },
      { id: 'PRJ-109', name: 'Design System v3', client: 'Sarah Johnson', category: 'Design', status: 'Completed', progress: 100, budget: 31000, deadline: '2026-11-18', icon: 'layers', color: '#10B981', description: 'Tokenized component library in Figma and production Tailwind tokens.' },
      { id: 'PRJ-110', name: 'Security Audit Portal', client: 'Michael Klark', category: 'Engineering', status: 'On Hold', progress: 22, budget: 27500, deadline: '2027-02-02', icon: 'shield-check', color: '#F43F5E', description: 'SOC2 Type II compliance tracker and automated access control dashboard.' },
    ],
    invoices: [
      { id: 'INV-2026-01', client: 'James Anderson', project: 'Website Redesign', amount: 46500, expense: 18200, month: 'Jan', date: '2026-01-18', status: 'Paid' },
      { id: 'INV-2026-02', client: 'Sarah Johnson', project: 'App Development', amount: 52800, expense: 21400, month: 'Feb', date: '2026-02-14', status: 'Paid' },
      { id: 'INV-2026-03', client: 'Michael Klark', project: 'Brand Campaign', amount: 44100, expense: 19800, month: 'Mar', date: '2026-03-22', status: 'Paid' },
      { id: 'INV-2026-04', client: 'Elena Vance', project: 'Cloud ERP Migration', amount: 68200, expense: 24500, month: 'Apr', date: '2026-04-19', status: 'Paid' },
      { id: 'INV-2026-05', client: 'Abdur Rahman', project: 'Landing Page Design', amount: 34400, expense: 16900, month: 'May', date: '2026-05-11', status: 'Pending' },
      { id: 'INV-2026-06', client: 'Priya Patel', project: 'AI Support Assistant', amount: 38500, expense: 15200, month: 'Jun', date: '2026-06-24', status: 'Paid' },
      { id: 'INV-2026-07', client: 'Marcus Vance', project: 'Checkout Optimization', amount: 21500, expense: 8900, month: 'Apr', date: '2026-04-28', status: 'Overdue' },
    ],
    clients: [
      { id: 'CL-01', name: 'James Anderson', company: 'Northstar FinTech', email: 'j.anderson@northstar.example', totalSpent: 28400, projectsCount: 4, status: 'Active', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=160&h=160&q=80' },
      { id: 'CL-02', name: 'Sarah Johnson', company: 'Lumina Health', email: 'sarah@luminahealth.example', totalSpent: 24900, projectsCount: 3, status: 'Active', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=160&h=160&q=80' },
      { id: 'CL-03', name: 'Michael Klark', company: 'Vertex Retail', email: 'm.klark@vertexretail.example', totalSpent: 19800, projectsCount: 2, status: 'Active', avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=160&h=160&q=80' },
      { id: 'CL-04', name: 'Abdur Rahman', company: 'Aether Cloud', email: 'abdur@aethercloud.example', totalSpent: 32500, projectsCount: 5, status: 'VIP', avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=160&h=160&q=80' },
      { id: 'CL-05', name: 'Elena Vance', company: 'Vance Logistics', email: 'elena@vancelogistics.example', totalSpent: 29600, projectsCount: 3, status: 'VIP', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=160&h=160&q=80' },
      { id: 'CL-06', name: 'Priya Patel', company: 'Solaris AI', email: 'priya@solarisai.example', totalSpent: 21200, projectsCount: 2, status: 'Active', avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=160&h=160&q=80' },
    ],
    team: [
      { id: 'TM-01', name: 'James R.', fullName: 'James Robinson', role: 'Lead UI Engineer', department: 'Design', score: 70, tasksCompleted: 34, status: 'Online', email: 'james@heroes.example', avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=160&h=160&q=80' },
      { id: 'TM-02', name: 'Olivia F.', fullName: 'Olivia Foster', role: 'Principal Product Designer', department: 'Design', score: 80, tasksCompleted: 46, status: 'Online', email: 'olivia@heroes.example', avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=160&h=160&q=80' },
      { id: 'TM-03', name: 'Kair H.', fullName: 'Kair Harrison', role: 'Staff Frontend Architect', department: 'Engineering', score: 90, tasksCompleted: 52, status: 'Online', email: 'kair@heroes.example', avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=160&h=160&q=80' },
      { id: 'TM-04', name: 'Abraham M.', fullName: 'Abraham Morales', role: 'Growth & Analytics Lead', department: 'Operations', score: 60, tasksCompleted: 29, status: 'In Meeting', email: 'abraham@heroes.example', avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=160&h=160&q=80' },
      { id: 'TM-05', name: 'Chloe N.', fullName: 'Chloe Nakamura', role: 'Backend Solutions Lead', department: 'Engineering', score: 86, tasksCompleted: 41, status: 'Online', email: 'chloe@heroes.example', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=160&h=160&q=80' },
    ],
    meetings: [
      { id: 'MT-01', title: 'Q4 Executive Revenue Sync', client: 'Abdur Rahman', date: '2026-12-14', time: '09:00 AM', duration: '45 min', host: 'Olivia F.', status: 'Scheduled' },
      { id: 'MT-02', title: 'Website Redesign Prototype Review', client: 'James Anderson', date: '2026-12-14', time: '02:00 PM', duration: '60 min', host: 'James R.', status: 'Scheduled' },
      { id: 'MT-03', title: 'Mobile App Sprint 8 Demo', client: 'Sarah Johnson', date: '2026-12-15', time: '11:30 AM', duration: '30 min', host: 'Kair H.', status: 'Confirmed' },
      { id: 'MT-04', title: 'Brand Campaign Media Sign-Off', client: 'Michael Klark', date: '2026-12-16', time: '04:00 PM', duration: '45 min', host: 'Abraham M.', status: 'Completed' },
    ],
    reports: [
      { id: 'RPT-01', title: 'Monthly Revenue & Margin Digest', type: 'Financial', period: 'Jun 2026', author: 'Daniel Carter', createdAt: '2026-12-10', status: 'Published' },
      { id: 'RPT-02', title: 'Engineering Sprint Velocity Audit', type: 'Performance', period: 'Q4 2026', author: 'Kair H.', createdAt: '2026-12-08', status: 'Published' },
      { id: 'RPT-03', title: 'Client Retention & LTV Forecast', type: 'Clientele', period: 'FY 2026', author: 'Olivia F.', createdAt: '2026-12-05', status: 'Draft' },
      { id: 'RPT-04', title: 'Design System Adoption Metrics', type: 'Operations', period: 'Nov 2026', author: 'James R.', createdAt: '2026-12-01', status: 'Published' },
    ],
    notifications: [
      { id: 'NT-01', title: 'Invoice #INV-2026-06 Paid', desc: 'Priya Patel settled $38,500 for AI Support Assistant.', time: '8m ago', read: false, icon: 'wallet', color: 'emerald' },
      { id: 'NT-02', title: 'Project Milestone Reached', desc: 'App Development reached 88% completion ahead of schedule.', time: '42m ago', read: false, icon: 'check-circle', color: 'indigo' },
      { id: 'NT-03', title: 'Upcoming Client Review', desc: 'Q4 Executive Revenue Sync starts in 15 hours.', time: '2h ago', read: false, icon: 'calendar', color: 'amber' },
      { id: 'NT-04', title: 'New Report Published', desc: 'Engineering Sprint Velocity Audit is ready to inspect.', time: 'Yesterday', read: true, icon: 'file-bar-chart', color: 'slate' },
    ],
    messages: [
      { id: 'MS-01', sender: 'Olivia F.', avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=160&h=160&q=80', text: 'Updated the prototype tokens for James Anderson!', time: '5m ago' },
      { id: 'MS-02', sender: 'Kair H.', avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=160&h=160&q=80', text: 'Chart telemetry pipeline deployed to production.', time: '1h ago' },
      { id: 'MS-03', sender: 'Abdur Rahman', avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=160&h=160&q=80', text: 'Looking forward to tomorrow’s Q4 sync call.', time: '3h ago' },
    ],
  };
}
