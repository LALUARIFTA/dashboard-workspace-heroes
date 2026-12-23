import {
  AlertCircle, AlertTriangle, AppWindow, ArrowDown, ArrowDownRight, ArrowRight, ArrowUp,
  BarChart2, BarChart3, Bell, Briefcase, Calendar, CalendarPlus, Check, CheckCircle,
  CheckCircle2, ChevronsUpDown, Clock, CreditCard, Crown, Database, Eye, FileBarChart,
  FileBarChart2, FileText, Folder, HelpCircle, Inbox, Info, Layers, LayoutGrid,
  LayoutTemplate, LogOut, Maximize2, Megaphone, Menu, MessageCircle, Pencil, PieChart,
  Plus, Receipt, RotateCcw, Search, Settings, ShieldCheck, Smartphone, Sparkles,
  Trash2, TrendingDown, TrendingUp, UserCheck, UserPlus, Users, Video, Wallet, X,
  createElement,
} from 'lucide';

const icons = {
  'alert-circle': AlertCircle,
  'alert-triangle': AlertTriangle,
  'app-window': AppWindow,
  'arrow-down': ArrowDown,
  'arrow-down-right': ArrowDownRight,
  'arrow-right': ArrowRight,
  'arrow-up': ArrowUp,
  'bar-chart-2': BarChart2,
  'bar-chart-3': BarChart3,
  bell: Bell,
  briefcase: Briefcase,
  calendar: Calendar,
  'calendar-plus': CalendarPlus,
  check: Check,
  'check-circle': CheckCircle,
  'check-circle-2': CheckCircle2,
  'chevrons-up-down': ChevronsUpDown,
  clock: Clock,
  'credit-card': CreditCard,
  crown: Crown,
  database: Database,
  eye: Eye,
  'file-bar-chart': FileBarChart,
  'file-bar-chart-2': FileBarChart2,
  'file-text': FileText,
  folder: Folder,
  'help-circle': HelpCircle,
  inbox: Inbox,
  info: Info,
  layers: Layers,
  'layout-grid': LayoutGrid,
  'layout-template': LayoutTemplate,
  'log-out': LogOut,
  'maximize-2': Maximize2,
  megaphone: Megaphone,
  menu: Menu,
  'message-circle': MessageCircle,
  pencil: Pencil,
  'pie-chart': PieChart,
  plus: Plus,
  receipt: Receipt,
  'rotate-ccw': RotateCcw,
  search: Search,
  settings: Settings,
  'shield-check': ShieldCheck,
  smartphone: Smartphone,
  sparkles: Sparkles,
  'trash-2': Trash2,
  'trending-down': TrendingDown,
  'trending-up': TrendingUp,
  'user-check': UserCheck,
  'user-plus': UserPlus,
  users: Users,
  video: Video,
  wallet: Wallet,
  x: X,
};

export function renderIcons(root = document) {
  for (const placeholder of root.querySelectorAll('i[data-lucide]')) {
    const name = placeholder.dataset.lucide;
    const icon = Object.hasOwn(icons, name) ? icons[name] : FileText;
    const svg = createElement(icon);
    svg.setAttribute('class', placeholder.className);
    svg.setAttribute('aria-hidden', 'true');
    placeholder.replaceWith(svg);
  }
}
