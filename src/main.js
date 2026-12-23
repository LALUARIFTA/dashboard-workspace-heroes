import '@fontsource-variable/plus-jakarta-sans';
import './styles/dashboard.css';
import { getDefaultData } from './data/demo.js';
import { ENTITY_CONFIG } from './data/entities.js';
import { destroyAllCharts, mountChart } from './ui/charts.js';
import { escapeHtml, formatCountdown, formatCurrency, formatDate, generateAvatarSvg, handleImgError } from './ui/format.js';
import { renderIcons } from './ui/icons.js';
import { renderDashboard } from './views/dashboard.js';
import { filterTableRows, getStatusBadgeClass, renderDataTable } from './views/table.js';

const STORAGE_KEY = 'heroes_workspace_v2_state';
let meetingTimerInterval = null;
let activeConfirmCallback = null;

function animateCountUp(el, target, formatter, duration = 680) {
  if (!el) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    el.textContent = formatter(target);
    return;
  }
  const start = 0;
  const startTime = performance.now();
  function tick(now) {
    const elapsed = now - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = start + (target - start) * eased;
    el.textContent = formatter ? formatter(current) : Math.round(current);
    if (progress < 1) {
      requestAnimationFrame(tick);
    } else {
      el.textContent = formatter ? formatter(target) : target;
    }
  }
  requestAnimationFrame(tick);
}

function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const styles = {
    success: { bg: 'bg-brand-950 text-white border-brand-800', icon: 'check-circle-2', iconColor: 'text-emerald-400' },
    info: { bg: 'bg-white text-slate-900 border-slate-200', icon: 'info', iconColor: 'text-brand-600' },
    warning: { bg: 'bg-amber-50 text-amber-950 border-amber-200', icon: 'alert-triangle', iconColor: 'text-amber-500' },
    error: { bg: 'bg-rose-600 text-white border-rose-700', icon: 'alert-circle', iconColor: 'text-white' },
  };
  const st = styles[type] || styles.success;

  const toast = document.createElement('div');
  toast.className = `pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-2xl border shadow-float text-sm font-medium transition-all duration-300 translate-y-2 opacity-0 ${st.bg}`;
  toast.innerHTML = `
    <i data-lucide="${st.icon}" class="w-4 h-4 shrink-0 ${st.iconColor}"></i>
    <span class="flex-1 leading-snug">${escapeHtml(message)}</span>
    <button data-click="dismissToast" aria-label="Dismiss notification" class="opacity-60 hover:opacity-100 ml-1"><i data-lucide="x" class="w-3.5 h-3.5"></i></button>
  `;
  container.appendChild(toast);
  renderIcons(toast);

  requestAnimationFrame(() => {
    toast.classList.remove('translate-y-2', 'opacity-0');
  });

  setTimeout(() => {
    toast.classList.add('translate-y-2', 'opacity-0');
    setTimeout(() => toast.remove(), 300);
  }, 3600);
}

function loadState() {
  const defaults = getDefaultData();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return defaults;
    return {
      settings: { ...defaults.settings, ...(parsed.settings || {}) },
      ui: { ...defaults.ui, ...(parsed.ui || {}) },
      projects: Array.isArray(parsed.projects) ? parsed.projects : defaults.projects,
      invoices: Array.isArray(parsed.invoices) ? parsed.invoices : defaults.invoices,
      clients: Array.isArray(parsed.clients) ? parsed.clients : defaults.clients,
      team: Array.isArray(parsed.team) ? parsed.team : defaults.team,
      meetings: Array.isArray(parsed.meetings) ? parsed.meetings : defaults.meetings,
      reports: Array.isArray(parsed.reports) ? parsed.reports : defaults.reports,
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : defaults.notifications,
      messages: Array.isArray(parsed.messages) ? parsed.messages : defaults.messages,
    };
  } catch (err) {
    return defaults;
  }
}

let appState = loadState();
let currentRoute = 'dashboard';

// Per-table interactive state (search, filter, sort, pagination, bulk selection)
const tableStates = {
  projects: { search: '', status: 'All', sortBy: 'id', sortDir: 'asc', page: 1, pageSize: 5, selected: [] },
  invoices: { search: '', status: 'All', sortBy: 'date', sortDir: 'desc', page: 1, pageSize: 5, selected: [] },
  clients:  { search: '', status: 'All', sortBy: 'totalSpent', sortDir: 'desc', page: 1, pageSize: 5, selected: [] },
  team:     { search: '', status: 'All', sortBy: 'score', sortDir: 'desc', page: 1, pageSize: 5, selected: [] },
  meetings: { search: '', status: 'All', sortBy: 'date', sortDir: 'asc', page: 1, pageSize: 5, selected: [] },
  reports:  { search: '', status: 'All', sortBy: 'createdAt', sortDir: 'desc', page: 1, pageSize: 5, selected: [] },
};

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
  } catch (e) {
    // Ignore quota or storage restriction
  }
}

function resetDefaultData() {
  try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
  appState = getDefaultData();
  Object.keys(tableStates).forEach((k) => {
    tableStates[k].search = '';
    tableStates[k].status = 'All';
    tableStates[k].page = 1;
    tableStates[k].selected = [];
  });
  saveState();
  renderAll();
  showToast('Workspace reset to default Heroes demo data.', 'info');
}

function getRevenueSummary() {
  const months6 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
  const months12 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const labels = appState.ui.revenueRange === '1Y' ? months12 : months6;

  // Baseline series mirroring the sleek wave from screenshot + live invoice adjustments
  const baseRevMap = { Jan: 162000, Feb: 198000, Mar: 174000, Apr: 177000, May: 221000, Jun: 249000, Jul: 235000, Aug: 258000, Sep: 242000, Oct: 274000, Nov: 268000, Dec: 296000 };
  const baseExpMap = { Jan: 84000, Feb: 96000, Mar: 91000, Apr: 108000, May: 102000, Jun: 114000, Jul: 109000, Aug: 118000, Sep: 112000, Oct: 121000, Nov: 119000, Dec: 128000 };

  const revSeries = labels.map((m) => {
    const invSum = appState.invoices
      .filter((i) => i.month === m && i.status !== 'Overdue')
      .reduce((acc, i) => acc + (Number(i.amount) || 0), 0);
    return (baseRevMap[m] || 180000) + invSum;
  });

  const expSeries = labels.map((m) => {
    const expSum = appState.invoices
      .filter((i) => i.month === m)
      .reduce((acc, i) => acc + (Number(i.expense) || 0), 0);
    return (baseExpMap[m] || 95000) + expSum;
  });

  const totalInvoiceRevenue = appState.invoices
    .filter((i) => i.status !== 'Overdue')
    .reduce((s, i) => s + (Number(i.amount) || 0), 0);
  const totalExpense = appState.invoices
    .reduce((s, i) => s + (Number(i.expense) || 0), 0);

  return {
    labels,
    revSeries,
    expSeries,
    thisMonthEarning: totalInvoiceRevenue,
    thisMonthExpense: totalExpense,
    growthPct: 12.5,
  };
}

function getProjectStatusCounts() {
  const counts = { 'In Progress': 0, 'Completed': 0, 'In Review': 0, 'On Hold': 0 };
  appState.projects.forEach((p) => {
    if (counts[p.status] !== undefined) counts[p.status]++;
    else counts['In Progress']++;
  });
  return {
    ...counts,
    total: appState.projects.length,
  };
}

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: 'layout-grid' },
  { id: 'analytics', label: 'Analytics', icon: 'bar-chart-2' },
  { id: 'projects',  label: 'Projects',  icon: 'folder' },
  { id: 'team',      label: 'Team',      icon: 'users' },
  { id: 'invoices',  label: 'Invoices',  icon: 'wallet' },
  { id: 'clients',   label: 'Clients',   icon: 'user-check' },
  { id: 'meetings',  label: 'Meetings',  icon: 'calendar' },
  { id: 'settings',  label: 'Settings',  icon: 'settings' },
];

function renderSidebar() {
  const nav = document.getElementById('sidebar-nav');
  if (!nav) return;

  nav.innerHTML = NAV_ITEMS.map((item) => {
    const active = currentRoute === item.id;
    return `
      <button
        data-click="navigateTo" data-value="${escapeHtml(item.id)}"
        class="rail-item relative flex items-center gap-3 lg:justify-center w-full lg:w-11 h-11 px-3.5 lg:px-0 rounded-full transition-all duration-200 ${
          active
            ? 'bg-brand-950 text-white shadow-md shadow-brand-900/20 scale-[1.03]'
            : 'bg-[#EAEBF2] lg:bg-[#EAEBF2] text-slate-600 hover:bg-white hover:text-brand-600 hover:shadow-sm'
        }"
        aria-label="${item.label}"
        aria-current="${active ? 'page' : 'false'}"
      >
        <i data-lucide="${item.icon}" class="w-[18px] h-[18px] shrink-0"></i>
        <span class="text-sm font-semibold lg:hidden">${item.label}</span>
        <span class="rail-tooltip hidden lg:block absolute left-14 bg-brand-950 text-white text-xs font-medium px-2.5 py-1.5 rounded-lg whitespace-nowrap shadow-float z-50">${item.label}</span>
      </button>
    `;
  }).join('');
}

function renderTopbarDropdowns() {
  // Notifications
  const unreadCount = appState.notifications.filter((n) => !n.read).length;
  const badge = document.getElementById('notif-badge');
  const pill = document.getElementById('notif-unread-pill');
  const list = document.getElementById('notifications-list');

  if (badge) {
    badge.textContent = unreadCount;
    badge.classList.toggle('hidden', unreadCount === 0);
  }
  if (pill) {
    pill.textContent = unreadCount > 0 ? `${unreadCount} unread` : 'All caught up';
  }
  if (list) {
    const colorMap = {
      emerald: 'bg-emerald-50 text-emerald-600',
      indigo: 'bg-brand-50 text-brand-600',
      amber: 'bg-amber-50 text-amber-600',
      slate: 'bg-slate-100 text-slate-500',
    };
    list.innerHTML = appState.notifications.map((n) => `
      <div data-click="toggleNotificationRead" data-value="${escapeHtml(n.id)}" class="px-4 py-3 flex items-start gap-3 hover:bg-slate-50 cursor-pointer transition-colors ${n.read ? 'opacity-65' : 'bg-brand-50/25'}">
        <div class="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${colorMap[n.color] || colorMap.indigo}">
          <i data-lucide="${n.icon || 'bell'}" class="w-4 h-4"></i>
        </div>
        <div class="flex-1 min-w-0">
          <div class="flex items-center justify-between gap-2">
            <p class="text-xs font-bold text-slate-900 truncate">${escapeHtml(n.title)}</p>
            <span class="text-[11px] text-slate-400 shrink-0">${escapeHtml(n.time)}</span>
          </div>
          <p class="text-xs text-slate-500 mt-0.5 leading-relaxed">${escapeHtml(n.desc)}</p>
        </div>
        ${!n.read ? '<span class="w-2 h-2 rounded-full bg-brand-600 mt-1.5 shrink-0"></span>' : ''}
      </div>
    `).join('');
  }

  // Messages
  const msgList = document.getElementById('messages-list');
  if (msgList) {
    msgList.innerHTML = appState.messages.map((m) => `
      <div data-click="navigateTo" data-value="team" class="px-4 py-3 flex items-start gap-3 hover:bg-slate-50 cursor-pointer transition-colors">
        <img src="${escapeHtml(m.avatar)}" alt="${escapeHtml(m.sender)}" data-initials="${escapeHtml(m.sender.slice(0,2))}" class="w-9 h-9 rounded-full object-cover shrink-0" />
        <div class="flex-1 min-w-0">
          <div class="flex items-center justify-between gap-2">
            <p class="text-xs font-bold text-slate-900">${escapeHtml(m.sender)}</p>
            <span class="text-[11px] text-slate-400">${escapeHtml(m.time)}</span>
          </div>
          <p class="text-xs text-slate-500 mt-0.5 truncate">${escapeHtml(m.text)}</p>
        </div>
      </div>
    `).join('');
  }

  // Profile details
  const pName = document.getElementById('profile-menu-name');
  const pEmail = document.getElementById('profile-menu-email');
  if (pName) pName.textContent = appState.settings.ownerName;
  if (pEmail) pEmail.textContent = appState.settings.ownerEmail;
}

function toggleNotificationRead(id) {
  const target = appState.notifications.find((n) => n.id === id);
  if (target) {
    target.read = true;
    saveState();
    renderTopbarDropdowns();
    renderIcons();
  }
}

function markAllNotificationsRead() {
  appState.notifications.forEach((n) => { n.read = true; });
  saveState();
  renderTopbarDropdowns();
  renderIcons();
  showToast('All notifications marked as read.', 'info');
}

function toggleTopDropdown(dropdownId) {
  const target = document.getElementById(dropdownId);
  if (!target) return;
  const wasHidden = target.classList.contains('hidden');
  closeAllDropdowns();
  if (wasHidden) {
    target.classList.remove('hidden');
    renderIcons(target);
  }
}

function closeAllDropdowns() {
  document.querySelectorAll('.top-dropdown').forEach((el) => el.classList.add('hidden'));
  const sr = document.getElementById('global-search-results');
  if (sr) sr.classList.add('hidden');
}

function toggleMobileSidebar(open) {
  const sb = document.getElementById('sidebar');
  const bd = document.getElementById('mobile-sidebar-backdrop');
  if (!sb || !bd) return;
  if (open) {
    sb.classList.remove('-translate-x-full');
    bd.classList.remove('hidden');
  } else {
    sb.classList.add('-translate-x-full');
    bd.classList.add('hidden');
  }
}

function handleGlobalSearch(query) {
  const q = (query || '').trim().toLowerCase();
  const box = document.getElementById('global-search-results');
  const clearBtn = document.getElementById('global-search-clear');
  if (clearBtn) clearBtn.classList.toggle('hidden', q.length === 0);
  if (!box) return;

  if (!q) {
    box.classList.add('hidden');
    return;
  }

  const matches = [];
  appState.projects.forEach((p) => {
    if (p.name.toLowerCase().includes(q) || p.client.toLowerCase().includes(q) || p.status.toLowerCase().includes(q)) {
      matches.push({ type: 'Project', title: p.name, sub: `${p.client} • ${p.status}`, entity: 'projects', id: p.id, icon: 'folder' });
    }
  });
  appState.clients.forEach((c) => {
    if (c.name.toLowerCase().includes(q) || c.company.toLowerCase().includes(q)) {
      matches.push({ type: 'Client', title: c.name, sub: `${c.company} • ${formatCurrency(c.totalSpent, true)}`, entity: 'clients', id: c.id, icon: 'user-check' });
    }
  });
  appState.invoices.forEach((inv) => {
    if (inv.id.toLowerCase().includes(q) || inv.client.toLowerCase().includes(q) || inv.project.toLowerCase().includes(q)) {
      matches.push({ type: 'Invoice', title: `${inv.id} — ${inv.client}`, sub: `${formatCurrency(inv.amount)} • ${inv.status}`, entity: 'invoices', id: inv.id, icon: 'receipt' });
    }
  });
  appState.team.forEach((t) => {
    if (t.name.toLowerCase().includes(q) || t.fullName.toLowerCase().includes(q) || t.role.toLowerCase().includes(q)) {
      matches.push({ type: 'Team', title: t.fullName, sub: `${t.role} • ${t.score}%`, entity: 'team', id: t.id, icon: 'users' });
    }
  });

  if (matches.length === 0) {
    box.innerHTML = `
      <div class="p-6 text-center">
        <p class="text-sm font-semibold text-slate-700">No results for "${escapeHtml(query)}"</p>
        <p class="text-xs text-slate-400 mt-1">Try searching a project name, client, invoice ID, or team member.</p>
      </div>
    `;
  } else {
    box.innerHTML = `
      <div class="px-3.5 py-2 bg-slate-50 border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
        Found ${matches.length} matching records
      </div>
      <div class="divide-y divide-slate-100">
        ${matches.slice(0, 8).map((m) => `
          <button data-click="openSearchResult" data-entity="${m.entity}" data-id="${escapeHtml(m.id)}" class="w-full px-4 py-2.5 flex items-center gap-3 hover:bg-brand-50/50 text-left transition-colors">
            <div class="w-8 h-8 rounded-lg bg-slate-100 text-brand-600 flex items-center justify-center shrink-0">
              <i data-lucide="${m.icon}" class="w-4 h-4"></i>
            </div>
            <div class="flex-1 min-w-0">
              <p class="text-sm font-semibold text-slate-900 truncate">${escapeHtml(m.title)}</p>
              <p class="text-xs text-slate-500 truncate">${escapeHtml(m.sub)}</p>
            </div>
            <span class="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">${m.type}</span>
          </button>
        `).join('')}
      </div>
    `;
  }

  box.classList.remove('hidden');
  renderIcons(box);
}

function clearGlobalSearch() {
  const inp = document.getElementById('global-search-input');
  if (inp) inp.value = '';
  const box = document.getElementById('global-search-results');
  if (box) box.classList.add('hidden');
  const clearBtn = document.getElementById('global-search-clear');
  if (clearBtn) clearBtn.classList.add('hidden');
}

function navigateTo(route) {
  currentRoute = route;
  toggleMobileSidebar(false);
  closeAllDropdowns();
  renderAll();
  const scroller = document.getElementById('main-scroll-area');
  if (scroller) scroller.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderAll() {
  destroyAllCharts();
  renderSidebar();
  renderTopbarDropdowns();

  const root = document.getElementById('view-root');
  if (!root) return;

  switch (currentRoute) {
    case 'dashboard': renderDashboardView(root); break;
    case 'analytics': renderAnalyticsView(root); break;
    case 'projects':  renderProjectsView(root); break;
    case 'team':      renderTeamView(root); break;
    case 'invoices':  renderInvoicesView(root); break;
    case 'clients':   renderClientsView(root); break;
    case 'meetings':  renderMeetingsView(root); break;
    case 'settings':  renderSettingsView(root); break;
    default:          renderDashboardView(root);
  }

  renderIcons();
}

function renderDashboardView(root) {
  const rev = getRevenueSummary();
  const pCounts = getProjectStatusCounts();
  const isRevMode = appState.ui.revenueMode !== 'expense';
  const projectsTable = buildInteractiveTableHTML('projects', 'Active Projects Directory',
    'Click any status badge to cycle status or click chart segments above to cross-filter.');
  root.innerHTML = renderDashboard(appState, rev, pCounts, projectsTable);

  // Animate KPIs & Mount Charts
  animateCountUp(
    document.getElementById('kpi-revenue-val'),
    isRevMode ? rev.thisMonthEarning : rev.thisMonthExpense,
    (v) => formatCurrency(v, true)
  );
  animateCountUp(document.getElementById('kpi-projects-total'), pCounts.total, (v) => Math.round(v));

  mountDashboardRevenueChart(rev);
  mountDashboardStatusGauge(pCounts);
  startMeetingCountdown();
}

function mountDashboardRevenueChart(rev) {
  const isRev = appState.ui.revenueMode !== 'expense';
  const dataPoints = isRev ? rev.revSeries : rev.expSeries;
  const strokeColor = isRev ? '#4F46E5' : '#F59E0B';
  const pointFill = isRev ? '#1E1B4B' : '#D97706';

  // Custom crosshair plugin
  const crosshairPlugin = {
    id: 'heroesCrosshair',
    afterDatasetsDraw(chart) {
      const { ctx, tooltip, chartArea } = chart;
      if (!tooltip || !tooltip.getActiveElements || tooltip.getActiveElements().length === 0) return;
      const active = tooltip.getActiveElements()[0];
      const x = active.element.x;
      ctx.save();
      ctx.beginPath();
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.25;
      ctx.strokeStyle = 'rgba(79, 70, 229, 0.35)';
      ctx.moveTo(x, chartArea.top);
      ctx.lineTo(x, chartArea.bottom);
      ctx.stroke();
      ctx.restore();
    },
  };

  mountChart('dashboard-revenue-chart', {
    type: 'line',
    data: {
      labels: rev.labels,
      datasets: [{
        label: isRev ? 'Revenue' : 'Expense',
        data: dataPoints,
        borderColor: strokeColor,
        borderWidth: 2,
        tension: 0.42,
        fill: true,
        backgroundColor: (context) => {
          const { ctx, chartArea } = context.chart;
          if (!chartArea) return 'rgba(79, 70, 229, 0.08)';
          const grad = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
          if (isRev) {
            grad.addColorStop(0, 'rgba(79, 70, 229, 0.18)');
            grad.addColorStop(1, 'rgba(79, 70, 229, 0.01)');
          } else {
            grad.addColorStop(0, 'rgba(245, 158, 11, 0.22)');
            grad.addColorStop(1, 'rgba(245, 158, 11, 0.01)');
          }
          return grad;
        },
        pointBackgroundColor: pointFill,
        pointBorderColor: '#FFFFFF',
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6.5,
        pointHoverBackgroundColor: '#F59E0B',
        pointHoverBorderColor: '#FFFFFF',
        pointHoverBorderWidth: 2.5,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      onClick: (_evt, elements) => {
        if (elements && elements.length > 0) {
          const idx = elements[0].index;
          const month = rev.labels[idx];
          const val = dataPoints[idx];
          showToast(`${month} ${isRev ? 'Revenue' : 'Expense'}: ${formatCurrency(val)} — Opening Invoices for ${month}.`, 'info');
          tableStates.invoices.search = month;
          navigateTo('invoices');
        }
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#FBBF24',
          titleColor: '#1E1B4B',
          bodyColor: '#1E1B4B',
          titleFont: { family: 'Plus Jakarta Sans Variable', size: 11, weight: '600' },
          bodyFont: { family: 'Plus Jakarta Sans Variable', size: 13, weight: '800' },
          padding: { x: 12, y: 8 },
          cornerRadius: 12,
          displayColors: false,
          callbacks: {
            title: (items) => `${items[0].label} 2026`,
            label: (ctx) => formatCurrency(ctx.parsed.y, true) + ' (' + formatCurrency(ctx.parsed.y) + ')',
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          border: { display: false },
          ticks: { color: '#64748B', font: { family: 'Plus Jakarta Sans Variable', size: 11, weight: '500' } },
        },
        y: {
          display: false,
          beginAtZero: false,
        },
      },
    },
    plugins: [crosshairPlugin],
  });
}

function mountDashboardStatusGauge(pCounts) {
  const labels = ['In Progress', 'Completed', 'In Review', 'On Hold'];
  const data = [pCounts['In Progress'], pCounts['Completed'], pCounts['In Review'], pCounts['On Hold']];
  const total = data.reduce((a, b) => a + b, 0) || 1;

  mountChart('dashboard-status-gauge', {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: ['#4F46E5', '#F59E0B', '#FCD34D', '#E2E8F0'],
        hoverBackgroundColor: ['#4338CA', '#D97706', '#FBBF24', '#CBD5E1'],
        borderWidth: 0,
        borderRadius: 10,
        spacing: 2,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      rotation: -90,
      circumference: 180,
      cutout: '76%',
      onClick: (_evt, elements) => {
        if (elements && elements.length > 0) {
          const status = labels[elements[0].index];
          crossFilterDashboardProjects(status);
        }
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#1E1B4B',
          titleFont: { family: 'Plus Jakarta Sans Variable', size: 12, weight: '700' },
          bodyFont: { family: 'Plus Jakarta Sans Variable', size: 12 },
          padding: 10,
          cornerRadius: 10,
          callbacks: {
            label: (ctx) => ` ${ctx.label}: ${ctx.parsed} (${Math.round((ctx.parsed / total) * 100)}%)`,
          },
        },
      },
    },
  });
}

function setRevenueMode(mode) {
  appState.ui.revenueMode = mode;
  saveState();
  renderAll();
}

function setRevenueRange(range) {
  appState.ui.revenueRange = range;
  saveState();
  renderAll();
}

function highlightTeamMember(memberId) {
  appState.ui.highlightedMemberId = memberId;
  saveState();
  renderAll();
  const m = appState.team.find((x) => x.id === memberId);
  if (m) showToast(`Highlighted ${m.fullName} — ${m.score}% performance score.`, 'info');
}

function selectTopClient(clientId) {
  appState.ui.highlightedClientId = clientId;
  saveState();
  renderAll();
}

function dismissUpgradeCard() {
  appState.settings.showUpgradeCard = false;
  saveState();
  renderAll();
  showToast('Upgrade card minimized. You can restore it anytime below.', 'info');
}

function restoreUpgradeCard() {
  appState.settings.showUpgradeCard = true;
  saveState();
  renderAll();
}

function crossFilterDashboardProjects(status) {
  tableStates.projects.status = tableStates.projects.status === status ? 'All' : status;
  tableStates.projects.page = 1;
  const section = document.getElementById('dashboard-projects-section');
  if (section) {
    section.innerHTML = buildInteractiveTableHTML('projects', 'Active Projects Directory', 'Filtered by Project Status chart selection.');
    renderIcons(section);
    section.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  showToast(tableStates.projects.status === 'All' ? 'Cleared project status filter.' : `Filtered projects by "${status}".`, 'info');
}

function startMeetingCountdown() {
  if (meetingTimerInterval) clearInterval(meetingTimerInterval);
  meetingTimerInterval = setInterval(() => {
    if (appState.ui.countdownSeconds > 0) {
      appState.ui.countdownSeconds--;
    } else {
      appState.ui.countdownSeconds = 15 * 3600 + 25 * 60 + 34;
    }
    const el = document.getElementById('live-meeting-countdown');
    if (el) el.textContent = formatCountdown(appState.ui.countdownSeconds);
    const bannerEl = document.getElementById('meetings-banner-countdown');
    if (bannerEl) bannerEl.textContent = formatCountdown(appState.ui.countdownSeconds);
  }, 1000);
}

function renderAnalyticsView(root) {
  const rev = getRevenueSummary();
  const netProfit = rev.thisMonthEarning - rev.thisMonthExpense;
  const avgBudget = appState.projects.length
    ? appState.projects.reduce((s, p) => s + (Number(p.budget) || 0), 0) / appState.projects.length
    : 0;

  root.innerHTML = `
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 stagger-card delay-1">
      <div>
        <div class="flex items-center gap-2 text-xs font-semibold text-slate-400 mb-1">
          <button data-click="navigateTo" data-value="dashboard" class="hover:text-brand-600">Dashboard</button>
          <span>/</span>
          <span class="text-brand-600">Analytics & Reports</span>
        </div>
        <h1 class="text-2xl sm:text-3xl font-bold text-slate-900">Analytics & Reports</h1>
      </div>
      <div class="flex items-center gap-2.5">
        <div class="inline-flex bg-white border border-slate-200 p-1 rounded-full shadow-sm">
          <button data-click="setRevenueRange" data-value="6M" class="px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${appState.ui.revenueRange === '6M' ? 'bg-brand-950 text-white' : 'text-slate-500 hover:text-slate-800'}">6 Months</button>
          <button data-click="setRevenueRange" data-value="1Y" class="px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${appState.ui.revenueRange === '1Y' ? 'bg-brand-950 text-white' : 'text-slate-500 hover:text-slate-800'}">12 Months</button>
        </div>
        <button data-click="openEntityModal" data-entity="reports" class="h-10 px-5 rounded-full bg-brand-950 hover:bg-brand-600 text-white text-xs font-semibold inline-flex items-center gap-2 shadow-sm transition-all">
          <i data-lucide="plus" class="w-4 h-4"></i> New Report
        </button>
      </div>
    </div>

    <!-- KPI Row -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-6">
      ${[
        { label: 'Gross Revenue', value: formatCurrency(rev.thisMonthEarning), trend: '+12.5%', icon: 'trending-up', color: 'text-brand-600 bg-brand-50' },
        { label: 'Operating Expense', value: formatCurrency(rev.thisMonthExpense), trend: '-4.2%', icon: 'arrow-down-right', color: 'text-amber-600 bg-amber-50' },
        { label: 'Net Profit Margin', value: formatCurrency(netProfit), trend: '+18.4%', icon: 'pie-chart', color: 'text-emerald-600 bg-emerald-50' },
        { label: 'Avg. Project Value', value: formatCurrency(avgBudget), trend: `${appState.projects.length} projects`, icon: 'briefcase', color: 'text-violet-600 bg-violet-50' },
      ].map((k, idx) => `
        <div class="bento-card bg-white rounded-[24px] p-5 border border-slate-200/70 shadow-card stagger-card delay-${idx + 1}">
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold text-slate-500">${k.label}</span>
            <div class="w-9 h-9 rounded-xl ${k.color} flex items-center justify-center"><i data-lucide="${k.icon}" class="w-4 h-4"></i></div>
          </div>
          <p class="text-2xl font-extrabold text-slate-900 mt-3 tabular-nums">${k.value}</p>
          <span class="inline-block mt-1.5 text-xs font-bold text-emerald-600">${k.trend}</span>
        </div>
      `).join('')}
    </div>

    <!-- Dual Interactive Charts -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-7">
      <div class="lg:col-span-8 bento-card bg-white rounded-[26px] p-6 border border-slate-200/70 shadow-card stagger-card delay-3">
        <div class="flex items-center justify-between mb-4">
          <div>
            <h2 class="text-base font-bold text-slate-900">Revenue vs. Expense Comparison</h2>
            <p class="text-xs text-slate-400">Click legend items to toggle series visibility</p>
          </div>
        </div>
        <div class="h-[260px]"><canvas id="analytics-compare-chart"></canvas></div>
      </div>

      <div class="lg:col-span-4 bento-card bg-white rounded-[26px] p-6 border border-slate-200/70 shadow-card stagger-card delay-4">
        <div class="mb-4">
          <h2 class="text-base font-bold text-slate-900">Budget by Category</h2>
          <p class="text-xs text-slate-400">Synced live from Projects</p>
        </div>
        <div class="h-[260px]"><canvas id="analytics-category-chart"></canvas></div>
      </div>
    </div>

    <!-- Interactive Reports Table -->
    ${buildInteractiveTableHTML('reports', 'Generated Business Reports', 'Manage, inspect, edit, or publish executive reports.')}
  `;

  // Mount Multi-Series Chart
  mountChart('analytics-compare-chart', {
    type: 'bar',
    data: {
      labels: rev.labels,
      datasets: [
        { label: 'Revenue', data: rev.revSeries, backgroundColor: '#4F46E5', borderRadius: 8, barPercentage: 0.65 },
        { label: 'Expense', data: rev.expSeries, backgroundColor: '#FBBF24', borderRadius: 8, barPercentage: 0.65 },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'top', align: 'end', labels: { usePointStyle: true, boxWidth: 8, font: { family: 'Plus Jakarta Sans Variable', size: 12, weight: '600' } } },
        tooltip: {
          backgroundColor: '#1E1B4B',
          padding: 12,
          cornerRadius: 12,
          callbacks: { label: (ctx) => ` ${ctx.dataset.label}: ${formatCurrency(ctx.parsed.y)}` },
        },
      },
      scales: {
        x: { grid: { display: false }, border: { display: false } },
        y: { grid: { color: '#F1F5F9', borderDash: [4, 4] }, border: { display: false }, ticks: { callback: (v) => formatCurrency(v, true) } },
      },
    },
  });

  // Category Budget Chart
  const catMap = {};
  appState.projects.forEach((p) => {
    const c = p.category || 'General';
    catMap[c] = (catMap[c] || 0) + (Number(p.budget) || 0);
  });
  mountChart('analytics-category-chart', {
    type: 'doughnut',
    data: {
      labels: Object.keys(catMap),
      datasets: [{
        data: Object.values(catMap),
        backgroundColor: ['#4F46E5', '#F59E0B', '#10B981', '#8B5CF6', '#F43F5E'],
        borderWidth: 0,
        borderRadius: 6,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '66%',
      plugins: {
        legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8, padding: 14, font: { family: 'Plus Jakarta Sans Variable', size: 11, weight: '600' } } },
        tooltip: {
          backgroundColor: '#1E1B4B',
          padding: 10,
          cornerRadius: 10,
          callbacks: { label: (ctx) => ` ${ctx.label}: ${formatCurrency(ctx.parsed)}` },
        },
      },
    },
  });
}

function renderProjectsView(root) {
  const counts = getProjectStatusCounts();
  const totalBudget = appState.projects.reduce((s, p) => s + (Number(p.budget) || 0), 0);

  root.innerHTML = `
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 stagger-card delay-1">
      <div>
        <div class="flex items-center gap-2 text-xs font-semibold text-slate-400 mb-1">
          <button data-click="navigateTo" data-value="dashboard" class="hover:text-brand-600">Dashboard</button>
          <span>/</span>
          <span class="text-brand-600">Projects</span>
        </div>
        <h1 class="text-2xl sm:text-3xl font-bold text-slate-900">Projects Portfolio</h1>
      </div>
      <button data-click="openEntityModal" data-entity="projects" class="h-10 px-5 rounded-full bg-brand-950 hover:bg-brand-600 text-white text-xs font-semibold inline-flex items-center gap-2 shadow-sm transition-all w-fit">
        <i data-lucide="plus" class="w-4 h-4"></i> New Project
      </button>
    </div>

    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      ${[
        { label: 'Total Projects', val: counts.total, sub: formatCurrency(totalBudget) + ' total budget', dot: 'bg-brand-600' },
        { label: 'In Progress', val: counts['In Progress'], sub: 'Active sprint delivery', dot: 'bg-indigo-500' },
        { label: 'Completed', val: counts['Completed'], sub: 'Delivered to clients', dot: 'bg-emerald-500' },
        { label: 'In Review / Hold', val: counts['In Review'] + counts['On Hold'], sub: 'Needs attention', dot: 'bg-accent-500' },
      ].map((c, idx) => `
        <div class="bento-card bg-white rounded-[22px] p-5 border border-slate-200/70 shadow-card stagger-card delay-${idx + 1}">
          <div class="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <span class="w-2 h-2 rounded-full ${c.dot}"></span> ${c.label}
          </div>
          <p class="text-2xl font-extrabold text-slate-900 mt-2 tabular-nums">${c.val}</p>
          <p class="text-[11px] text-slate-400 mt-1">${c.sub}</p>
        </div>
      `).join('')}
    </div>

    ${buildInteractiveTableHTML('projects', 'All Projects', 'Full CRUD management with quick status toggle, sorting, pagination, and bulk actions.')}
  `;
}

function renderTeamView(root) {
  const avgScore = appState.team.length
    ? Math.round(appState.team.reduce((s, t) => s + (Number(t.score) || 0), 0) / appState.team.length)
    : 0;

  root.innerHTML = `
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 stagger-card delay-1">
      <div>
        <div class="flex items-center gap-2 text-xs font-semibold text-slate-400 mb-1">
          <button data-click="navigateTo" data-value="dashboard" class="hover:text-brand-600">Dashboard</button>
          <span>/</span>
          <span class="text-brand-600">Team</span>
        </div>
        <h1 class="text-2xl sm:text-3xl font-bold text-slate-900">Team & Performance</h1>
      </div>
      <button data-click="openEntityModal" data-entity="team" class="h-10 px-5 rounded-full bg-brand-950 hover:bg-brand-600 text-white text-xs font-semibold inline-flex items-center gap-2 shadow-sm transition-all w-fit">
        <i data-lucide="user-plus" class="w-4 h-4"></i> Add Member
      </button>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-7">
      <div class="lg:col-span-4 bento-card bg-white rounded-[26px] p-6 border border-slate-200/70 shadow-card flex flex-col justify-between stagger-card delay-2">
        <div>
          <span class="text-xs font-bold uppercase tracking-wider text-brand-600">Team Efficiency</span>
          <p class="text-4xl font-extrabold text-slate-900 mt-2 tabular-nums">${avgScore}%</p>
          <p class="text-xs text-slate-500 mt-1">Average score across ${appState.team.length} active Heroes specialists.</p>
        </div>
        <div class="mt-6 space-y-2.5">
          <div class="flex items-center justify-between text-xs">
            <span class="text-slate-500">Total Tasks Closed</span>
            <span class="font-bold text-slate-900">${appState.team.reduce((s, t) => s + (Number(t.tasksCompleted) || 0), 0)}</span>
          </div>
          <div class="flex items-center justify-between text-xs">
            <span class="text-slate-500">Currently Online</span>
            <span class="font-bold text-emerald-600">${appState.team.filter((t) => t.status === 'Online').length} members</span>
          </div>
        </div>
      </div>

      <div class="lg:col-span-8 bento-card bg-white rounded-[26px] p-6 border border-slate-200/70 shadow-card stagger-card delay-3">
        <h2 class="text-base font-bold text-slate-900 mb-3">Performance Score Breakdown</h2>
        <div class="h-[210px]"><canvas id="team-score-chart"></canvas></div>
      </div>
    </div>

    ${buildInteractiveTableHTML('team', 'Team Members Directory', 'Editing any member score instantly updates the Dashboard Team Performance card.')}
  `;

  mountChart('team-score-chart', {
    type: 'bar',
    data: {
      labels: appState.team.map((t) => t.name),
      datasets: [{
        label: 'Performance %',
        data: appState.team.map((t) => t.score),
        backgroundColor: appState.team.map((t) => t.id === appState.ui.highlightedMemberId ? '#F59E0B' : '#4F46E5'),
        borderRadius: 10,
        barThickness: 32,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { backgroundColor: '#1E1B4B', padding: 10, cornerRadius: 10, callbacks: { label: (ctx) => ` Score: ${ctx.parsed.y}%` } },
      },
      scales: {
        x: { grid: { display: false }, border: { display: false } },
        y: { max: 100, grid: { color: '#F1F5F9' }, border: { display: false }, ticks: { callback: (v) => v + '%' } },
      },
    },
  });
}

function renderInvoicesView(root) {
  const paid = appState.invoices.filter((i) => i.status === 'Paid').reduce((s, i) => s + (Number(i.amount) || 0), 0);
  const pending = appState.invoices.filter((i) => i.status === 'Pending').reduce((s, i) => s + (Number(i.amount) || 0), 0);
  const overdue = appState.invoices.filter((i) => i.status === 'Overdue').reduce((s, i) => s + (Number(i.amount) || 0), 0);

  root.innerHTML = `
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 stagger-card delay-1">
      <div>
        <div class="flex items-center gap-2 text-xs font-semibold text-slate-400 mb-1">
          <button data-click="navigateTo" data-value="dashboard" class="hover:text-brand-600">Dashboard</button>
          <span>/</span>
          <span class="text-brand-600">Invoices & Finance</span>
        </div>
        <h1 class="text-2xl sm:text-3xl font-bold text-slate-900">Invoices & Billing</h1>
      </div>
      <button data-click="openEntityModal" data-entity="invoices" class="h-10 px-5 rounded-full bg-brand-950 hover:bg-brand-600 text-white text-xs font-semibold inline-flex items-center gap-2 shadow-sm transition-all w-fit">
        <i data-lucide="plus" class="w-4 h-4"></i> Create Invoice
      </button>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-6">
      <div class="bento-card bg-white rounded-[24px] p-5 border border-slate-200/70 shadow-card stagger-card delay-1">
        <span class="text-xs font-semibold text-slate-500">Collected (Paid)</span>
        <p class="text-2xl font-extrabold text-emerald-600 mt-2 tabular-nums">${formatCurrency(paid)}</p>
      </div>
      <div class="bento-card bg-white rounded-[24px] p-5 border border-slate-200/70 shadow-card stagger-card delay-2">
        <span class="text-xs font-semibold text-slate-500">Pending Payment</span>
        <p class="text-2xl font-extrabold text-amber-500 mt-2 tabular-nums">${formatCurrency(pending)}</p>
      </div>
      <div class="bento-card bg-white rounded-[24px] p-5 border border-slate-200/70 shadow-card stagger-card delay-3">
        <span class="text-xs font-semibold text-slate-500">Overdue Balance</span>
        <p class="text-2xl font-extrabold text-rose-600 mt-2 tabular-nums">${formatCurrency(overdue)}</p>
      </div>
    </div>

    ${buildInteractiveTableHTML('invoices', 'Invoice Ledger', 'Adding or updating invoices dynamically recalculates Dashboard Revenue Overview.')}
  `;
}

function renderClientsView(root) {
  const totalLtv = appState.clients.reduce((s, c) => s + (Number(c.totalSpent) || 0), 0);

  root.innerHTML = `
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 stagger-card delay-1">
      <div>
        <div class="flex items-center gap-2 text-xs font-semibold text-slate-400 mb-1">
          <button data-click="navigateTo" data-value="dashboard" class="hover:text-brand-600">Dashboard</button>
          <span>/</span>
          <span class="text-brand-600">Clients</span>
        </div>
        <h1 class="text-2xl sm:text-3xl font-bold text-slate-900">Clients & Accounts</h1>
      </div>
      <button data-click="openEntityModal" data-entity="clients" class="h-10 px-5 rounded-full bg-brand-950 hover:bg-brand-600 text-white text-xs font-semibold inline-flex items-center gap-2 shadow-sm transition-all w-fit">
        <i data-lucide="user-plus" class="w-4 h-4"></i> Add Client
      </button>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-7">
      <div class="lg:col-span-5 bento-card bg-white rounded-[26px] p-6 border border-slate-200/70 shadow-card stagger-card delay-2">
        <h2 class="text-base font-bold text-slate-900 mb-1">Client Portfolio Value</h2>
        <p class="text-3xl font-extrabold text-brand-600 tabular-nums">${formatCurrency(totalLtv)}</p>
        <p class="text-xs text-slate-500 mt-1 mb-5">Lifetime revenue across ${appState.clients.length} partner organizations.</p>
        <div class="flex -space-x-2.5 overflow-hidden">
          ${appState.clients.slice(0, 6).map((c) => `
            <img src="${escapeHtml(c.avatar)}" alt="${escapeHtml(c.name)}" data-initials="${escapeHtml(c.name.slice(0,2))}" class="w-11 h-11 rounded-full object-cover ring-2 ring-white" title="${escapeHtml(c.name)}" />
          `).join('')}
        </div>
      </div>
      <div class="lg:col-span-7 bento-card bg-white rounded-[26px] p-6 border border-slate-200/70 shadow-card stagger-card delay-3">
        <h2 class="text-base font-bold text-slate-900 mb-3">Revenue by Client</h2>
        <div class="h-[170px]"><canvas id="clients-ltv-chart"></canvas></div>
      </div>
    </div>

    ${buildInteractiveTableHTML('clients', 'Client Directory', 'Update client spend or avatar to reflect immediately on the Dashboard Top Clients card.')}
  `;

  mountChart('clients-ltv-chart', {
    type: 'bar',
    data: {
      labels: appState.clients.map((c) => c.name.split(' ')[0]),
      datasets: [{
        label: 'Total Spent',
        data: appState.clients.map((c) => c.totalSpent),
        backgroundColor: '#4F46E5',
        hoverBackgroundColor: '#F59E0B',
        borderRadius: 8,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { backgroundColor: '#1E1B4B', padding: 10, cornerRadius: 10, callbacks: { label: (ctx) => ' ' + formatCurrency(ctx.parsed.y) } },
      },
      scales: {
        x: { grid: { display: false }, border: { display: false } },
        y: { grid: { color: '#F1F5F9' }, border: { display: false }, ticks: { callback: (v) => formatCurrency(v, true) } },
      },
    },
  });
}

function renderMeetingsView(root) {
  const nextMeeting = appState.meetings[0];
  root.innerHTML = `
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 stagger-card delay-1">
      <div>
        <div class="flex items-center gap-2 text-xs font-semibold text-slate-400 mb-1">
          <button data-click="navigateTo" data-value="dashboard" class="hover:text-brand-600">Dashboard</button>
          <span>/</span>
          <span class="text-brand-600">Meetings & Schedule</span>
        </div>
        <h1 class="text-2xl sm:text-3xl font-bold text-slate-900">Meetings & Calendar</h1>
      </div>
      <button data-click="openEntityModal" data-entity="meetings" class="h-10 px-5 rounded-full bg-brand-950 hover:bg-brand-600 text-white text-xs font-semibold inline-flex items-center gap-2 shadow-sm transition-all w-fit">
        <i data-lucide="calendar-plus" class="w-4 h-4"></i> Schedule Meeting
      </button>
    </div>

    <!-- Highlight Next Meeting Banner -->
    <div class="bento-card bg-gradient-to-r from-brand-950 via-brand-900 to-brand-700 text-white rounded-[26px] p-6 mb-7 flex flex-col md:flex-row md:items-center justify-between gap-5 shadow-float stagger-card delay-2">
      <div>
        <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-400 text-slate-950 text-[11px] font-bold mb-3">
          <i data-lucide="clock" class="w-3.5 h-3.5"></i> NEXT UPCOMING CALL
        </span>
        <h2 class="text-xl sm:text-2xl font-bold">${nextMeeting ? escapeHtml(nextMeeting.title) : 'No meetings scheduled'}</h2>
        <p class="text-sm text-brand-200 mt-1">${nextMeeting ? `With ${escapeHtml(nextMeeting.client)} • Hosted by ${escapeHtml(nextMeeting.host)} • ${formatDate(nextMeeting.date)} at ${escapeHtml(nextMeeting.time)}` : 'Schedule a new session to start the countdown.'}</p>
      </div>
      <div class="flex flex-col items-start md:items-end shrink-0">
        <span class="text-xs uppercase tracking-wider text-brand-200">Starts In</span>
        <p id="meetings-banner-countdown" class="text-3xl sm:text-4xl font-extrabold tabular-nums mt-0.5">${formatCountdown(appState.ui.countdownSeconds)}</p>
        ${nextMeeting ? `<button data-click="openDetailDrawer" data-entity="meetings" data-id="${escapeHtml(nextMeeting.id)}" class="mt-3 px-4 py-2 rounded-full bg-white text-brand-950 hover:bg-accent-400 text-xs font-bold transition-colors inline-flex items-center gap-1.5"><i data-lucide="video" class="w-3.5 h-3.5"></i> View Meeting</button>` : ''}
      </div>
    </div>

    ${buildInteractiveTableHTML('meetings', 'Scheduled Sessions', 'Manage client syncs, sprint demos, and executive reviews.')}
  `;
}

function renderSettingsView(root) {
  const s = appState.settings;
  root.innerHTML = `
    <div class="mb-6 stagger-card delay-1">
      <div class="flex items-center gap-2 text-xs font-semibold text-slate-400 mb-1">
        <button data-click="navigateTo" data-value="dashboard" class="hover:text-brand-600">Dashboard</button>
        <span>/</span>
        <span class="text-brand-600">Settings</span>
      </div>
      <h1 class="text-2xl sm:text-3xl font-bold text-slate-900">Workspace Settings</h1>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form data-submit="saveWorkspaceSettings" class="lg:col-span-8 bento-card bg-white rounded-[26px] p-6 border border-slate-200/70 shadow-card space-y-5 stagger-card delay-2">
        <h2 class="text-lg font-bold text-slate-900 border-b border-slate-100 pb-3">Brand & Profile Identity</h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1.5">Workspace Brand Name</label>
            <input name="brandName" type="text" required value="${escapeHtml(s.brandName)}" class="w-full h-11 px-4 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-brand-500 text-sm outline-none" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1.5">Account Owner</label>
            <input name="ownerName" type="text" required value="${escapeHtml(s.ownerName)}" class="w-full h-11 px-4 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-brand-500 text-sm outline-none" />
          </div>
          <div class="sm:col-span-2">
            <label class="block text-xs font-semibold text-slate-600 mb-1.5">Owner Email Address</label>
            <input name="ownerEmail" type="email" required value="${escapeHtml(s.ownerEmail)}" class="w-full h-11 px-4 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-brand-500 text-sm outline-none" />
          </div>
        </div>

        <div class="pt-2 space-y-3 border-t border-slate-100">
          <label class="flex items-center justify-between p-3 rounded-xl bg-slate-50 cursor-pointer">
            <div>
              <p class="text-sm font-semibold text-slate-900">Email Invoice Notifications</p>
              <p class="text-xs text-slate-500">Receive real-time alerts when clients settle invoices.</p>
            </div>
            <input name="emailAlerts" type="checkbox" ${s.emailAlerts ? 'checked' : ''} class="w-4 h-4 accent-brand-600" />
          </label>
          <label class="flex items-center justify-between p-3 rounded-xl bg-slate-50 cursor-pointer">
            <div>
              <p class="text-sm font-semibold text-slate-900">Show "Upgrade to Pro" Bento Card</p>
              <p class="text-xs text-slate-500">Toggle visibility of the promotional card on Dashboard Overview.</p>
            </div>
            <input name="showUpgradeCard" type="checkbox" ${s.showUpgradeCard !== false ? 'checked' : ''} class="w-4 h-4 accent-brand-600" />
          </label>
        </div>

        <div class="flex items-center justify-end gap-3 pt-2">
          <button type="submit" class="h-11 px-6 rounded-full bg-brand-950 hover:bg-brand-600 text-white text-sm font-semibold transition-all">Save Changes</button>
        </div>
      </form>

      <div class="lg:col-span-4 space-y-5 stagger-card delay-3">
        <div class="bento-card bg-white rounded-[26px] p-6 border border-slate-200/70 shadow-card">
          <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold"><i data-lucide="crown" class="w-3.5 h-3.5"></i> ${escapeHtml(s.plan)}</span>
          <h3 class="text-lg font-bold text-slate-900 mt-3">Heroes Pro Subscription</h3>
          <p class="text-xs text-slate-500 mt-1 leading-relaxed">Unlock unlimited team seats, automated PDF billing exports, and AI anomaly forecasting.</p>
          <button data-click="openUpgradeModal" class="mt-4 w-full h-10 rounded-full bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold transition-all">Manage Plan</button>
        </div>

        <div class="bento-card bg-white rounded-[26px] p-6 border border-rose-200/80 shadow-card">
          <h3 class="text-base font-bold text-rose-700">Reset Workspace Storage</h3>
          <p class="text-xs text-slate-500 mt-1">Clear all localStorage edits and restore the original Heroes dataset.</p>
          <button data-click="resetDemo" class="mt-4 w-full h-10 rounded-full bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white text-xs font-bold transition-all">Reset Default Data</button>
        </div>
      </div>
    </div>
  `;
}

function saveWorkspaceSettings(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  appState.settings.brandName = String(fd.get('brandName') || 'Heroes').trim() || 'Heroes';
  appState.settings.ownerName = String(fd.get('ownerName') || 'Daniel Carter').trim();
  appState.settings.ownerEmail = String(fd.get('ownerEmail') || 'daniel@heroes.example').trim();
  appState.settings.emailAlerts = fd.get('emailAlerts') === 'on';
  appState.settings.showUpgradeCard = fd.get('showUpgradeCard') === 'on';
  document.title = `${appState.settings.brandName} — Workspace Dashboard`;
  saveState();
  renderAll();
  showToast('Workspace settings saved successfully.', 'success');
}

function buildInteractiveTableHTML(entity, title, subtitle) {
  return renderDataTable(entity, title, subtitle, appState[entity], tableStates[entity]);
}

// Table Control Handlers
function updateTableSearch(entity, val) {
  tableStates[entity].search = val;
  tableStates[entity].page = 1;
  renderAll();
  // Preserve focus inside search input
  const inputs = document.querySelectorAll(`input[placeholder="Search ${entity}..."]`);
  if (inputs.length > 0) {
    const inp = inputs[0];
    inp.focus();
    inp.setSelectionRange(val.length, val.length);
  }
}

function updateTableStatusFilter(entity, val) {
  tableStates[entity].status = val;
  tableStates[entity].page = 1;
  renderAll();
}

function toggleTableSort(entity, key) {
  const st = tableStates[entity];
  if (st.sortBy === key) {
    st.sortDir = st.sortDir === 'asc' ? 'desc' : 'asc';
  } else {
    st.sortBy = key;
    st.sortDir = 'asc';
  }
  renderAll();
}

function changeTablePage(entity, page) {
  tableStates[entity].page = Math.max(1, page);
  renderAll();
}

function updateTablePageSize(entity, size) {
  tableStates[entity].pageSize = Number(size) || 5;
  tableStates[entity].page = 1;
  renderAll();
}

function resetTableFilters(entity) {
  tableStates[entity].search = '';
  tableStates[entity].status = 'All';
  tableStates[entity].page = 1;
  renderAll();
}

function toggleRowSelection(entity, id, checked) {
  const sel = tableStates[entity].selected;
  if (checked && !sel.includes(id)) sel.push(id);
  if (!checked) tableStates[entity].selected = sel.filter((x) => x !== id);
  renderAll();
}

function toggleSelectAllRows(entity, checked) {
  const st = tableStates[entity];
  const filtered = filterTableRows(appState[entity], tableStates[entity]);
  const startIdx = (st.page - 1) * st.pageSize;
  const pageIds = filtered.slice(startIdx, startIdx + st.pageSize).map((i) => i.id);
  if (checked) {
    pageIds.forEach((id) => { if (!st.selected.includes(id)) st.selected.push(id); });
  } else {
    st.selected = st.selected.filter((id) => !pageIds.includes(id));
  }
  renderAll();
}

function clearTableSelection(entity) {
  tableStates[entity].selected = [];
  renderAll();
}

function cycleEntityStatus(entity, id) {
  const cfg = ENTITY_CONFIG[entity];
  const list = appState[entity] || [];
  const item = list.find((x) => x.id === id);
  if (!item || !cfg) return;
  const idx = cfg.statuses.indexOf(item.status);
  const nextStatus = cfg.statuses[(idx + 1) % cfg.statuses.length];
  item.status = nextStatus;
  if (entity === 'projects' && nextStatus === 'Completed') item.progress = 100;
  saveState();
  renderAll();
  showToast(`Status updated to "${nextStatus}".`, 'success');
}

function bulkUpdateStatus(entity, newStatus) {
  const sel = tableStates[entity].selected;
  if (!sel.length) return;
  appState[entity].forEach((item) => {
    if (sel.includes(item.id)) {
      item.status = newStatus;
      if (entity === 'projects' && newStatus === 'Completed') item.progress = 100;
    }
  });
  tableStates[entity].selected = [];
  saveState();
  renderAll();
  showToast(`Updated ${sel.length} items to "${newStatus}".`, 'success');
}

function confirmBulkDelete(entity) {
  const count = tableStates[entity].selected.length;
  if (!count) return;
  openConfirmModal(
    `Delete ${count} selected ${entity}?`,
    'This action will permanently remove the selected records and recalculate all dashboard metrics.',
    () => {
      const sel = tableStates[entity].selected;
      appState[entity] = appState[entity].filter((i) => !sel.includes(i.id));
      tableStates[entity].selected = [];
      saveState();
      renderAll();
      showToast(`Deleted ${count} records.`, 'success');
    }
  );
}

function confirmDeleteEntity(entity, id) {
  const item = (appState[entity] || []).find((x) => x.id === id);
  const name = item ? (item.name || item.title || item.fullName || item.id) : id;
  openConfirmModal(
    `Delete ${ENTITY_CONFIG[entity].singular}?`,
    `Are you sure you want to delete "${name}"? Charts and KPIs will update immediately.`,
    () => {
      appState[entity] = appState[entity].filter((x) => x.id !== id);
      tableStates[entity].selected = tableStates[entity].selected.filter((x) => x !== id);
      saveState();
      renderAll();
      showToast(`Deleted "${name}".`, 'success');
    }
  );
}

function openEntityModal(entity, editId = null) {
  const cfg = ENTITY_CONFIG[entity];
  const existing = editId ? (appState[entity] || []).find((x) => x.id === editId) : null;
  const isEdit = Boolean(existing);

  let fieldsHtml = '';
  if (entity === 'projects') {
    const d = existing || { name: '', client: appState.clients[0]?.name || '', category: 'Design', status: 'In Progress', progress: 45, budget: 25000, deadline: '2027-01-30', description: '' };
    fieldsHtml = `
      <div>
        <label class="block text-xs font-semibold text-slate-600 mb-1">Project Name *</label>
        <input name="name" type="text" value="${escapeHtml(d.name)}" placeholder="e.g. Mobile Banking Redesign" class="form-input w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-brand-500 text-sm outline-none" />
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">Client Name *</label>
          <input name="client" type="text" value="${escapeHtml(d.client)}" placeholder="Client name" class="form-input w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-brand-500 text-sm outline-none" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">Category</label>
          <select name="category" class="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none">
            ${['Design', 'Mobile', 'Engineering', 'Marketing', 'AI & Data'].map((c) => `<option value="${c}" ${d.category === c ? 'selected' : ''}>${c}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">Budget (USD) *</label>
          <input name="budget" type="number" min="0" value="${d.budget}" class="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">Progress (%)</label>
          <input name="progress" type="number" min="0" max="100" value="${d.progress}" class="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">Status</label>
          <select name="status" class="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none">
            ${cfg.statuses.map((s) => `<option value="${s}" ${d.status === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-600 mb-1">Target Deadline</label>
        <input name="deadline" type="date" value="${escapeHtml(d.deadline)}" class="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none" />
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-600 mb-1">Scope Description</label>
        <textarea name="description" rows="2" class="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none">${escapeHtml(d.description || '')}</textarea>
      </div>
    `;
  } else if (entity === 'invoices') {
    const d = existing || { client: appState.clients[0]?.name || '', project: appState.projects[0]?.name || '', amount: 24500, expense: 8500, month: 'Jun', date: '2026-12-13', status: 'Paid' };
    fieldsHtml = `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">Client Name *</label>
          <input name="client" type="text" value="${escapeHtml(d.client)}" class="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">Project *</label>
          <input name="project" type="text" value="${escapeHtml(d.project)}" class="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none" />
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">Invoice Amount (USD) *</label>
          <input name="amount" type="number" min="1" value="${d.amount}" class="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">Associated Expense (USD)</label>
          <input name="expense" type="number" min="0" value="${d.expense || 0}" class="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none" />
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">Billing Month</label>
          <select name="month" class="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none">
            ${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'].map((m) => `<option value="${m}" ${d.month === m ? 'selected' : ''}>${m}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">Issue Date</label>
          <input name="date" type="date" value="${escapeHtml(d.date)}" class="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">Status</label>
          <select name="status" class="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none">
            ${cfg.statuses.map((s) => `<option value="${s}" ${d.status === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
      </div>
    `;
  } else if (entity === 'clients') {
    const d = existing || { name: '', company: '', email: '', totalSpent: 15000, projectsCount: 1, status: 'Active', avatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=160&h=160&q=80' };
    fieldsHtml = `
      <div class="flex items-center gap-4 p-3 rounded-2xl bg-slate-50 border border-slate-200/70">
        <img id="modal-avatar-preview" src="${escapeHtml(d.avatar)}" data-initials="CL" class="w-12 h-12 rounded-full object-cover shrink-0 bg-slate-200" />
        <div class="flex-1">
          <label class="block text-xs font-semibold text-slate-600 mb-1">Avatar Image URL</label>
          <input name="avatar" type="url" value="${escapeHtml(d.avatar)}" data-input="updateAvatarPreview" class="w-full h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs outline-none" />
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">Client Full Name *</label>
          <input name="name" type="text" value="${escapeHtml(d.name)}" class="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">Company *</label>
          <input name="company" type="text" value="${escapeHtml(d.company)}" class="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none" />
        </div>
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-600 mb-1">Email *</label>
        <input name="email" type="email" value="${escapeHtml(d.email)}" class="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none" />
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">Total Spent (USD)</label>
          <input name="totalSpent" type="number" min="0" value="${d.totalSpent}" class="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">Projects</label>
          <input name="projectsCount" type="number" min="0" value="${d.projectsCount}" class="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">Account Tier</label>
          <select name="status" class="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none">
            ${cfg.statuses.map((s) => `<option value="${s}" ${d.status === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
      </div>
    `;
  } else if (entity === 'team') {
    const d = existing || { fullName: '', role: '', department: 'Engineering', score: 85, tasksCompleted: 20, status: 'Online', email: '', avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=160&h=160&q=80' };
    fieldsHtml = `
      <div class="flex items-center gap-4 p-3 rounded-2xl bg-slate-50 border border-slate-200/70">
        <img id="modal-avatar-preview" src="${escapeHtml(d.avatar)}" data-initials="TM" class="w-12 h-12 rounded-full object-cover shrink-0 bg-slate-200" />
        <div class="flex-1">
          <label class="block text-xs font-semibold text-slate-600 mb-1">Photo URL</label>
          <input name="avatar" type="url" value="${escapeHtml(d.avatar)}" data-input="updateAvatarPreview" class="w-full h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs outline-none" />
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">Full Name *</label>
          <input name="fullName" type="text" value="${escapeHtml(d.fullName)}" class="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">Role Title *</label>
          <input name="role" type="text" value="${escapeHtml(d.role)}" class="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none" />
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">Email *</label>
          <input name="email" type="email" value="${escapeHtml(d.email)}" class="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">Department</label>
          <select name="department" class="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none">
            ${['Design', 'Engineering', 'Operations', 'Product'].map((dep) => `<option value="${dep}" ${d.department === dep ? 'selected' : ''}>${dep}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">Score (0–100)</label>
          <input name="score" type="number" min="0" max="100" value="${d.score}" class="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">Tasks Closed</label>
          <input name="tasksCompleted" type="number" min="0" value="${d.tasksCompleted}" class="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">Status</label>
          <select name="status" class="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none">
            ${cfg.statuses.map((s) => `<option value="${s}" ${d.status === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
      </div>
    `;
  } else if (entity === 'meetings') {
    const d = existing || { title: '', client: appState.clients[0]?.name || '', date: '2026-12-18', time: '10:00 AM', duration: '45 min', host: appState.team[0]?.name || 'Daniel C.', status: 'Scheduled' };
    fieldsHtml = `
      <div>
        <label class="block text-xs font-semibold text-slate-600 mb-1">Meeting Title *</label>
        <input name="title" type="text" value="${escapeHtml(d.title)}" class="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none" />
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">Client / Guest *</label>
          <input name="client" type="text" value="${escapeHtml(d.client)}" class="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">Host</label>
          <input name="host" type="text" value="${escapeHtml(d.host)}" class="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none" />
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">Date</label>
          <input name="date" type="date" value="${escapeHtml(d.date)}" class="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">Time</label>
          <input name="time" type="text" value="${escapeHtml(d.time)}" class="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">Status</label>
          <select name="status" class="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none">
            ${cfg.statuses.map((s) => `<option value="${s}" ${d.status === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
      </div>
    `;
  } else if (entity === 'reports') {
    const d = existing || { title: '', type: 'Financial', period: 'Dec 2026', author: appState.settings.ownerName, status: 'Published' };
    fieldsHtml = `
      <div>
        <label class="block text-xs font-semibold text-slate-600 mb-1">Report Title *</label>
        <input name="title" type="text" value="${escapeHtml(d.title)}" placeholder="e.g. Q4 Revenue Performance Summary" class="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none" />
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">Category</label>
          <select name="type" class="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none">
            ${['Financial', 'Performance', 'Clientele', 'Operations'].map((t) => `<option value="${t}" ${d.type === t ? 'selected' : ''}>${t}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">Reporting Period *</label>
          <input name="period" type="text" value="${escapeHtml(d.period)}" class="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none" />
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">Author</label>
          <input name="author" type="text" value="${escapeHtml(d.author)}" class="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">Status</label>
          <select name="status" class="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none">
            ${cfg.statuses.map((s) => `<option value="${s}" ${d.status === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
      </div>
    `;
  }

  const content = document.getElementById('modal-content');
  content.innerHTML = `
    <div class="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
      <div>
        <h3 class="text-lg font-bold text-slate-900">${isEdit ? 'Edit' : 'Create New'} ${cfg.singular}</h3>
        <p class="text-xs text-slate-400">Changes automatically persist and update charts.</p>
      </div>
      <button data-click="closeModal" class="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500">
        <i data-lucide="x" class="w-4 h-4"></i>
      </button>
    </div>
    <form data-submit="submitEntityForm" data-entity="${escapeHtml(entity)}" data-id="${escapeHtml(editId || '')}" class="p-6 space-y-4 overflow-y-auto">
      <div id="form-error-banner" class="hidden p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700"></div>
      ${fieldsHtml}
      <div class="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
        <button type="button" data-click="closeModal" class="h-10 px-4 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors">Cancel</button>
        <button type="submit" class="h-10 px-5 rounded-full bg-brand-950 hover:bg-brand-600 text-white text-xs font-bold transition-all">${isEdit ? 'Save Changes' : 'Create ' + cfg.singular}</button>
      </div>
    </form>
  `;

  document.getElementById('modal-overlay').classList.remove('hidden');
  renderIcons(content);
}

function updateAvatarPreview(url) {
  const img = document.getElementById('modal-avatar-preview');
  if (img && url) {
    img.dataset.fallbackApplied = '0';
    img.src = url;
  }
}

function submitEntityForm(e, entity, editId) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const errBox = document.getElementById('form-error-banner');
  const showError = (msg) => {
    if (errBox) {
      errBox.textContent = msg;
      errBox.classList.remove('hidden');
    }
  };

  const isEdit = Boolean(editId);
  const list = appState[entity];
  const existingIdx = isEdit ? list.findIndex((x) => x.id === editId) : -1;
  const prefixMap = { projects: 'PRJ-', invoices: 'INV-2026-', clients: 'CL-', team: 'TM-', meetings: 'MT-', reports: 'RPT-' };
  const newId = isEdit ? editId : prefixMap[entity] + String(Math.floor(100 + Math.random() * 899));

  let record = null;

  if (entity === 'projects') {
    const name = String(fd.get('name') || '').trim();
    const client = String(fd.get('client') || '').trim();
    if (!name || !client) return showError('Please enter both Project Name and Client Name.');
    const status = String(fd.get('status') || 'In Progress');
    const colorMap = { 'In Progress': '#4F46E5', 'Completed': '#10B981', 'In Review': '#F59E0B', 'On Hold': '#F43F5E' };
    record = {
      id: newId,
      name,
      client,
      category: String(fd.get('category') || 'Design'),
      status,
      progress: status === 'Completed' ? 100 : Math.min(100, Math.max(0, Number(fd.get('progress')) || 0)),
      budget: Math.max(0, Number(fd.get('budget')) || 0),
      deadline: String(fd.get('deadline') || '2027-01-30'),
      description: String(fd.get('description') || '').trim(),
      icon: existingIdx > -1 ? list[existingIdx].icon : 'layers',
      color: colorMap[status] || '#4F46E5',
    };
  } else if (entity === 'invoices') {
    const client = String(fd.get('client') || '').trim();
    const project = String(fd.get('project') || '').trim();
    const amount = Number(fd.get('amount')) || 0;
    if (!client || !project || amount <= 0) return showError('Client, Project, and a positive Invoice Amount are required.');
    record = {
      id: newId,
      client,
      project,
      amount,
      expense: Math.max(0, Number(fd.get('expense')) || 0),
      month: String(fd.get('month') || 'Jun'),
      date: String(fd.get('date') || '2026-12-13'),
      status: String(fd.get('status') || 'Paid'),
    };
  } else if (entity === 'clients') {
    const name = String(fd.get('name') || '').trim();
    const company = String(fd.get('company') || '').trim();
    const email = String(fd.get('email') || '').trim();
    if (!name || !company || !email.includes('@')) return showError('Valid Client Name, Company, and Email are required.');
    record = {
      id: newId,
      name,
      company,
      email,
      totalSpent: Math.max(0, Number(fd.get('totalSpent')) || 0),
      projectsCount: Math.max(0, Number(fd.get('projectsCount')) || 0),
      status: String(fd.get('status') || 'Active'),
      avatar: String(fd.get('avatar') || '').trim() || generateAvatarSvg(name.slice(0, 2), '#4F46E5'),
    };
  } else if (entity === 'team') {
    const fullName = String(fd.get('fullName') || '').trim();
    const role = String(fd.get('role') || '').trim();
    const email = String(fd.get('email') || '').trim();
    if (!fullName || !role || !email.includes('@')) return showError('Valid Full Name, Role, and Email are required.');
    const parts = fullName.split(' ');
    const shortName = parts.length > 1 ? `${parts[0]} ${parts[1][0]}.` : parts[0];
    record = {
      id: newId,
      name: shortName,
      fullName,
      role,
      department: String(fd.get('department') || 'Engineering'),
      score: Math.min(100, Math.max(0, Number(fd.get('score')) || 0)),
      tasksCompleted: Math.max(0, Number(fd.get('tasksCompleted')) || 0),
      status: String(fd.get('status') || 'Online'),
      email,
      avatar: String(fd.get('avatar') || '').trim() || generateAvatarSvg(fullName.slice(0, 2), '#4F46E5'),
    };
  } else if (entity === 'meetings') {
    const title = String(fd.get('title') || '').trim();
    const client = String(fd.get('client') || '').trim();
    if (!title || !client) return showError('Meeting Title and Client are required.');
    record = {
      id: newId,
      title,
      client,
      host: String(fd.get('host') || 'Daniel C.').trim(),
      date: String(fd.get('date') || '2026-12-18'),
      time: String(fd.get('time') || '10:00 AM').trim(),
      duration: '45 min',
      status: String(fd.get('status') || 'Scheduled'),
    };
  } else if (entity === 'reports') {
    const title = String(fd.get('title') || '').trim();
    const period = String(fd.get('period') || '').trim();
    if (!title || !period) return showError('Report Title and Period are required.');
    record = {
      id: newId,
      title,
      type: String(fd.get('type') || 'Financial'),
      period,
      author: String(fd.get('author') || appState.settings.ownerName).trim(),
      createdAt: new Date().toISOString().slice(0, 10),
      status: String(fd.get('status') || 'Published'),
    };
  }

  if (existingIdx > -1) {
    list[existingIdx] = record;
  } else {
    list.unshift(record);
  }

  saveState();
  closeModal();
  renderAll();
  showToast(`${ENTITY_CONFIG[entity].singular} ${isEdit ? 'updated' : 'created'} successfully!`, 'success');
}

function openDetailDrawer(entity, id) {
  const item = (appState[entity] || []).find((x) => x.id === id);
  if (!item) return;
  const cfg = ENTITY_CONFIG[entity];
  const title = item.name || item.fullName || item.title || item.id;

  const rows = Object.entries(item)
    .filter(([k]) => !['avatar', 'icon', 'color'].includes(k))
    .map(([k, v]) => {
      const label = k.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase());
      let val = escapeHtml(v);
      if (['budget', 'amount', 'expense', 'totalSpent'].includes(k)) val = formatCurrency(v);
      if (['progress', 'score'].includes(k)) val = v + '%';
      if (['deadline', 'date', 'createdAt'].includes(k)) val = formatDate(v);
      return `
        <div class="py-3 border-b border-slate-100 flex items-start justify-between gap-4">
          <span class="text-xs font-semibold text-slate-400 shrink-0">${escapeHtml(label)}</span>
          <span class="text-xs font-bold text-slate-800 text-right break-words">${val}</span>
        </div>
      `;
    }).join('');

  const drawer = document.getElementById('drawer-content');
  drawer.innerHTML = `
    <div class="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
      <div class="flex items-center gap-3 min-w-0">
        ${item.avatar ? `<img src="${escapeHtml(item.avatar)}" data-initials="${escapeHtml(String(title).slice(0,2))}" class="w-11 h-11 rounded-full object-cover shrink-0" />` : `
          <div class="w-11 h-11 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
            <i data-lucide="${escapeHtml(item.icon || 'file-text')}" class="w-5 h-5"></i>
          </div>
        `}
        <div class="min-w-0">
          <span class="text-[11px] font-bold uppercase tracking-wider text-brand-600">${cfg.singular} Details</span>
          <h3 class="text-base font-bold text-slate-900 truncate">${escapeHtml(title)}</h3>
        </div>
      </div>
      <button data-click="closeDrawer" class="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500">
        <i data-lucide="x" class="w-4 h-4"></i>
      </button>
    </div>

    <div class="p-6 flex-1 overflow-y-auto">
      <div class="mb-4">
        <span class="px-3 py-1 rounded-full border text-xs font-bold ${getStatusBadgeClass(item.status)}">${escapeHtml(item.status)}</span>
      </div>
      <div>${rows}</div>
    </div>

    <div class="px-6 py-4 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between gap-2">
      <button data-click="confirmDeleteEntity" data-entity="${escapeHtml(entity)}" data-id="${escapeHtml(item.id)}" class="h-10 px-4 rounded-full bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white text-xs font-bold transition-colors">Delete</button>
      <button data-click="openEntityModal" data-entity="${escapeHtml(entity)}" data-id="${escapeHtml(item.id)}" class="h-10 px-5 rounded-full bg-brand-950 hover:bg-brand-600 text-white text-xs font-bold transition-colors inline-flex items-center gap-1.5">
        <i data-lucide="pencil" class="w-3.5 h-3.5"></i> Edit ${cfg.singular}
      </button>
    </div>
  `;

  document.getElementById('drawer-overlay').classList.remove('hidden');
  renderIcons(drawer);
}

function openConfirmModal(title, message, onConfirm) {
  activeConfirmCallback = onConfirm;
  const content = document.getElementById('modal-content');
  content.innerHTML = `
    <div class="p-6">
      <div class="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mb-4">
        <i data-lucide="alert-triangle" class="w-6 h-6"></i>
      </div>
      <h3 class="text-lg font-bold text-slate-900">${escapeHtml(title)}</h3>
      <p class="text-sm text-slate-500 mt-1.5 leading-relaxed">${escapeHtml(message)}</p>
      <div class="mt-6 flex items-center justify-end gap-2.5">
        <button data-click="closeModal" class="h-10 px-4 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold">Cancel</button>
        <button data-click="executeConfirmModal" class="h-10 px-5 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold">Confirm Action</button>
      </div>
    </div>
  `;
  document.getElementById('modal-overlay').classList.remove('hidden');
  renderIcons(content);
}

function executeConfirmModal() {
  const fn = activeConfirmCallback;
  activeConfirmCallback = null;
  closeModal();
  if (typeof fn === 'function') fn();
}

function openUpgradeModal() {
  const content = document.getElementById('modal-content');
  content.innerHTML = `
    <div class="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
      <div class="flex items-center gap-2">
        <span class="w-8 h-8 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center"><i data-lucide="crown" class="w-4 h-4"></i></span>
        <h3 class="text-lg font-bold text-slate-900">Upgrade to Heroes Pro</h3>
      </div>
      <button data-click="closeModal" class="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500"><i data-lucide="x" class="w-4 h-4"></i></button>
    </div>
    <div class="p-6 space-y-4 overflow-y-auto">
      <p class="text-sm text-slate-600">Example plans only. No account or payment is required.</p>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div class="p-4 rounded-2xl border border-slate-200 bg-slate-50/60">
          <p class="text-xs font-bold uppercase text-slate-500">Starter</p>
          <p class="text-2xl font-extrabold text-slate-900 mt-1">$0 <span class="text-xs font-medium text-slate-400">/mo</span></p>
          <ul class="mt-3 space-y-2 text-xs text-slate-600">
            <li class="flex items-center gap-1.5"><i data-lucide="check" class="w-3.5 h-3.5 text-emerald-500"></i> Up to 10 Projects</li>
            <li class="flex items-center gap-1.5"><i data-lucide="check" class="w-3.5 h-3.5 text-emerald-500"></i> Core Revenue Charts</li>
            <li class="flex items-center gap-1.5"><i data-lucide="check" class="w-3.5 h-3.5 text-emerald-500"></i> 5 Team Specialists</li>
          </ul>
        </div>
        <div class="p-4 rounded-2xl border-2 border-brand-600 bg-brand-50/40 relative">
          <span class="absolute -top-2.5 right-3 px-2 py-0.5 rounded-full bg-accent-400 text-slate-950 text-[10px] font-extrabold">RECOMMENDED</span>
          <p class="text-xs font-bold uppercase text-brand-700">Heroes Pro</p>
          <p class="text-2xl font-extrabold text-slate-900 mt-1">$49 <span class="text-xs font-medium text-slate-400">/mo</span></p>
          <ul class="mt-3 space-y-2 text-xs text-slate-700 font-medium">
            <li class="flex items-center gap-1.5"><i data-lucide="check" class="w-3.5 h-3.5 text-brand-600"></i> Unlimited Projects & Clients</li>
            <li class="flex items-center gap-1.5"><i data-lucide="check" class="w-3.5 h-3.5 text-brand-600"></i> AI Cashflow Forecasting</li>
            <li class="flex items-center gap-1.5"><i data-lucide="check" class="w-3.5 h-3.5 text-brand-600"></i> Priority Dedicated Support</li>
          </ul>
        </div>
      </div>
      <div class="flex items-center justify-end gap-2.5 pt-2">
        <button data-click="closeModal" class="h-10 px-4 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold">Maybe Later</button>
        <button data-click="activateProPlan" class="h-10 px-6 rounded-full bg-brand-950 hover:bg-brand-600 text-white text-xs font-bold transition-all">Preview Pro Plan</button>
      </div>
    </div>
  `;
  document.getElementById('modal-overlay').classList.remove('hidden');
  renderIcons(content);
}

function activateProPlan() {
  appState.settings.plan = 'Heroes Pro (demo)';
  saveState();
  closeModal();
  renderAll();
  showToast('Pro plan preview is active in this browser.', 'success');
}

function closeModal() {
  const el = document.getElementById('modal-overlay');
  if (el) el.classList.add('hidden');
}

function closeDrawer() {
  const el = document.getElementById('drawer-overlay');
  if (el) el.classList.add('hidden');
}


const clickActions = {
  activateProPlan,
  bulkUpdateStatus: ({ entity, value }) => bulkUpdateStatus(entity, value),
  changeTablePage: ({ entity, value }) => changeTablePage(entity, Number(value)),
  clearGlobalSearch,
  clearTableSelection: ({ entity }) => clearTableSelection(entity),
  closeDrawer,
  closeModal,
  confirmBulkDelete: ({ entity }) => confirmBulkDelete(entity),
  confirmDeleteEntity: ({ entity, id }) => {
    closeDrawer();
    confirmDeleteEntity(entity, id);
  },
  crossFilterDashboardProjects: ({ value }) => crossFilterDashboardProjects(value),
  cycleEntityStatus: ({ entity, id }) => cycleEntityStatus(entity, id),
  dismissToast: (_, button) => button.parentElement.remove(),
  dismissUpgradeCard,
  executeConfirmModal,
  highlightTeamMember: ({ value }) => highlightTeamMember(value),
  markAllNotificationsRead,
  navigateTo: ({ value }) => navigateTo(value),
  openDetailDrawer: ({ entity, id }) => openDetailDrawer(entity, id),
  openEntityModal: ({ entity, id }) => {
    closeDrawer();
    openEntityModal(entity, id);
  },
  openSearchResult: ({ entity, id }) => {
    clearGlobalSearch();
    openDetailDrawer(entity, id);
  },
  openUpgradeModal: () => {
    closeAllDropdowns();
    openUpgradeModal();
  },
  resetDemo: () => {
    closeAllDropdowns();
    openConfirmModal('Reset Demo Data?', 'Restore the sample workspace and remove your local changes.', resetDefaultData);
  },
  resetTableFilters: ({ entity }) => resetTableFilters(entity),
  restoreUpgradeCard,
  selectTopClient: ({ value }) => selectTopClient(value),
  setRevenueMode: ({ value }) => setRevenueMode(value),
  setRevenueRange: ({ value }) => setRevenueRange(value),
  toggleMobileSidebar: ({ value }) => toggleMobileSidebar(value === 'true'),
  toggleNotificationRead: ({ value }) => toggleNotificationRead(value),
  toggleTableSort: ({ entity, value }) => toggleTableSort(entity, value),
  toggleTopDropdown: ({ value }) => toggleTopDropdown(value),
};

document.addEventListener('click', ({ target }) => {
  const button = target.closest('[data-click]');
  if (button) clickActions[button.dataset.click](button.dataset, button);
  if (target.hasAttribute('data-dialog-backdrop')) {
    if (target.id === 'modal-overlay') closeModal();
    else closeDrawer();
  }
  if (!target.closest('.top-dropdown, #btn-messages, #btn-notifications, #btn-profile, #global-search-input, #global-search-results')) {
    closeAllDropdowns();
  }
});

document.addEventListener('input', ({ target }) => {
  switch (target.dataset.input) {
    case 'handleGlobalSearch': handleGlobalSearch(target.value); break;
    case 'updateTableSearch': updateTableSearch(target.dataset.entity, target.value); break;
    case 'updateAvatarPreview': updateAvatarPreview(target.value); break;
  }
});
document.addEventListener('focusin', ({ target }) => {
  if (target.hasAttribute('data-focus-search')) handleGlobalSearch(target.value);
});
document.addEventListener('change', ({ target }) => {
  const { entity, id, change } = target.dataset;
  switch (change) {
    case 'updateTableStatusFilter': updateTableStatusFilter(entity, target.value); break;
    case 'updateTablePageSize': updateTablePageSize(entity, target.value); break;
    case 'toggleSelectAllRows': toggleSelectAllRows(entity, target.checked); break;
    case 'toggleRowSelection': toggleRowSelection(entity, id, target.checked); break;
  }
});
document.addEventListener('submit', (event) => {
  const { entity, id, submit } = event.target.dataset;
  if (submit === 'saveWorkspaceSettings') saveWorkspaceSettings(event);
  if (submit === 'submitEntityForm') submitEntityForm(event, entity, id);
});

document.addEventListener('error', ({ target }) => {
  if (target instanceof HTMLImageElement && target.hasAttribute('data-initials')) {
    handleImgError(target, target.dataset.initials);
  }
}, true);
for (const image of document.querySelectorAll('img[data-initials]')) {
  if (image.complete && !image.naturalWidth) handleImgError(image, image.dataset.initials);
}

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  closeModal();
  closeDrawer();
  closeAllDropdowns();
  toggleMobileSidebar(false);
});

document.title = appState.settings.brandName + ' — Workspace Dashboard';
renderAll();
