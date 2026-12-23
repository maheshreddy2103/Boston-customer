import { useEffect, useState, type ChangeEvent, type DragEvent, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  BriefcaseBusiness,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock3,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  MessageSquare,
  Moon,
  Printer,
  Receipt,
  Search,
  Send,
  ShieldCheck,
  Sun,
  Upload,
  UserCircle,
  X,
} from "lucide-react";

export type Customer = {
  id: number;
  name: string;
  organisation: string;
  email: string;
  phone?: string;
  address?: string;
  emailNotifications?: boolean;
};
export type Project = {
  id: number | string;
  name: string;
  description: string;
  status: string;
  progress: number;
  nextMilestone: string;
  updatedAt: string;
};
export type Milestone = {
  id: number | string;
  projectId: number | string;
  title: string;
  description: string;
  dueDate: string | null;
  status: string;
  approvalStatus?: string;
  approvalNote?: string;
  approvedAt?: string | null;
};
export type Update = {
  id: number | string;
  projectId: number | string;
  projectName: string;
  message: string;
  createdAt: string;
};
export type Ticket = {
  id: number | string;
  subject: string;
  message: string;
  status: string;
  createdAt: string;
};
export type TicketMessage = {
  id: number | string;
  ticketId: number | string;
  authorType: "customer" | "staff";
  authorName: string;
  message: string;
  createdAt: string;
};
export type CustomerDocument = {
  id: number | string;
  projectId: number | string | null;
  projectName: string | null;
  title: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  uploadedByType: "staff" | "customer";
  uploadedByName: string;
  createdAt: string;
};
export type CustomerInvoice = {
  id: number | string;
  invoiceNumber: string;
  projectId?: number | string | null;
  projectName: string | null;
  title: string;
  amountCents: number | string;
  currency: string;
  status: string;
  dueDate: string | null;
  notes: string;
  issuedAt: string | null;
};
export type CustomerPayment = {
  id: number | string;
  invoiceId: number | string;
  amountCents: number | string;
  paymentMethod: string;
  reference: string;
  paidAt: string;
};
export type CustomerNotification = {
  id: number | string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
};

type SessionInfo = { id: number; createdAt: string; expiresAt: string; isCurrent: boolean };
type TabId = "overview" | "projects" | "milestones" | "documents" | "invoices" | "messages" | "profile";

function formatDate(value: string | null) {
  if (!value) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString();
  }
  return new Date(value).toLocaleDateString();
}

function formatMoney(cents: number | string, currency = "USD") {
  const num = Number(cents || 0) / 100;
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(num);
  } catch {
    return `${currency} ${num.toFixed(2)}`;
  }
}

function FileIcon({ mimeType }: { mimeType: string }) {
  if (mimeType.startsWith("image/")) return <ImageIcon size={18} />;
  if (mimeType.includes("sheet") || mimeType.includes("csv")) return <FileSpreadsheet size={18} />;
  return <FileText size={18} />;
}

export function CustomerDashboard({
  apiBase,
  appBase,
  api,
  customer,
  projects,
  milestones,
  updates,
  tickets,
  ticketMessages,
  documents,
  invoices,
  payments,
  notifications,
  loading,
  onReload,
  onCustomerChange,
  onSignOut,
}: {
  apiBase: string;
  appBase: string;
  api: <T>(path: string, init?: RequestInit) => Promise<T>;
  customer: Customer;
  projects: Project[];
  milestones: Milestone[];
  updates: Update[];
  tickets: Ticket[];
  ticketMessages: TicketMessage[];
  documents: CustomerDocument[];
  invoices: CustomerInvoice[];
  payments: CustomerPayment[];
  notifications: CustomerNotification[];
  loading: boolean;
  onReload: () => Promise<void>;
  onCustomerChange: (c: Customer) => void;
  onSignOut: () => void;
}) {
  const [tab, setTab] = useState<TabId>("overview");
  const [darkTheme, setDarkTheme] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Filters & search
  const [projectFilter, setProjectFilter] = useState("all");
  const [projectQuery, setProjectQuery] = useState("");
  const [docProjectFilter, setDocProjectFilter] = useState("all");
  const [docQuery, setDocQuery] = useState("");
  const [invoiceFilter, setInvoiceFilter] = useState("all");
  const [ticketFilter, setTicketFilter] = useState("all");
  const [ticketQuery, setTicketQuery] = useState("");

  // Forms
  const [busy, setBusy] = useState(false);
  const [approvalNotes, setApprovalNotes] = useState<Record<string, string>>({});
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [replies, setReplies] = useState<Record<string, string>>({});
  const [dragActive, setDragActive] = useState(false);
  const [docForm, setDocForm] = useState({ projectId: "", title: "", fileName: "", mimeType: "", contentBase64: "" });

  // Profile & security
  const [profileName, setProfileName] = useState(customer.name);
  const [profileOrg, setProfileOrg] = useState(customer.organisation);
  const [profilePhone, setProfilePhone] = useState(customer.phone || "");
  const [profileAddress, setProfileAddress] = useState(customer.address || "");
  const [emailNotifs, setEmailNotifs] = useState(customer.emailNotifications !== false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [sessions, setSessions] = useState<SessionInfo[]>([]);

  // Modals
  const [previewDoc, setPreviewDoc] = useState<{ title: string; fileName: string; mimeType: string; url: string; text?: string } | null>(null);
  const [printInvoice, setPrintInvoice] = useState<CustomerInvoice | null>(null);

  useEffect(() => {
    setProfileName(customer.name);
    setProfileOrg(customer.organisation);
    setProfilePhone(customer.phone || "");
    setProfileAddress(customer.address || "");
    setEmailNotifs(customer.emailNotifications !== false);
  }, [customer]);

  useEffect(() => {
    if (tab === "profile") {
      api<{ sessions: SessionInfo[] }>("/api/client/sessions")
        .then((d) => setSessions(d.sessions))
        .catch(() => {});
    }
  }, [tab, api]);

  useEffect(() => {
    return () => {
      if (previewDoc?.url) URL.revokeObjectURL(previewDoc.url);
    };
  }, [previewDoc]);

  function notify(type: "success" | "error", text: string) {
    setToast({ type, text });
    window.setTimeout(() => setToast((cur) => (cur?.text === text ? null : cur)), 4200);
  }

  const activeProjects = projects.filter((p) => p.status !== "completed");
  const avgProgress = activeProjects.length
    ? Math.round(activeProjects.reduce((s, p) => s + Number(p.progress || 0), 0) / activeProjects.length)
    : 100;
  const upcomingMilestones = milestones
    .filter((m) => m.status !== "completed")
    .sort((a, b) => (a.dueDate || "9999-12-31").localeCompare(b.dueDate || "9999-12-31"));
  const nextDeadline = upcomingMilestones.find((m) => m.dueDate);
  const unreadNotifs = notifications.filter((n) => !n.isRead).length;
  const openTicketsCount = tickets.filter((t) => t.status !== "resolved").length;
  const unpaidInvoices = invoices.filter((i) => ["issued", "partial", "overdue"].includes(i.status));
  const outstandingCents = unpaidInvoices.reduce((s, i) => s + Number(i.amountCents || 0), 0);
  const projectNameById = new Map(projects.map((p) => [String(p.id), p.name]));

  const selectedProject = selectedProjectId ? projects.find((p) => String(p.id) === selectedProjectId) : null;

  function goTab(next: TabId) {
    setTab(next);
    if (next !== "projects") setSelectedProjectId(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function loadFile(file: File) {
    if (file.size > 2 * 1024 * 1024) {
      notify("error", "File must be 2 MB or smaller.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setDocForm((d) => ({
        ...d,
        title: d.title || file.name.replace(/\.[^.]+$/, ""),
        fileName: file.name,
        mimeType: file.type || "text/plain",
        contentBase64: String(reader.result || ""),
      }));
    };
    reader.readAsDataURL(file);
  }

  function onFileInput(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) loadFile(file);
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) loadFile(file);
  }

  async function uploadDoc(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await api<{ message: string }>("/api/client/documents", {
        method: "POST",
        body: JSON.stringify({
          projectId: docForm.projectId ? Number(docForm.projectId) : null,
          title: docForm.title,
          fileName: docForm.fileName,
          mimeType: docForm.mimeType,
          contentBase64: docForm.contentBase64,
        }),
      });
      notify("success", res.message);
      setDocForm({ projectId: "", title: "", fileName: "", mimeType: "", contentBase64: "" });
      await onReload();
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Upload failed.");
    } finally { setBusy(false); }
  }

  async function openPreview(doc: CustomerDocument) {
    try {
      const response = await fetch(`${apiBase}/api/client/documents/${doc.id}/download`, { credentials: "include" });
      if (!response.ok) throw new Error("Unable to preview document.");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const text = doc.mimeType.startsWith("text/") ? await blob.text() : undefined;
      setPreviewDoc({ title: doc.title, fileName: doc.fileName, mimeType: doc.mimeType, url, text });
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Preview unavailable.");
    }
  }

  async function submitApproval(milestone: Milestone, status: "approved" | "changes_requested") {
    setBusy(true);
    try {
      const res = await api<{ message: string }>(`/api/client/milestones/${milestone.id}/approval`, {
        method: "POST",
        body: JSON.stringify({ status, note: approvalNotes[String(milestone.id)] || "" }),
      });
      notify("success", res.message);
      setApprovalNotes((c) => ({ ...c, [String(milestone.id)]: "" }));
      await onReload();
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Could not save approval.");
    } finally { setBusy(false); }
  }

  async function sendNewTicket(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await api<{ message: string }>("/api/client/tickets", { method: "POST", body: JSON.stringify({ subject, message }) });
      notify("success", res.message);
      setSubject(""); setMessage("");
      await onReload();
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Could not submit ticket.");
    } finally { setBusy(false); }
  }

  async function sendReply(e: FormEvent, ticketId: string | number) {
    e.preventDefault();
    const text = (replies[String(ticketId)] || "").trim();
    if (text.length < 2) return;
    setBusy(true);
    try {
      const res = await api<{ message: string }>(`/api/client/tickets/${ticketId}/reply`, {
        method: "POST",
        body: JSON.stringify({ message: text }),
      });
      notify("success", res.message);
      setReplies((c) => ({ ...c, [String(ticketId)]: "" }));
      await onReload();
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Could not send reply.");
    } finally { setBusy(false); }
  }

  async function markRead(id: string | number) {
    try {
      await api(`/api/client/notifications/${id}/read`, { method: "PATCH" });
      await onReload();
    } catch { /* ignore */ }
  }

  async function saveProfile(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await api<{ customer: Customer; message: string }>("/api/client/profile", {
        method: "PATCH",
        body: JSON.stringify({ name: profileName, organisation: profileOrg, phone: profilePhone, address: profileAddress, emailNotifications: emailNotifs }),
      });
      onCustomerChange(res.customer);
      notify("success", res.message);
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Could not update profile.");
    } finally { setBusy(false); }
  }

  async function savePassword(e: FormEvent) {
    e.preventDefault();
    if (newPassword !== confirmNewPassword) { notify("error", "New passwords do not match."); return; }
    setBusy(true);
    try {
      const res = await api<{ message: string }>("/api/client/auth/password", {
        method: "POST",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      notify("success", res.message);
      setCurrentPassword(""); setNewPassword(""); setConfirmNewPassword("");
      const s = await api<{ sessions: SessionInfo[] }>("/api/client/sessions");
      setSessions(s.sessions);
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Could not update password.");
    } finally { setBusy(false); }
  }

  async function revokeOtherSessions() {
    setBusy(true);
    try {
      const res = await api<{ message: string }>("/api/client/sessions/revoke-others", { method: "POST" });
      notify("success", res.message);
      const s = await api<{ sessions: SessionInfo[] }>("/api/client/sessions");
      setSessions(s.sessions);
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Could not revoke sessions.");
    } finally { setBusy(false); }
  }

  const navItems: Array<{ id: TabId; label: string; icon: typeof LayoutDashboard; badge?: number }> = [
    { id: "overview", label: "Overview", icon: LayoutDashboard, badge: unreadNotifs || undefined },
    { id: "projects", label: "My projects", icon: BriefcaseBusiness, badge: activeProjects.length || undefined },
    { id: "milestones", label: "Milestones", icon: CalendarClock, badge: upcomingMilestones.length || undefined },
    { id: "documents", label: "Documents", icon: FolderOpen, badge: documents.length || undefined },
    { id: "invoices", label: "Invoices", icon: Receipt, badge: unpaidInvoices.length || undefined },
    { id: "messages", label: "Messages", icon: MessageSquare, badge: openTicketsCount || undefined },
    { id: "profile", label: "My profile", icon: UserCircle },
  ];

  const filteredProjects = projects.filter((p) => {
    const matchStatus = projectFilter === "all" || p.status === projectFilter;
    const matchQuery = !projectQuery.trim() || p.name.toLowerCase().includes(projectQuery.toLowerCase()) || p.description.toLowerCase().includes(projectQuery.toLowerCase());
    return matchStatus && matchQuery;
  });
  const filteredDocs = documents.filter((d) => {
    const matchProj = docProjectFilter === "all" || String(d.projectId || "") === docProjectFilter;
    const matchQuery = !docQuery.trim() || d.title.toLowerCase().includes(docQuery.toLowerCase()) || d.fileName.toLowerCase().includes(docQuery.toLowerCase());
    return matchProj && matchQuery;
  });
  const filteredInvoices = invoices.filter((i) => {
    if (invoiceFilter === "unpaid") return ["issued", "partial", "overdue"].includes(i.status);
    if (invoiceFilter === "paid") return i.status === "paid";
    return true;
  });
  const filteredTickets = tickets.filter((t) => {
    const matchStatus = ticketFilter === "all" || (ticketFilter === "open" ? t.status !== "resolved" : t.status === "resolved");
    const matchQuery = !ticketQuery.trim() || t.subject.toLowerCase().includes(ticketQuery.toLowerCase()) || t.message.toLowerCase().includes(ticketQuery.toLowerCase());
    return matchStatus && matchQuery;
  });

  function renderMilestoneRow(m: Milestone, showProject = false) {
    const appr = m.approvalStatus || "pending";
    return (
      <article className="upcoming-row milestone-approval-row" key={m.id}>
        <div>
          {showProject && <small className="upcoming-project">{projectNameById.get(String(m.projectId)) || "Project"}</small>}
          <strong>{m.title}</strong>
          {m.description && <p>{m.description}</p>}
          <div className="ms-meta-line">
            <span className={`ms-pill ms-${m.status}`}>{m.status.replaceAll("_", " ")}</span>
            {m.dueDate && <small>Due {formatDate(m.dueDate)}</small>}
            {appr !== "pending" && <span className={`ms-pill ms-${appr === "approved" ? "completed" : "blocked"}`}>Client: {appr.replaceAll("_", " ")}</span>}
          </div>
          {m.approvalNote && <small className="approval-note">Note: {m.approvalNote}</small>}
        </div>
        <div className="approval-controls">
          <input
            placeholder="Optional comment"
            value={approvalNotes[String(m.id)] || ""}
            onChange={(e) => setApprovalNotes((c) => ({ ...c, [String(m.id)]: e.target.value }))}
          />
          <div className="approval-btns">
            <button type="button" className="btn-xs btn-approve" disabled={busy} onClick={() => void submitApproval(m, "approved")}><Check size={13} /> Approve</button>
            <button type="button" className="btn-xs btn-changes" disabled={busy} onClick={() => void submitApproval(m, "changes_requested")}>Request changes</button>
          </div>
        </div>
      </article>
    );
  }

  return (
    <div className={`layout${darkTheme ? " portal-dark" : ""}`}>
      <aside className="sidebar">
        <a className="brand" href={appBase} aria-label="Boston Picks Customer Portal">
          <img className="brand-mark" src={`${appBase}boston-picks-mark-light.svg`} alt="" aria-hidden="true" />
          <span className="brand-word">Boston <b>Picks</b><small>CUSTOMER PORTAL</small></span>
        </a>
        <div className="profile">
          <div className="avatar">{customer.name.slice(0, 1).toUpperCase()}</div>
          <b>{customer.name}</b>
          <small>{customer.organisation}</small>
          <small className="profile-email">{customer.email}</small>
        </div>
        <nav className="side-tabs" aria-label="Customer workspace navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={`side-tab${tab === item.id ? " active" : ""}`}
                onClick={() => goTab(item.id)}
              >
                <span className="side-tab-label"><Icon size={16} /> {item.label}</span>
                {item.badge ? <span className="side-badge">{item.badge}</span> : null}
              </button>
            );
          })}
        </nav>
        <div className="side-bottom">
          <button type="button" className="theme-toggle" onClick={() => setDarkTheme((d) => !d)}>
            {darkTheme ? <><Sun size={15} /> Light theme</> : <><Moon size={15} /> Dark theme</>}
          </button>
          <button type="button" className="signout" onClick={onSignOut}><LogOut size={16} /> Sign out</button>
        </div>
      </aside>

      <main className="main">
        <header className="top">
          <div>
            <span className="eyebrow">CUSTOMER WORKSPACE · {customer.organisation.toUpperCase()}</span>
            <h1>{tab === "overview" ? `Welcome, ${customer.name.split(" ")[0]}.` : navItems.find((n) => n.id === tab)?.label}</h1>
            <p>{tab === "overview" ? `Live summary of your projects, deliverables, invoices and conversations with Boston Picks.` : `Organisation: ${customer.organisation}`}</p>
          </div>
          <span className="secure"><ShieldCheck size={16} /> Secure session</span>
        </header>

        {loading ? (
          <div className="skeleton-grid">
            <div className="skeleton-card" /><div className="skeleton-card" /><div className="skeleton-card" /><div className="skeleton-card" />
            <div className="skeleton-wide" />
          </div>
        ) : (
          <>
            {/* OVERVIEW */}
            {tab === "overview" && (
              <>
                <div className="quick-actions">
                  <button type="button" className="qa-btn" onClick={() => goTab("documents")}><Upload size={15} /> Upload file</button>
                  <button type="button" className="qa-btn" onClick={() => goTab("messages")}><MessageSquare size={15} /> New message</button>
                  <button type="button" className="qa-btn" onClick={() => goTab("invoices")}><Receipt size={15} /> View invoices</button>
                  <button type="button" className="qa-btn" onClick={() => goTab("milestones")}><CheckCircle2 size={15} /> Review milestones</button>
                </div>

                <div className="stats">
                  <article><span>Active projects</span><b>{activeProjects.length}</b><small>Average progress: {avgProgress}%</small></article>
                  <article><span>Next deadline</span><b className="stat-sm">{nextDeadline?.dueDate ? formatDate(nextDeadline.dueDate) : "TBC"}</b><small>{nextDeadline?.title || "No pending deadlines"}</small></article>
                  <article><span>Outstanding balance</span><b className="stat-sm">{formatMoney(outstandingCents)}</b><small>{unpaidInvoices.length} unpaid invoice(s)</small></article>
                  <article><span>Unread notifications</span><b>{unreadNotifs}</b><small>{openTicketsCount} open message thread(s)</small></article>
                </div>

                <section className="panel">
                  <div className="panel-title"><h2><BriefcaseBusiness /> Active project progress</h2><button type="button" className="service-cta" onClick={() => goTab("projects")}>View all projects <ArrowRight size={14} /></button></div>
                  <div className="avg-bar-wrap">
                    <div className="avg-bar-head"><span>Overall completion (active)</span><strong>{avgProgress}%</strong></div>
                    <div className="progress"><i style={{ width: `${avgProgress}%` }} /></div>
                  </div>
                  {projects.slice(0, 4).map((p) => (
                    <article className="overview-proj-row" key={p.id} onClick={() => { setSelectedProjectId(String(p.id)); setTab("projects"); }}>
                      <div><small className="status">{p.status.replaceAll("_", " ")}</small><strong>{p.name}</strong><small className="muted">Next: {p.nextMilestone || "TBC"}</small></div>
                      <div className="overview-proj-meter"><b>{p.progress}%</b><div className="progress"><i style={{ width: `${p.progress}%` }} /></div></div>
                    </article>
                  ))}
                </section>

                <div className="columns">
                  <section className="panel">
                    <div className="panel-title"><h2><Bell /> Notifications</h2><span>{unreadNotifs} unread</span></div>
                    {notifications.length ? notifications.slice(0, 5).map((n) => (
                      <article className="upcoming-row" key={n.id}>
                        <div><strong>{n.title}</strong><p>{n.message}</p><small>{new Date(n.createdAt).toLocaleString()}</small></div>
                        {!n.isRead && <button type="button" className="btn-xs btn-changes" onClick={() => void markRead(n.id)}>Mark read</button>}
                      </article>
                    )) : <p className="muted">You're all caught up — no notifications right now.</p>}
                  </section>
                  <section className="panel">
                    <div className="panel-title"><h2><FileText /> Recent updates</h2></div>
                    {updates.slice(0, 5).map((u) => (
                      <article className="update" key={u.id}><b>{u.projectName}</b><p>{u.message}</p><small>{new Date(u.createdAt).toLocaleString()}</small></article>
                    ))}
                    {!updates.length && <p className="muted">No updates published yet.</p>}
                  </section>
                </div>
              </>
            )}

            {/* PROJECTS + PROJECT DETAIL VIEW */}
            {tab === "projects" && (
              selectedProject ? (
                <div className="detail-stack">
                  <button type="button" className="back-inline" onClick={() => setSelectedProjectId(null)}><ArrowLeft size={15} /> Back to all projects</button>
                  <section className="panel">
                    <div className="project-head">
                      <div><small className="status">{selectedProject.status.replaceAll("_", " ")}</small><h2 className="detail-title">{selectedProject.name}</h2><p>{selectedProject.description}</p></div>
                      <b className="detail-pct">{selectedProject.progress}%</b>
                    </div>
                    <div className="progress"><i style={{ width: `${selectedProject.progress}%` }} /></div>
                    <small className="muted"><Clock3 size={14} /> Next milestone: {selectedProject.nextMilestone || "TBC"} · Updated {formatDate(selectedProject.updatedAt)}</small>
                  </section>

                  <section className="panel">
                    <div className="panel-title"><h2><CalendarClock /> Project milestones &amp; approvals</h2></div>
                    {milestones.filter((m) => String(m.projectId) === String(selectedProject.id)).map((m) => renderMilestoneRow(m, false))}
                    {!milestones.some((m) => String(m.projectId) === String(selectedProject.id)) && <p className="muted">No milestones yet.</p>}
                  </section>

                  <div className="columns">
                    <section className="panel">
                      <div className="panel-title"><h2><FileText /> Updates</h2></div>
                      {updates.filter((u) => String(u.projectId) === String(selectedProject.id)).map((u) => (
                        <article className="update" key={u.id}><p>{u.message}</p><small>{new Date(u.createdAt).toLocaleString()}</small></article>
                      ))}
                      {!updates.some((u) => String(u.projectId) === String(selectedProject.id)) && <p className="muted">No updates for this project yet.</p>}
                    </section>
                    <section className="panel">
                      <div className="panel-title"><h2><FolderOpen /> Documents &amp; invoices</h2></div>
                      {documents.filter((d) => String(d.projectId || "") === String(selectedProject.id)).map((d) => (
                        <article className="upcoming-row" key={d.id}>
                          <div><strong>{d.title}</strong><small>{d.fileName}</small></div>
                          <div className="approval-btns">
                            <button type="button" className="btn-xs btn-changes" onClick={() => void openPreview(d)}><Eye size={13} /></button>
                            <a className="btn-xs btn-approve" href={`${apiBase}/api/client/documents/${d.id}/download`}><Download size={13} /></a>
                          </div>
                        </article>
                      ))}
                      {invoices.filter((i) => String(i.projectId || "") === String(selectedProject.id)).map((inv) => (
                        <article className="upcoming-row" key={inv.id}>
                          <div><strong>{inv.invoiceNumber} — {inv.title}</strong><small>{formatMoney(inv.amountCents, inv.currency)} · {inv.status}</small></div>
                          <button type="button" className="btn-xs btn-changes" onClick={() => setPrintInvoice(inv)}>View PDF</button>
                        </article>
                      ))}
                    </section>
                  </div>
                </div>
              ) : (
                <section className="panel">
                  <div className="toolbar">
                    <div className="search-box"><Search size={15} /><input placeholder="Search projects…" value={projectQuery} onChange={(e) => setProjectQuery(e.target.value)} /></div>
                    <div className="pill-tabs">
                      {["all", "in_progress", "planning", "completed", "on_hold"].map((st) => (
                        <button key={st} type="button" className={projectFilter === st ? "active" : ""} onClick={() => setProjectFilter(st)}>
                          {st === "all" ? "All" : st.replaceAll("_", " ")}
                        </button>
                      ))}
                    </div>
                  </div>
                  {filteredProjects.map((p) => (
                    <article className="project project-clickable" key={p.id} onClick={() => setSelectedProjectId(String(p.id))}>
                      <div className="project-head">
                        <div><small className="status">{p.status.replaceAll("_", " ")}</small><h3>{p.name}</h3><p>{p.description}</p></div>
                        <b>{p.progress}%</b>
                      </div>
                      <div className="progress"><i style={{ width: `${p.progress}%` }} /></div>
                      <div className="proj-card-foot">
                        <small className="muted"><Clock3 size={14} /> Next: {p.nextMilestone || "TBC"} · Updated {formatDate(p.updatedAt)}</small>
                        <span className="open-detail">Open details <ArrowRight size={14} /></span>
                      </div>
                    </article>
                  ))}
                  {!filteredProjects.length && <p className="muted">No matching projects found.</p>}
                </section>
              )
            )}

            {/* MILESTONES & APPROVALS */}
            {tab === "milestones" && (
              <section className="panel">
                <div className="panel-title"><h2><CalendarClock /> Milestones &amp; deliverable approvals</h2><span>{upcomingMilestones.length} open</span></div>
                {milestones.map((m) => renderMilestoneRow(m, true))}
                {!milestones.length && <p className="muted">No milestones recorded yet.</p>}
              </section>
            )}

            {/* DOCUMENTS */}
            {tab === "documents" && (
              <div className="columns">
                <section className="panel">
                  <div className="panel-title"><h2><Upload /> Upload requested file</h2></div>
                  <form onSubmit={uploadDoc}>
                    <div
                      className={`dropzone${dragActive ? " active" : ""}`}
                      onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
                      onDragLeave={() => setDragActive(false)}
                      onDrop={onDrop}
                    >
                      <Upload size={22} />
                      <strong>{docForm.fileName ? docForm.fileName : "Drag & drop a file here"}</strong>
                      <small>or choose below (max 2 MB · PDF, PNG, JPEG, WEBP, TXT, CSV, DOCX, XLSX)</small>
                      <input type="file" onChange={onFileInput} aria-label="Choose document file" />
                    </div>
                    <label>Document title<input required minLength={2} maxLength={160} value={docForm.title} onChange={(e) => setDocForm({ ...docForm, title: e.target.value })} /></label>
                    <label>Link to project (optional)
                      <select value={docForm.projectId} onChange={(e) => setDocForm({ ...docForm, projectId: e.target.value })}>
                        <option value="">General account document</option>
                        {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                      </select>
                    </label>
                    <button className="primary" disabled={busy || !docForm.contentBase64}><Upload size={15} /> Upload document</button>
                  </form>
                </section>
                <section className="panel">
                  <div className="panel-title"><h2><FolderOpen /> Shared library</h2><span>{filteredDocs.length} files</span></div>
                  <div className="toolbar">
                    <div className="search-box"><Search size={15} /><input placeholder="Search files…" value={docQuery} onChange={(e) => setDocQuery(e.target.value)} /></div>
                    <select className="filter-select" value={docProjectFilter} onChange={(e) => setDocProjectFilter(e.target.value)}>
                      <option value="all">All projects</option>
                      {projects.map((p) => <option key={p.id} value={String(p.id)}>{p.name}</option>)}
                    </select>
                  </div>
                  {filteredDocs.map((d) => (
                    <article className="upcoming-row" key={d.id}>
                      <div className="doc-row-info">
                        <span className="doc-icon"><FileIcon mimeType={d.mimeType} /></span>
                        <div><strong>{d.title}</strong><small>{d.fileName} · {Math.ceil(d.fileSize / 1024)} KB · {d.projectName || "General"}</small></div>
                      </div>
                      <div className="approval-btns">
                        {(d.mimeType.startsWith("image/") || d.mimeType === "application/pdf" || d.mimeType.startsWith("text/")) && (
                          <button type="button" className="btn-xs btn-changes" onClick={() => void openPreview(d)}><Eye size={13} /> Preview</button>
                        )}
                        <a className="btn-xs btn-approve" href={`${apiBase}/api/client/documents/${d.id}/download`}><Download size={13} /> Download</a>
                      </div>
                    </article>
                  ))}
                  {!filteredDocs.length && <p className="muted">No shared documents yet.</p>}
                </section>
              </div>
            )}

            {/* INVOICES */}
            {tab === "invoices" && (
              <section className="panel">
                <div className="panel-title"><h2><Receipt /> Invoices &amp; payment history</h2><span>Outstanding: {formatMoney(outstandingCents)}</span></div>
                <div className="pill-tabs" style={{ marginBottom: 16 }}>
                  {["all", "unpaid", "paid"].map((f) => (
                    <button key={f} type="button" className={invoiceFilter === f ? "active" : ""} onClick={() => setInvoiceFilter(f)}>{f}</button>
                  ))}
                </div>
                {filteredInvoices.map((inv) => {
                  const invPays = payments.filter((p) => String(p.invoiceId) === String(inv.id));
                  const paidSum = invPays.reduce((s, p) => s + Number(p.amountCents || 0), 0);
                  const balance = Math.max(0, Number(inv.amountCents || 0) - paidSum);
                  return (
                    <article className="upcoming-row" key={inv.id}>
                      <div>
                        <small className="upcoming-project">{inv.invoiceNumber}{inv.projectName ? ` · ${inv.projectName}` : ""}</small>
                        <strong>{inv.title}</strong>
                        <p>Total: {formatMoney(inv.amountCents, inv.currency)} · Paid: {formatMoney(paidSum, inv.currency)} · Balance: {formatMoney(balance, inv.currency)}{inv.dueDate ? ` · Due ${formatDate(inv.dueDate)}` : ""}</p>
                      </div>
                      <div className="upcoming-meta">
                        <span className={`ms-pill ms-${inv.status === "paid" ? "completed" : inv.status === "overdue" ? "blocked" : "in_progress"}`}>{inv.status}</span>
                        <button type="button" className="btn-xs btn-changes" onClick={() => setPrintInvoice(inv)}><Printer size={13} /> Print / PDF</button>
                      </div>
                    </article>
                  );
                })}
                {!filteredInvoices.length && <p className="muted">No invoices matching this filter.</p>}
              </section>
            )}

            {/* MESSAGES (TWO-WAY REPLIES!) */}
            {tab === "messages" && (
              <div className="columns">
                <section className="panel">
                  <div className="panel-title"><h2><LifeBuoy /> Start a new conversation</h2></div>
                  <form onSubmit={sendNewTicket}>
                    <label>Subject<input required minLength={3} maxLength={160} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Short summary of your request" /></label>
                    <label>Message<textarea required minLength={10} maxLength={4000} rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Share details so our team can assist quickly." /></label>
                    <button className="primary" disabled={busy}><Send size={15} /> Send message</button>
                  </form>
                </section>
                <section className="panel">
                  <div className="panel-title"><h2><MessageSquare /> Conversations</h2><span>{filteredTickets.length} threads</span></div>
                  <div className="toolbar">
                    <div className="search-box"><Search size={15} /><input placeholder="Search messages…" value={ticketQuery} onChange={(e) => setTicketQuery(e.target.value)} /></div>
                    <div className="pill-tabs">
                      {["all", "open", "resolved"].map((st) => (
                        <button key={st} type="button" className={ticketFilter === st ? "active" : ""} onClick={() => setTicketFilter(st)}>{st}</button>
                      ))}
                    </div>
                  </div>
                  {filteredTickets.map((t) => {
                    const thread = ticketMessages.filter((m) => String(m.ticketId) === String(t.id));
                    return (
                      <article className="ticket" key={t.id}>
                        <div className="ticket-head"><b>{t.subject}</b><span className={`ms-pill ms-${t.status}`}>{t.status.replaceAll("_", " ")}</span></div>
                        <small>Opened {formatDate(t.createdAt)}</small>
                        {(thread.length ? thread : [{ id: `init-${t.id}`, authorType: "customer" as const, authorName: customer.name, message: t.message, createdAt: t.createdAt }]).map((m) => (
                          <p className={`ticket-message${m.authorType === "staff" ? " from-staff" : ""}`} key={m.id}>
                            <strong>{m.authorType === "staff" ? "Boston Picks" : m.authorName}</strong>
                            {m.message}
                            <small>{new Date(m.createdAt).toLocaleString()}</small>
                          </p>
                        ))}
                        <form className="reply-form" onSubmit={(e) => void sendReply(e, t.id)}>
                          <input
                            placeholder="Write a reply…"
                            value={replies[String(t.id)] || ""}
                            onChange={(e) => setReplies((c) => ({ ...c, [String(t.id)]: e.target.value }))}
                          />
                          <button type="submit" className="btn-xs btn-approve" disabled={busy || !(replies[String(t.id)] || "").trim()}><Send size={13} /> Reply</button>
                        </form>
                      </article>
                    );
                  })}
                  {!filteredTickets.length && <p className="muted">No conversations match your filter.</p>}
                </section>
              </div>
            )}

            {/* PROFILE & SECURITY */}
            {tab === "profile" && (
              <div className="detail-stack">
                <section className="panel">
                  <div className="panel-title"><h2><UserCircle /> Profile &amp; preferences</h2></div>
                  <form className="profile-grid" onSubmit={saveProfile}>
                    <label>Full name<input required minLength={2} maxLength={120} value={profileName} onChange={(e) => setProfileName(e.target.value)} /></label>
                    <label>Organisation<input required minLength={2} maxLength={160} value={profileOrg} onChange={(e) => setProfileOrg(e.target.value)} /></label>
                    <label>Business email (read-only)<input disabled value={customer.email} /></label>
                    <label>Phone (optional)<input maxLength={30} value={profilePhone} onChange={(e) => setProfilePhone(e.target.value)} placeholder="+1 / +91 …" /></label>
                    <label className="span-2">Company address (optional)<input maxLength={300} value={profileAddress} onChange={(e) => setProfileAddress(e.target.value)} placeholder="Street, city, country" /></label>
                    <label className="checkbox-row span-2">
                      <input type="checkbox" checked={emailNotifs} onChange={(e) => setEmailNotifs(e.target.checked)} />
                      <span>Receive email notifications for project updates and invoice alerts</span>
                    </label>
                    <button className="primary" disabled={busy}>Save profile</button>
                  </form>
                </section>

                <div className="columns">
                  <section className="panel">
                    <div className="panel-title"><h2><ShieldCheck /> Change password</h2></div>
                    <form onSubmit={savePassword}>
                      <label>Current password<input required type="password" autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} /></label>
                      <label>New password<input required type="password" minLength={14} maxLength={200} autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} /></label>
                      <label>Confirm new password<input required type="password" minLength={14} maxLength={200} autoComplete="new-password" value={confirmNewPassword} onChange={(e) => setConfirmNewPassword(e.target.value)} /></label>
                      <button className="primary" disabled={busy}>Update password</button>
                    </form>
                  </section>

                  <section className="panel">
                    <div className="panel-title"><h2><Clock3 /> Active sessions</h2><span>{sessions.length}</span></div>
                    {sessions.map((s) => (
                      <article className="upcoming-row" key={s.id}>
                        <div><strong>{s.isCurrent ? "Current browser session" : `Other signed-in device #${s.id}`}</strong><small>Signed in {new Date(s.createdAt).toLocaleString()}</small></div>
                        <span className={`ms-pill ms-${s.isCurrent ? "completed" : "pending"}`}>{s.isCurrent ? "This device" : "Active"}</span>
                      </article>
                    ))}
                    <button type="button" className="btn-xs btn-changes" style={{ marginTop: 14 }} disabled={busy || sessions.length <= 1} onClick={() => void revokeOtherSessions()}>
                      Sign out of other devices
                    </button>
                  </section>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* Document Preview Modal */}
      {previewDoc && (
        <div className="modal-backdrop" onClick={() => { URL.revokeObjectURL(previewDoc.url); setPreviewDoc(null); }}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div><strong>{previewDoc.title}</strong><small>{previewDoc.fileName}</small></div>
              <button type="button" className="icon-close" onClick={() => { URL.revokeObjectURL(previewDoc.url); setPreviewDoc(null); }}><X size={18} /></button>
            </div>
            <div className="modal-body">
              {previewDoc.mimeType.startsWith("image/") && <img src={previewDoc.url} alt={previewDoc.title} className="preview-img" />}
              {previewDoc.mimeType === "application/pdf" && <iframe src={previewDoc.url} title={previewDoc.title} className="preview-frame" />}
              {previewDoc.text !== undefined && <pre className="preview-text">{previewDoc.text}</pre>}
            </div>
          </div>
        </div>
      )}

      {/* Branded Printable Invoice Modal */}
      {printInvoice && (() => {
        const invPays = payments.filter((p) => String(p.invoiceId) === String(printInvoice.id));
        const paidSum = invPays.reduce((s, p) => s + Number(p.amountCents || 0), 0);
        const balance = Math.max(0, Number(printInvoice.amountCents || 0) - paidSum);
        return (
          <div className="modal-backdrop" onClick={() => setPrintInvoice(null)}>
            <div className="modal-card invoice-sheet" onClick={(e) => e.stopPropagation()}>
              <div className="modal-head no-print">
                <strong>Branded Invoice Preview</strong>
                <div className="approval-btns">
                  <button type="button" className="btn-xs btn-approve" onClick={() => window.print()}><Printer size={13} /> Print / Save PDF</button>
                  <button type="button" className="icon-close" onClick={() => setPrintInvoice(null)}><X size={18} /></button>
                </div>
              </div>
              <div className="invoice-body">
                <div className="invoice-top">
                  <div className="invoice-brand">
                    <img src={`${appBase}boston-picks-mark.svg`} alt="Boston Picks" className="brand-mark" />
                    <div><strong>Boston Picks</strong><small>INVOICE</small></div>
                  </div>
                  <div className="invoice-meta">
                    <b>{printInvoice.invoiceNumber}</b>
                    <span>Status: {printInvoice.status.toUpperCase()}</span>
                    {printInvoice.dueDate && <span>Due: {formatDate(printInvoice.dueDate)}</span>}
                  </div>
                </div>
                <div className="invoice-parties">
                  <div><small>BILLED TO</small><strong>{customer.name}</strong><span>{customer.organisation}</span><span>{customer.email}</span>{customer.address && <span>{customer.address}</span>}</div>
                  {printInvoice.projectName && <div><small>PROJECT</small><strong>{printInvoice.projectName}</strong></div>}
                </div>
                <table className="invoice-table">
                  <thead><tr><th>Description</th><th style={{ textAlign: "right" }}>Amount</th></tr></thead>
                  <tbody><tr><td>{printInvoice.title}</td><td style={{ textAlign: "right" }}>{formatMoney(printInvoice.amountCents, printInvoice.currency)}</td></tr></tbody>
                </table>
                <div className="invoice-totals">
                  <div><span>Total</span><strong>{formatMoney(printInvoice.amountCents, printInvoice.currency)}</strong></div>
                  <div><span>Paid</span><strong>{formatMoney(paidSum, printInvoice.currency)}</strong></div>
                  <div className="invoice-balance"><span>Balance due</span><strong>{formatMoney(balance, printInvoice.currency)}</strong></div>
                </div>
                {invPays.length > 0 && (
                  <div className="invoice-payments">
                    <small>PAYMENT HISTORY</small>
                    {invPays.map((p) => <p key={p.id}>{formatDate(p.paidAt)} — {formatMoney(p.amountCents, printInvoice.currency)} ({p.paymentMethod}{p.reference ? ` · ${p.reference}` : ""})</p>)}
                  </div>
                )}
                {printInvoice.notes && <p className="invoice-notes">{printInvoice.notes}</p>}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Floating Toast */}
      {toast && (
        <div className={`toast toast-${toast.type}`} role="status">
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)} aria-label="Dismiss notification"><X size={14} /></button>
        </div>
      )}
    </div>
  );
}
