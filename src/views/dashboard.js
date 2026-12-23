import { escapeHtml, formatCountdown, formatCurrency, generateAvatarSvg } from '../ui/format.js';

export function renderDashboard(state, rev, pCounts, projectsTable) {
  const showPromo = state.settings.showUpgradeCard !== false;

  // Top 4 Team members for 1:1 widget
  const topTeam = state.team.slice(0, 4);
  // Top 4 Active projects for 1:1 widget
  const activeProjects = state.projects.slice(0, 4);
  // Top 5 Clients for 1:1 widget
  const topClients = state.clients.slice(0, 5);
  const selectedClient = topClients.find((c) => c.id === state.ui.highlightedClientId) || topClients[3] || topClients[0];

  const isRevMode = state.ui.revenueMode !== 'expense';

  return `
    <!-- Page Header & Quick Action Pill Buttons (1:1 Alignment) -->
    <div class="flex flex-col xl:flex-row xl:items-center justify-between gap-4 mb-6 stagger-card delay-1">
      <div>
        <h1 class="text-[28px] sm:text-[31px] font-bold tracking-tight text-slate-900 leading-tight">Dashboard Overview</h1>
        <p class="text-sm text-slate-500 mt-1">Here's what's happening with your <span class="font-semibold text-brand-600">${escapeHtml(state.settings.brandName)}</span> business today</p>
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <button data-click="openEntityModal" data-entity="invoices" class="h-10 px-4 rounded-full bg-[#EAEBF2] hover:bg-white hover:shadow-sm border border-transparent hover:border-slate-200 text-slate-700 hover:text-brand-600 text-xs sm:text-[13px] font-semibold inline-flex items-center gap-2 transition-all">
          <i data-lucide="file-text" class="w-4 h-4"></i> Create Invoice
        </button>
        <button data-click="openEntityModal" data-entity="reports" class="h-10 px-4 rounded-full bg-[#EAEBF2] hover:bg-white hover:shadow-sm border border-transparent hover:border-slate-200 text-slate-700 hover:text-brand-600 text-xs sm:text-[13px] font-semibold inline-flex items-center gap-2 transition-all">
          <i data-lucide="file-bar-chart-2" class="w-4 h-4"></i> Create A Report
        </button>
        <button data-click="openEntityModal" data-entity="clients" class="h-10 px-4 rounded-full bg-[#EAEBF2] hover:bg-white hover:shadow-sm border border-transparent hover:border-slate-200 text-slate-700 hover:text-brand-600 text-xs sm:text-[13px] font-semibold inline-flex items-center gap-2 transition-all">
          <i data-lucide="user-plus" class="w-4 h-4"></i> Add Client
        </button>
        <button data-click="openEntityModal" data-entity="projects" class="h-10 px-5 rounded-full bg-brand-950 hover:bg-brand-600 text-white text-xs sm:text-[13px] font-semibold inline-flex items-center gap-2 shadow-md shadow-brand-950/15 transition-all hover:scale-[1.02]">
          <i data-lucide="plus" class="w-4 h-4"></i> New Project
        </button>
      </div>
    </div>

    <!-- 1:1 ASYMMETRIC BENTO GRID (3 Columns on Desktop) -->
    <div class="grid grid-cols-12 gap-5 items-stretch">

      <!-- COLUMN 1 (Left Full-Height Upgrade to Pro Card) -->
      ${showPromo ? `
      <div class="col-span-12 md:col-span-5 xl:col-span-3 flex flex-col stagger-card delay-2">
        <div class="upgrade-card-bg bento-card relative rounded-[26px] p-6 border border-white/80 shadow-card flex flex-col justify-between h-full min-h-[540px] overflow-hidden">
          <!-- Top Row -->
          <div class="flex items-start justify-between gap-2 relative z-10">
            <div>
              <h2 class="text-[20px] font-bold text-slate-900 tracking-tight">Upgrade to Pro</h2>
              <p class="text-[13px] text-slate-600 mt-1 leading-snug max-w-[185px]">Get advanced analytics and powerful features.</p>
            </div>
            <button data-click="dismissUpgradeCard" class="w-8 h-8 rounded-full bg-white/65 hover:bg-white text-slate-600 hover:text-slate-900 flex items-center justify-center transition-all shadow-sm shrink-0" title="Dismiss Card">
              <i data-lucide="x" class="w-4 h-4"></i>
            </button>
          </div>

          <!-- Center 3D Iridescent Faceted Crystal Illustration (Crisp SVG, Zero Broken Links) -->
          <div class="my-4 flex items-center justify-center relative z-10">
            <div class="relative animate-crystal">
              <div class="absolute inset-0 blur-2xl bg-gradient-to-tr from-brand-400/35 via-fuchsia-300/30 to-amber-300/40 rounded-full scale-75"></div>
              <svg width="164" height="196" viewBox="0 0 180 216" fill="none" xmlns="http://www.w3.org/2000/svg" class="relative drop-shadow-[0_20px_25px_rgba(79,70,229,0.22)]">
                <defs>
                  <linearGradient id="cTopL" x1="90" y1="12" x2="26" y2="122" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stop-color="#818CF8" stop-opacity="0.95"/>
                    <stop offset="55%" stop-color="#C7D2FE" stop-opacity="0.72"/>
                    <stop offset="100%" stop-color="#FDE68A" stop-opacity="0.78"/>
                  </linearGradient>
                  <linearGradient id="cTopR" x1="90" y1="12" x2="154" y2="122" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stop-color="#A5B4FC" stop-opacity="0.9"/>
                    <stop offset="50%" stop-color="#F5D0FE" stop-opacity="0.72"/>
                    <stop offset="100%" stop-color="#93C5FD" stop-opacity="0.88"/>
                  </linearGradient>
                  <linearGradient id="cMid" x1="90" y1="18" x2="90" y2="152" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.85"/>
                    <stop offset="45%" stop-color="#E0E7FF" stop-opacity="0.52"/>
                    <stop offset="100%" stop-color="#FDE68A" stop-opacity="0.75"/>
                  </linearGradient>
                  <linearGradient id="cBotL" x1="26" y1="122" x2="90" y2="202" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stop-color="#FDBA74" stop-opacity="0.82"/>
                    <stop offset="100%" stop-color="#818CF8" stop-opacity="0.75"/>
                  </linearGradient>
                  <linearGradient id="cBotR" x1="154" y1="122" x2="90" y2="202" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stop-color="#93C5FD" stop-opacity="0.82"/>
                    <stop offset="100%" stop-color="#F59E0B" stop-opacity="0.65"/>
                  </linearGradient>
                </defs>
                <!-- Outer Crystal Facets -->
                <polygon points="90,10 24,120 90,150" fill="url(#cTopL)" stroke="rgba(255,255,255,0.85)" stroke-width="1.5"/>
                <polygon points="90,10 156,120 90,150" fill="url(#cTopR)" stroke="rgba(255,255,255,0.85)" stroke-width="1.5"/>
                <!-- Inner Core Facets -->
                <polygon points="90,10 56,112 90,148 124,112" fill="url(#cMid)" stroke="rgba(255,255,255,0.9)" stroke-width="1.2"/>
                <polygon points="90,54 66,112 90,136 114,112" fill="rgba(255,255,255,0.48)" stroke="rgba(255,255,255,0.85)" stroke-width="1"/>
                <!-- Bottom Facets -->
                <polygon points="24,120 90,150 90,204" fill="url(#cBotL)" stroke="rgba(255,255,255,0.75)" stroke-width="1.5"/>
                <polygon points="156,120 90,150 90,204" fill="url(#cBotR)" stroke="rgba(255,255,255,0.75)" stroke-width="1.5"/>
                <!-- Center Specular Ridge -->
                <line x1="90" y1="10" x2="90" y2="204" stroke="rgba(255,255,255,0.8)" stroke-width="1.4"/>
                <line x1="24" y1="120" x2="156" y2="120" stroke="rgba(255,255,255,0.55)" stroke-width="1"/>
              </svg>
            </div>
          </div>

          <!-- Bottom Trial & CTA Section -->
          <div class="space-y-3.5 relative z-10">
            <div class="flex items-center justify-between pt-2 border-t border-white/50">
              <span class="text-[15px] font-bold text-slate-900">Free Trial</span>
              <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-accent-400 text-slate-950 text-xs font-bold shadow-sm">
                <i data-lucide="crown" class="w-3.5 h-3.5"></i> 7 Days
              </span>
            </div>

            <button data-click="openUpgradeModal" class="w-full text-left p-3.5 rounded-2xl bg-white/55 hover:bg-white/80 backdrop-blur-md border border-white/70 flex items-center gap-3 transition-all group">
              <div class="w-10 h-10 rounded-xl bg-white/80 flex items-center justify-center text-brand-700 shrink-0 shadow-sm group-hover:scale-105 transition-transform">
                <i data-lucide="help-circle" class="w-5 h-5"></i>
              </div>
              <div class="min-w-0">
                <p class="text-[13px] font-bold text-slate-900">Need Help Deciding?</p>
                <p class="text-[11px] text-slate-600 truncate">Compare Plans or Contact sales</p>
              </div>
            </button>

            <button data-click="openUpgradeModal" class="w-full h-12 rounded-full bg-brand-950 hover:bg-brand-600 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-lg shadow-brand-950/20 transition-all hover:scale-[1.01]">
              Upgrade Now <i data-lucide="arrow-right" class="w-4 h-4"></i>
            </button>
          </div>
        </div>
      </div>
      ` : ''}

      <!-- COLUMN 2 (Middle Area: Revenue Overview + Team Performance + Active Projects) -->
      <div class="col-span-12 ${showPromo ? 'md:col-span-7 xl:col-span-6' : 'md:col-span-8 xl:col-span-9'} flex flex-col gap-5">

        <!-- Top Middle Card: Revenue Overview -->
        <div class="bento-card bg-white rounded-[26px] p-6 border border-slate-200/70 shadow-card stagger-card delay-3">
          <div class="flex items-center justify-between gap-2 mb-4">
            <h2 class="text-[17px] font-bold text-slate-900">Revenue Overview</h2>
            <div class="flex items-center gap-2">
              <div class="inline-flex bg-slate-100 p-0.5 rounded-full">
                <button data-click="setRevenueRange" data-value="6M" class="px-2.5 py-1 rounded-full text-[11px] font-bold transition-all ${state.ui.revenueRange === '6M' ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-500 hover:text-slate-800'}">6M</button>
                <button data-click="setRevenueRange" data-value="1Y" class="px-2.5 py-1 rounded-full text-[11px] font-bold transition-all ${state.ui.revenueRange === '1Y' ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-500 hover:text-slate-800'}">1Y</button>
              </div>
              <button data-click="navigateTo" data-value="analytics" class="w-9 h-9 rounded-full bg-slate-100 hover:bg-brand-50 text-slate-500 hover:text-brand-600 flex items-center justify-center transition-colors" title="Open Full Revenue Analytics">
                <i data-lucide="maximize-2" class="w-4 h-4"></i>
              </button>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
            <!-- Left KPI + Series Toggle Pills -->
            <div class="sm:col-span-4 flex flex-col justify-between h-full">
              <div>
                <p class="text-xs font-medium text-slate-500">${isRevMode ? 'This Month Earning' : 'This Month Expense'}</p>
                <p id="kpi-revenue-val" class="text-[30px] sm:text-[32px] font-extrabold text-slate-900 tracking-tight tabular-nums mt-0.5 leading-none">${formatCurrency(isRevMode ? rev.thisMonthEarning : rev.thisMonthExpense, true)}</p>
                <div class="inline-flex items-center gap-1 mt-2 text-xs font-bold ${isRevMode ? 'text-emerald-600' : 'text-amber-600'}">
                  <i data-lucide="${isRevMode ? 'trending-up' : 'trending-down'}" class="w-3.5 h-3.5"></i>
                  <span>${isRevMode ? '12.5%' : '4.2%'}</span>
                </div>
              </div>

              <div class="flex sm:flex-col gap-2 mt-5">
                <button data-click="setRevenueMode" data-value="revenue" class="flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold transition-all w-fit ${state.ui.revenueMode === 'revenue' ? 'bg-brand-50 text-brand-900 ring-1 ring-brand-200' : 'bg-slate-50 text-slate-500 hover:bg-slate-100'}">
                  <span class="w-2 h-2 rounded-full ${state.ui.revenueMode === 'revenue' ? 'bg-brand-600' : 'bg-slate-300'}"></span>
                  Revenue
                </button>
                <button data-click="setRevenueMode" data-value="expense" class="flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold transition-all w-fit ${state.ui.revenueMode === 'expense' ? 'bg-amber-50 text-amber-900 ring-1 ring-amber-200' : 'bg-slate-50 text-slate-500 hover:bg-slate-100'}">
                  <span class="w-2 h-2 rounded-full ${state.ui.revenueMode === 'expense' ? 'bg-accent-500' : 'border border-slate-400 bg-transparent'}"></span>
                  Expense
                </button>
              </div>
            </div>

            <!-- Right Smooth Area/Line Chart -->
            <div class="sm:col-span-8 h-[190px] relative">
              <canvas id="dashboard-revenue-chart"></canvas>
            </div>
          </div>
        </div>

        <!-- Bottom Middle Split: Team Performance + Active Projects -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-5 flex-1">

          <!-- Team Performance Card -->
          <div class="bento-card bg-white rounded-[26px] p-6 border border-slate-200/70 shadow-card flex flex-col justify-between stagger-card delay-4">
            <div class="flex items-center justify-between gap-2 mb-4">
              <h2 class="text-[17px] font-bold text-slate-900">Team Performance</h2>
              <button data-click="navigateTo" data-value="team" class="w-9 h-9 rounded-full bg-slate-100 hover:bg-brand-50 text-slate-500 hover:text-brand-600 flex items-center justify-center transition-colors" title="View Team Directory">
                <i data-lucide="maximize-2" class="w-4 h-4"></i>
              </button>
            </div>

            <div class="space-y-4">
              ${topTeam.map((member) => {
                const isHighlighted = member.id === state.ui.highlightedMemberId;
                return `
                  <div data-click="highlightTeamMember" data-value="${escapeHtml(member.id)}" class="cursor-pointer group">
                    <div class="flex items-center justify-between text-[13px] mb-1.5">
                      <span class="font-medium ${isHighlighted ? 'text-slate-900 font-semibold' : 'text-slate-500 group-hover:text-slate-800'} transition-colors">${escapeHtml(member.name)}</span>
                      <span class="font-bold text-slate-900 tabular-nums">${member.score}%</span>
                    </div>
                    <div class="w-full h-6 rounded-lg bg-slate-100/70 overflow-hidden p-0.5">
                      <div
                        class="h-full rounded-[6px] progress-fill ${isHighlighted ? 'striped-accent-bar shadow-sm' : 'bg-[#EAEBF2] group-hover:bg-brand-100'}"
                        style="width: ${Math.min(100, Math.max(8, member.score))}%"
                      ></div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>

          <!-- Active Projects Card -->
          <div class="bento-card bg-white rounded-[26px] p-6 border border-slate-200/70 shadow-card flex flex-col justify-between stagger-card delay-5">
            <div class="flex items-center justify-between gap-2 mb-4">
              <h2 class="text-[17px] font-bold text-slate-900">Active Projects</h2>
              <button data-click="navigateTo" data-value="projects" class="w-9 h-9 rounded-full bg-slate-100 hover:bg-brand-50 text-slate-500 hover:text-brand-600 flex items-center justify-center transition-colors" title="Manage All Projects">
                <i data-lucide="maximize-2" class="w-4 h-4"></i>
              </button>
            </div>

            <div class="space-y-3.5">
              ${activeProjects.map((proj) => `
                <div data-click="openDetailDrawer" data-entity="projects" data-id="${escapeHtml(proj.id)}" class="flex items-center gap-3 p-1.5 -mx-1.5 rounded-2xl hover:bg-slate-50 cursor-pointer transition-colors group">
                  <div class="w-10 h-10 rounded-2xl bg-slate-100 group-hover:bg-brand-50 text-slate-600 group-hover:text-brand-600 flex items-center justify-center shrink-0 transition-colors">
                    <i data-lucide="${escapeHtml(proj.icon || 'folder')}" class="w-[18px] h-[18px]"></i>
                  </div>
                  <div class="flex-1 min-w-0">
                    <p class="text-[13px] font-bold text-slate-900 truncate group-hover:text-brand-700 transition-colors">${escapeHtml(proj.name)}</p>
                    <p class="text-[11px] text-slate-400 truncate">Client: ${escapeHtml(proj.client)}</p>
                    <div class="w-full h-1.5 rounded-full bg-slate-100 mt-1.5 overflow-hidden">
                      <div class="h-full rounded-full progress-fill" style="width: ${proj.progress}%; background-color: ${escapeHtml(proj.color || '#4F46E5')}"></div>
                    </div>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      </div>

      <!-- COLUMN 3 (Right Stack: Project Status Gauge + Next Meeting Countdown + Top Clients) -->
      <div class="col-span-12 ${showPromo ? 'xl:col-span-3' : 'md:col-span-4 xl:col-span-3'} grid grid-cols-1 md:grid-cols-3 xl:grid-cols-1 gap-5">

        <!-- Project Status Semi-Circle Gauge -->
        <div class="bento-card bg-white rounded-[26px] p-6 border border-slate-200/70 shadow-card flex flex-col justify-between stagger-card delay-4">
          <div class="flex items-center justify-between gap-2">
            <h2 class="text-[17px] font-bold text-slate-900">Project Status</h2>
            <button data-click="navigateTo" data-value="projects" class="w-9 h-9 rounded-full bg-slate-100 hover:bg-brand-50 text-slate-500 hover:text-brand-600 flex items-center justify-center transition-colors" title="Filter Projects by Status">
              <i data-lucide="maximize-2" class="w-4 h-4"></i>
            </button>
          </div>

          <div class="relative h-[138px] mt-1 flex items-center justify-center">
            <canvas id="dashboard-status-gauge"></canvas>
            <div class="absolute bottom-3 text-center pointer-events-none">
              <p id="kpi-projects-total" class="text-[32px] font-extrabold text-slate-900 leading-none tabular-nums">${pCounts.total}</p>
              <p class="text-[11px] font-medium text-slate-500 mt-1">Active Projects</p>
            </div>
          </div>

          <!-- Interactive Cross-Filter Legend (2x2) -->
          <div class="grid grid-cols-2 gap-x-3 gap-y-2 mt-3 pt-2 border-t border-slate-100">
            ${[
              { label: 'In Progress', count: pCounts['In Progress'], dot: '#4F46E5' },
              { label: 'Completed',   count: pCounts['Completed'],   dot: '#F59E0B' },
              { label: 'In Review',   count: pCounts['In Review'],   dot: '#FCD34D' },
              { label: 'On Hold',     count: pCounts['On Hold'],     dot: '#CBD5E1' },
            ].map((st) => `
              <button data-click="crossFilterDashboardProjects" data-value="${escapeHtml(st.label)}" class="flex items-center gap-1.5 text-left text-[11px] text-slate-600 hover:text-brand-600 transition-colors rounded-md py-0.5">
                <span class="w-2 h-2 rounded-full shrink-0" style="background:${st.dot}"></span>
                <span class="truncate">${st.label} <strong class="text-slate-900">(${st.count})</strong></span>
              </button>
            `).join('')}
          </div>
        </div>

        <!-- Next Meeting In Countdown Card -->
        <div data-click="navigateTo" data-value="meetings" class="bento-card bg-white rounded-[26px] p-6 border border-slate-200/70 shadow-card flex flex-col justify-between cursor-pointer group stagger-card delay-5">
          <div class="flex items-center justify-between gap-2">
            <h2 class="text-[17px] font-bold text-slate-900">Next Meeting In</h2>
            <span class="w-9 h-9 rounded-full bg-slate-100 group-hover:bg-brand-50 text-slate-500 group-hover:text-brand-600 flex items-center justify-center transition-colors">
              <i data-lucide="maximize-2" class="w-4 h-4"></i>
            </span>
          </div>
          <div class="mt-3">
            <p id="live-meeting-countdown" class="text-[36px] sm:text-[38px] font-medium tracking-tight text-slate-900 tabular-nums leading-none">${formatCountdown(state.ui.countdownSeconds)}</p>
            <p class="text-xs text-slate-400 mt-2 truncate">${escapeHtml((state.meetings[0] && state.meetings[0].title) || 'No upcoming meetings')}</p>
          </div>
        </div>

        <!-- Top Clients Avatar Row Card -->
        <div class="bento-card bg-white rounded-[26px] p-6 border border-slate-200/70 shadow-card flex flex-col justify-between stagger-card delay-6">
          <div class="flex items-center justify-between gap-2 mb-6">
            <h2 class="text-[17px] font-bold text-slate-900">Top Clients</h2>
            <button data-click="navigateTo" data-value="clients" class="w-9 h-9 rounded-full bg-slate-100 hover:bg-brand-50 text-slate-500 hover:text-brand-600 flex items-center justify-center transition-colors" title="View All Clients">
              <i data-lucide="maximize-2" class="w-4 h-4"></i>
            </button>
          </div>

          <div class="flex items-center justify-between gap-1 pt-4">
            ${topClients.map((client) => {
              const isSel = selectedClient && client.id === selectedClient.id;
              return `
                <div class="relative flex flex-col items-center">
                  ${isSel ? `
                    <div class="absolute -top-9 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-xl bg-accent-400 text-slate-950 text-[11px] font-extrabold whitespace-nowrap shadow-md animate-bounce" style="animation-duration: 2.6s;">
                      ${formatCurrency(client.totalSpent, true)}
                    </div>
                  ` : ''}
                  <button
                    data-click="selectTopClient" data-value="${escapeHtml(client.id)}"
                    title="${escapeHtml(client.name)} (${formatCurrency(client.totalSpent, true)})"
                    class="relative rounded-full p-0.5 transition-all duration-200 ${isSel ? 'ring-2 ring-accent-400 scale-110 z-10' : 'opacity-85 hover:opacity-100 hover:scale-105'}"
                  >
                    <img
                      src="${escapeHtml(client.avatar)}"
                      alt="${escapeHtml(client.name)}"
                      data-initials="${escapeHtml(client.name.slice(0,2))}"
                      class="w-11 h-11 rounded-full object-cover bg-slate-100"
                    />
                  </button>
                </div>
              `;
            }).join('')}
          </div>
          <div class="mt-3 flex items-center justify-between text-xs text-slate-500">
            <span class="font-semibold text-slate-800 truncate">${selectedClient ? escapeHtml(selectedClient.name) : '—'}</span>
            <span class="text-slate-400 truncate">${selectedClient ? escapeHtml(selectedClient.company) : ''}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Restore Upgrade Banner Pill if Dismissed -->
    ${!showPromo ? `
      <div class="mt-4 flex justify-end">
        <button data-click="restoreUpgradeCard" class="text-xs font-semibold text-brand-600 hover:text-brand-700 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-brand-50 hover:bg-brand-100 transition-colors">
          <i data-lucide="sparkles" class="w-3.5 h-3.5"></i> Show Upgrade to Pro Card
        </button>
      </div>
    ` : ''}

    <!-- BELOW THE FOLD: Full Interactive Projects Management Table (Real-Time Synced) -->
    <section id="dashboard-projects-section" class="mt-7 stagger-card delay-7">
      ${projectsTable}
    </section>
  `;
}
