export const ENTITY_CONFIG = {
  projects: {
    singular: 'Project',
    statuses: ['In Progress', 'Completed', 'In Review', 'On Hold'],
    columns: [
      { key: 'name', label: 'Project' },
      { key: 'client', label: 'Client' },
      { key: 'category', label: 'Category' },
      { key: 'progress', label: 'Progress' },
      { key: 'budget', label: 'Budget' },
      { key: 'status', label: 'Status' },
    ],
  },
  invoices: {
    singular: 'Invoice',
    statuses: ['Paid', 'Pending', 'Overdue'],
    columns: [
      { key: 'id', label: 'Invoice ID' },
      { key: 'client', label: 'Client' },
      { key: 'project', label: 'Project' },
      { key: 'date', label: 'Issued Date' },
      { key: 'amount', label: 'Amount' },
      { key: 'status', label: 'Status' },
    ],
  },
  clients: {
    singular: 'Client',
    statuses: ['VIP', 'Active', 'Inactive'],
    columns: [
      { key: 'name', label: 'Client' },
      { key: 'company', label: 'Organization' },
      { key: 'projectsCount', label: 'Projects' },
      { key: 'totalSpent', label: 'Lifetime Value' },
      { key: 'status', label: 'Tier' },
    ],
  },
  team: {
    singular: 'Member',
    statuses: ['Online', 'In Meeting', 'Away'],
    columns: [
      { key: 'fullName', label: 'Specialist' },
      { key: 'role', label: 'Role' },
      { key: 'department', label: 'Department' },
      { key: 'score', label: 'Performance' },
      { key: 'status', label: 'Availability' },
    ],
  },
  meetings: {
    singular: 'Meeting',
    statuses: ['Scheduled', 'Confirmed', 'Completed'],
    columns: [
      { key: 'title', label: 'Session' },
      { key: 'client', label: 'Client' },
      { key: 'date', label: 'Date & Time' },
      { key: 'host', label: 'Host' },
      { key: 'status', label: 'Status' },
    ],
  },
  reports: {
    singular: 'Report',
    statuses: ['Published', 'Draft', 'Archived'],
    columns: [
      { key: 'title', label: 'Report Title' },
      { key: 'type', label: 'Category' },
      { key: 'period', label: 'Period' },
      { key: 'author', label: 'Author' },
      { key: 'status', label: 'Status' },
    ],
  },
};
