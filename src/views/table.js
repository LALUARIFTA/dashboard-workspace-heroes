import { ENTITY_CONFIG } from '../data/entities.js';
import { escapeHtml, formatCurrency, formatDate } from '../ui/format.js';

export function getStatusBadgeClass(status) {
  const map = {
    'Completed': 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
    'Paid': 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
    'Online': 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
    'Confirmed': 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
    'Published': 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
    'Active': 'bg-brand-50 text-brand-700 border-brand-200/70',
    'In Progress': 'bg-brand-50 text-brand-700 border-brand-200/70',
    'Scheduled': 'bg-brand-50 text-brand-700 border-brand-200/70',
    'VIP': 'bg-amber-50 text-amber-800 border-amber-300/70',
    'In Review': 'bg-amber-50 text-amber-800 border-amber-300/70',
    'Pending': 'bg-amber-50 text-amber-800 border-amber-300/70',
    'In Meeting': 'bg-amber-50 text-amber-800 border-amber-300/70',
    'Draft': 'bg-amber-50 text-amber-800 border-amber-300/70',
    'On Hold': 'bg-rose-50 text-rose-700 border-rose-200/70',
    'Overdue': 'bg-rose-50 text-rose-700 border-rose-200/70',
    'Away': 'bg-slate-100 text-slate-600 border-slate-200',
    'Inactive': 'bg-slate-100 text-slate-600 border-slate-200',
    'Archived': 'bg-slate-100 text-slate-600 border-slate-200',
  };
  return map[status] || 'bg-slate-100 text-slate-700 border-slate-200';
}

export function filterTableRows(raw, st) {
  const q = (st.search || '').trim().toLowerCase();

  let list = raw.filter((item) => {
    if (st.status !== 'All' && item.status !== st.status) return false;
    if (!q) return true;
    return Object.values(item).some((v) => String(v).toLowerCase().includes(q));
  });

  list.sort((a, b) => {
    let va = a[st.sortBy];
    let vb = b[st.sortBy];
    if (typeof va === 'number' && typeof vb === 'number') {
      return st.sortDir === 'asc' ? va - vb : vb - va;
    }
    va = String(va || '').toLowerCase();
    vb = String(vb || '').toLowerCase();
    if (va < vb) return st.sortDir === 'asc' ? -1 : 1;
    if (va > vb) return st.sortDir === 'asc' ? 1 : -1;
    return 0;
  });

  return list;
}

export function renderDataTable(entity, title, subtitle, records, st) {
  const cfg = ENTITY_CONFIG[entity];
  const filtered = filterTableRows(records, st);
  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / st.pageSize));
  if (st.page > totalPages) st.page = totalPages;

  const startIdx = (st.page - 1) * st.pageSize;
  const pageItems = filtered.slice(startIdx, startIdx + st.pageSize);
  const allPageSelected = pageItems.length > 0 && pageItems.every((i) => st.selected.includes(i.id));

  return `
    <div class="bg-white rounded-[26px] border border-slate-200/70 shadow-card overflow-hidden">
      <!-- Table Header & Controls -->
      <div class="p-5 sm:p-6 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 class="text-[18px] font-bold text-slate-900">${escapeHtml(title)}</h2>
          <p class="text-xs text-slate-400 mt-0.5">${escapeHtml(subtitle)}</p>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <!-- Instant Table Search -->
          <div class="relative flex-1 sm:flex-none sm:w-56">
            <i data-lucide="search" class="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"></i>
            <input
              type="text"
              value="${escapeHtml(st.search)}"
              placeholder="Search ${entity}..."
              data-input="updateTableSearch" data-entity="${escapeHtml(entity)}"
              class="w-full h-9 pl-9 pr-3 rounded-full bg-slate-100/90 focus:bg-white border border-transparent focus:border-brand-400 text-xs outline-none transition-all"
            />
          </div>

          <!-- Status Filter Dropdown -->
          <select data-change="updateTableStatusFilter" data-entity="${escapeHtml(entity)}" class="h-9 px-3.5 rounded-full bg-slate-100/90 hover:bg-slate-200/70 text-xs font-semibold text-slate-700 outline-none cursor-pointer">
            <option value="All" ${st.status === 'All' ? 'selected' : ''}>All Statuses</option>
            ${cfg.statuses.map((s) => `<option value="${s}" ${st.status === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>

          <!-- Create Button -->
          <button data-click="openEntityModal" data-entity="${escapeHtml(entity)}" class="h-9 px-4 rounded-full bg-brand-950 hover:bg-brand-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-all">
            <i data-lucide="plus" class="w-3.5 h-3.5"></i> Add ${cfg.singular}
          </button>
        </div>
      </div>

      <!-- Dynamic Bulk Actions Toolbar -->
      ${st.selected.length > 0 ? `
        <div class="px-6 py-2.5 bg-brand-50/80 border-b border-brand-100 flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-2 text-xs font-bold text-brand-900">
            <span class="w-5 h-5 rounded-full bg-brand-600 text-white flex items-center justify-center text-[11px]">${st.selected.length}</span>
            <span>item(s) selected</span>
          </div>
          <div class="flex items-center gap-2">
            <button data-click="bulkUpdateStatus" data-entity="${escapeHtml(entity)}" data-value="${escapeHtml(cfg.statuses[0])}" class="px-3 py-1.5 rounded-full bg-white border border-brand-200 text-brand-700 hover:bg-brand-600 hover:text-white text-xs font-semibold transition-colors">
              Set "${cfg.statuses[0]}"
            </button>
            <button data-click="confirmBulkDelete" data-entity="${escapeHtml(entity)}" class="px-3 py-1.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center gap-1 transition-colors">
              <i data-lucide="trash-2" class="w-3.5 h-3.5"></i> Delete Selected
            </button>
            <button data-click="clearTableSelection" data-entity="${escapeHtml(entity)}" class="px-2.5 py-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800">Cancel</button>
          </div>
        </div>
      ` : ''}

      <!-- Responsive Horizontally Scrollable Table -->
      <div class="overflow-x-auto">
        ${pageItems.length === 0 ? `
          <div class="py-14 px-6 text-center">
            <div class="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
              <i data-lucide="inbox" class="w-6 h-6"></i>
            </div>
            <p class="text-sm font-bold text-slate-800">No matching ${entity} found</p>
            <p class="text-xs text-slate-400 mt-1">Adjust your search keywords or status filter to see records.</p>
            <button data-click="resetTableFilters" data-entity="${escapeHtml(entity)}" class="mt-4 h-9 px-4 rounded-full bg-brand-50 hover:bg-brand-100 text-brand-700 text-xs font-bold transition-colors">
              Reset Filter
            </button>
          </div>
        ` : `
          <table class="w-full text-left border-collapse min-w-[740px]">
            <thead>
              <tr class="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <th class="py-3.5 pl-6 pr-3 w-10">
                  <input type="checkbox" ${allPageSelected ? 'checked' : ''} data-change="toggleSelectAllRows" data-entity="${escapeHtml(entity)}" class="w-4 h-4 rounded accent-brand-600 cursor-pointer" aria-label="Select All" />
                </th>
                ${cfg.columns.map((col) => {
                  const isSorted = st.sortBy === col.key;
                  const iconName = isSorted ? (st.sortDir === 'asc' ? 'arrow-up' : 'arrow-down') : 'chevrons-up-down';
                  return `
                    <th class="py-3.5 px-3">
                      <button data-click="toggleTableSort" data-entity="${escapeHtml(entity)}" data-value="${escapeHtml(col.key)}" class="inline-flex items-center gap-1 hover:text-brand-600 transition-colors ${isSorted ? 'text-brand-600' : ''}">
                        ${col.label}
                        <i data-lucide="${iconName}" class="w-3.5 h-3.5"></i>
                      </button>
                    </th>
                  `;
                }).join('')}
                <th class="py-3.5 pl-3 pr-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 text-sm">
              ${pageItems.map((item) => renderTableRow(entity, item, st.selected.includes(item.id))).join('')}
            </tbody>
          </table>
        `}
      </div>

      <!-- Pagination & Rows Per Page Footer -->
      <div class="px-5 sm:px-6 py-3.5 border-t border-slate-100 bg-slate-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500">
        <div class="flex items-center gap-3">
          <span>Showing <strong class="text-slate-800">${total === 0 ? 0 : startIdx + 1}–${Math.min(startIdx + st.pageSize, total)}</strong> of <strong class="text-slate-800">${total}</strong> records</span>
          <select data-change="updateTablePageSize" data-entity="${escapeHtml(entity)}" class="h-7 px-2 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 outline-none">
            ${[5, 8, 12].map((n) => `<option value="${n}" ${st.pageSize === n ? 'selected' : ''}>${n} / page</option>`).join('')}
          </select>
        </div>
        <div class="flex items-center gap-1.5">
          <button data-click="changeTablePage" data-entity="${escapeHtml(entity)}" data-value="${escapeHtml(st.page - 1)}" ${st.page <= 1 ? 'disabled' : ''} class="h-8 px-3 rounded-full border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 font-semibold transition-colors">Prev</button>
          ${Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => `
            <button data-click="changeTablePage" data-entity="${escapeHtml(entity)}" data-value="${escapeHtml(p)}" class="w-8 h-8 rounded-full font-bold transition-all ${p === st.page ? 'bg-brand-950 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}">${p}</button>
          `).join('')}
          <button data-click="changeTablePage" data-entity="${escapeHtml(entity)}" data-value="${escapeHtml(st.page + 1)}" ${st.page >= totalPages ? 'disabled' : ''} class="h-8 px-3 rounded-full border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 font-semibold transition-colors">Next</button>
        </div>
      </div>
    </div>
  `;
}

function renderTableRow(entity, item, isChecked) {
  let cells = '';
  if (entity === 'projects') {
    cells = `
      <td class="py-3.5 px-3">
        <button data-click="openDetailDrawer" data-entity="projects" data-id="${escapeHtml(item.id)}" class="flex items-center gap-3 text-left group">
          <div class="w-9 h-9 rounded-xl bg-slate-100 group-hover:bg-brand-50 text-slate-600 group-hover:text-brand-600 flex items-center justify-center shrink-0 transition-colors">
            <i data-lucide="${escapeHtml(item.icon || 'folder')}" class="w-4 h-4"></i>
          </div>
          <div>
            <p class="font-bold text-slate-900 group-hover:text-brand-600 transition-colors">${escapeHtml(item.name)}</p>
            <p class="text-[11px] text-slate-400">${escapeHtml(item.id)} &bull; Due ${formatDate(item.deadline)}</p>
          </div>
        </button>
      </td>
      <td class="py-3.5 px-3 font-medium text-slate-700">${escapeHtml(item.client)}</td>
      <td class="py-3.5 px-3"><span class="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 text-xs font-semibold">${escapeHtml(item.category)}</span></td>
      <td class="py-3.5 px-3">
        <div class="flex items-center gap-2.5 w-32">
          <div class="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
            <div class="h-full rounded-full" style="width:${item.progress}%; background:${escapeHtml(item.color || '#4F46E5')}"></div>
          </div>
          <span class="text-xs font-bold text-slate-700 tabular-nums w-8 text-right">${item.progress}%</span>
        </div>
      </td>
      <td class="py-3.5 px-3 font-bold text-slate-900 tabular-nums">${formatCurrency(item.budget)}</td>
    `;
  } else if (entity === 'invoices') {
    cells = `
      <td class="py-3.5 px-3 font-bold text-brand-700 cursor-pointer hover:underline" data-click="openDetailDrawer" data-entity="invoices" data-id="${escapeHtml(item.id)}">${escapeHtml(item.id)}</td>
      <td class="py-3.5 px-3 font-semibold text-slate-900">${escapeHtml(item.client)}</td>
      <td class="py-3.5 px-3 text-slate-600">${escapeHtml(item.project)}</td>
      <td class="py-3.5 px-3 text-slate-500 text-xs">${formatDate(item.date)} (${escapeHtml(item.month)})</td>
      <td class="py-3.5 px-3 font-bold text-slate-900 tabular-nums">${formatCurrency(item.amount)}</td>
    `;
  } else if (entity === 'clients') {
    cells = `
      <td class="py-3.5 px-3">
        <button data-click="openDetailDrawer" data-entity="clients" data-id="${escapeHtml(item.id)}" class="flex items-center gap-3 text-left group">
          <img src="${escapeHtml(item.avatar)}" alt="${escapeHtml(item.name)}" data-initials="${escapeHtml(item.name.slice(0,2))}" class="w-9 h-9 rounded-full object-cover shrink-0 bg-slate-100" />
          <div>
            <p class="font-bold text-slate-900 group-hover:text-brand-600">${escapeHtml(item.name)}</p>
            <p class="text-[11px] text-slate-400">${escapeHtml(item.email)}</p>
          </div>
        </button>
      </td>
      <td class="py-3.5 px-3 font-medium text-slate-700">${escapeHtml(item.company)}</td>
      <td class="py-3.5 px-3 font-semibold text-slate-700">${item.projectsCount} active</td>
      <td class="py-3.5 px-3 font-bold text-slate-900 tabular-nums">${formatCurrency(item.totalSpent)}</td>
    `;
  } else if (entity === 'team') {
    cells = `
      <td class="py-3.5 px-3">
        <button data-click="openDetailDrawer" data-entity="team" data-id="${escapeHtml(item.id)}" class="flex items-center gap-3 text-left group">
          <img src="${escapeHtml(item.avatar)}" alt="${escapeHtml(item.fullName)}" data-initials="${escapeHtml(item.fullName.slice(0,2))}" class="w-9 h-9 rounded-full object-cover shrink-0 bg-slate-100" />
          <div>
            <p class="font-bold text-slate-900 group-hover:text-brand-600">${escapeHtml(item.fullName)}</p>
            <p class="text-[11px] text-slate-400">${escapeHtml(item.email)}</p>
          </div>
        </button>
      </td>
      <td class="py-3.5 px-3 font-medium text-slate-700">${escapeHtml(item.role)}</td>
      <td class="py-3.5 px-3"><span class="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 text-xs font-semibold">${escapeHtml(item.department)}</span></td>
      <td class="py-3.5 px-3">
        <div class="flex items-center gap-2.5 w-32">
          <div class="flex-1 h-2.5 rounded-full bg-slate-100 overflow-hidden">
            <div class="h-full rounded-full ${item.score >= 80 ? 'striped-accent-bar' : 'bg-brand-500'}" style="width:${item.score}%"></div>
          </div>
          <span class="text-xs font-bold text-slate-900 tabular-nums">${item.score}%</span>
        </div>
      </td>
    `;
  } else if (entity === 'meetings') {
    cells = `
      <td class="py-3.5 px-3 font-bold text-slate-900 cursor-pointer hover:text-brand-600" data-click="openDetailDrawer" data-entity="meetings" data-id="${escapeHtml(item.id)}">${escapeHtml(item.title)}</td>
      <td class="py-3.5 px-3 font-medium text-slate-700">${escapeHtml(item.client)}</td>
      <td class="py-3.5 px-3 text-slate-600 text-xs">${formatDate(item.date)} &bull; <strong>${escapeHtml(item.time)}</strong> (${escapeHtml(item.duration)})</td>
      <td class="py-3.5 px-3 text-slate-700">${escapeHtml(item.host)}</td>
    `;
  } else if (entity === 'reports') {
    cells = `
      <td class="py-3.5 px-3 font-bold text-slate-900 cursor-pointer hover:text-brand-600" data-click="openDetailDrawer" data-entity="reports" data-id="${escapeHtml(item.id)}">${escapeHtml(item.title)}</td>
      <td class="py-3.5 px-3"><span class="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 text-xs font-semibold">${escapeHtml(item.type)}</span></td>
      <td class="py-3.5 px-3 text-slate-600">${escapeHtml(item.period)}</td>
      <td class="py-3.5 px-3 text-slate-700">${escapeHtml(item.author)}</td>
    `;
  }

  return `
    <tr class="hover:bg-brand-50/30 transition-colors ${isChecked ? 'bg-brand-50/50' : ''}">
      <td class="py-3.5 pl-6 pr-3">
        <input type="checkbox" ${isChecked ? 'checked' : ''} data-change="toggleRowSelection" data-entity="${escapeHtml(entity)}" data-id="${escapeHtml(item.id)}" class="w-4 h-4 rounded accent-brand-600 cursor-pointer" aria-label="Select Row" />
      </td>
      ${cells}
      <td class="py-3.5 px-3">
        <button data-click="cycleEntityStatus" data-entity="${escapeHtml(entity)}" data-id="${escapeHtml(item.id)}" title="Click to quick-cycle status" class="px-2.5 py-1 rounded-full border text-[11px] font-bold transition-transform hover:scale-105 ${getStatusBadgeClass(item.status)}">
          ${escapeHtml(item.status)}
        </button>
      </td>
      <td class="py-3.5 pl-3 pr-6 text-right">
        <div class="inline-flex items-center gap-1">
          <button data-click="openDetailDrawer" data-entity="${escapeHtml(entity)}" data-id="${escapeHtml(item.id)}" class="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-brand-600 inline-flex items-center justify-center transition-colors" title="View Details">
            <i data-lucide="eye" class="w-4 h-4"></i>
          </button>
          <button data-click="openEntityModal" data-entity="${escapeHtml(entity)}" data-id="${escapeHtml(item.id)}" class="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-amber-600 inline-flex items-center justify-center transition-colors" title="Edit">
            <i data-lucide="pencil" class="w-4 h-4"></i>
          </button>
          <button data-click="confirmDeleteEntity" data-entity="${escapeHtml(entity)}" data-id="${escapeHtml(item.id)}" class="w-8 h-8 rounded-lg hover:bg-rose-50 text-slate-500 hover:text-rose-600 inline-flex items-center justify-center transition-colors" title="Delete">
            <i data-lucide="trash-2" class="w-4 h-4"></i>
          </button>
        </div>
      </td>
    </tr>
  `;
}
