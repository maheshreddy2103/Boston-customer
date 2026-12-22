import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  BriefcaseBusiness,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock3,
  Code2,
  Compass,
  Copy,
  FileText,
  Layers,
  LifeBuoy,
  LockKeyhole,
  LogOut,
  Megaphone,
  MessageSquare,
  Palette,
  Recycle,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";

type Customer = { id: number; name: string; organisation: string; email: string };
type Project = {
  id: number | string;
  name: string;
  description: string;
  status: string;
  progress: number;
  nextMilestone: string;
  updatedAt: string;
};
type Milestone = {
  id: number | string;
  projectId: number | string;
  title: string;
  description: string;
  dueDate: string | null;
  status: string;
};
type Update = {
  id: number | string;
  projectId: number | string;
  projectName: string;
  message: string;
  createdAt: string;
};
type Ticket = {
  id: number | string;
  subject: string;
  message: string;
  status: string;
  createdAt: string;
};
type TicketMessage = {
  id: number | string;
  ticketId: number | string;
  authorType: "customer" | "staff";
  authorName: string;
  message: string;
  createdAt: string;
};

const API = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");
const BASE = import.meta.env.BASE_URL;

// Demo credentials are ONLY read from non-committed environment variables in dev or explicit demo mode.
// Never hardcode credentials in production frontend source.
const DEMO_MODE_ENABLED = Boolean(
  (import.meta.env.DEV || import.meta.env.VITE_ENABLE_DEMO === "true") &&
  import.meta.env.VITE_DEMO_EMAIL &&
  import.meta.env.VITE_DEMO_PASSWORD,
);
const DEMO_EMAIL = DEMO_MODE_ENABLED ? (import.meta.env.VITE_DEMO_EMAIL || "") : "";
const DEMO_PASSWORD = DEMO_MODE_ENABLED ? (import.meta.env.VITE_DEMO_PASSWORD || "") : "";

const SERVICES = [
  {
    icon: Code2,
    tag: "ENGINEERING",
    solution: "Web & software development",
    title: "Web & Software Development",
    summary: "Responsive business websites, custom platforms, web applications and API integrations engineered around how your organisation operates.",
    items: [
      "Business websites",
      "E-commerce websites",
      "Web applications",
      "Custom software",
      "API development",
    ],
  },
  {
    icon: Megaphone,
    tag: "GROWTH",
    solution: "Digital marketing",
    title: "Digital Marketing & Growth",
    summary: "Structured search, social, paid advertising and content programmes aligned with audience, budget and measurable enquiry goals.",
    items: [
      "Search engine optimization",
      "Social media marketing",
      "Paid advertising",
      "Content marketing",
      "Analytics",
    ],
  },
  {
    icon: Palette,
    tag: "BRAND & MEDIA",
    solution: "Creative & design",
    title: "Creative & Design",
    summary: "Clear, consistent visual communication spanning corporate brand identity, promotional graphics and video production.",
    items: [
      "Logo design",
      "Brand identity",
      "Social media creatives",
      "Posters and banners",
      "Video editing and production",
    ],
  },
  {
    icon: Bot,
    tag: "INTELLIGENCE",
    solution: "AI & automation",
    title: "AI & Automation",
    summary: "Practical AI applications, chatbots and workflow automation designed to reduce repetitive work with defined human oversight.",
    items: [
      "AI chatbots",
      "Business workflow automation",
      "AI video creation",
      "Intelligent integrations",
      "Custom AI solutions",
    ],
  },
];

const SCRAPIFY_FEATURES = [
  { title: "Waste listings", description: "A structured way for generators to describe materials available for recovery." },
  { title: "Location discovery", description: "Collectors can search for relevant listings based on location." },
  { title: "Segregation", description: "Support clearer categorisation of listed waste materials." },
  { title: "Recovery coordination", description: "Help participating organisations coordinate collection and recycling opportunities." },
];

const INDUSTRIES = [
  "Government / Public sector",
  "Municipality / Smart City",
  "Industrial organisation",
  "Healthcare",
  "Education",
  "Retail / E-commerce",
  "Startup / Small business",
  "Research / Academia",
  "Other",
];

const SOLUTIONS = [
  "Web & software development",
  "Digital marketing",
  "Creative & design",
  "AI & automation",
  "Scrapify.ai",
  "Technology partnership",
  "Other",
];

const CATEGORIES = [
  "Request a proposal",
  "Schedule a consultation",
  "Product demonstration",
  "Government project",
  "Corporate partnership",
  "Research collaboration",
  "General enquiry",
];

const STEPS = [
  {
    step: "01",
    title: "Browse & select a service",
    description: "Explore Boston Picks services and Scrapify.ai, then submit your project requirements below.",
  },
  {
    step: "02",
    title: "Proposal & defined scope",
    description: "Our team reviews your goals and confirms deliverables, milestones and support scope.",
  },
  {
    step: "03",
    title: "Activate your portal",
    description: "Receive a secure 24-hour invitation link to create your password and enter your private workspace.",
  },
  {
    step: "04",
    title: "Track delivery live",
    description: "Follow project progress, upcoming milestones, updates and direct support conversations in one place.",
  },
];

const PORTAL_HIGHLIGHTS = [
  { icon: TrendingUp, title: "Live project progress", description: "See status, completion percentage and upcoming milestones for every active engagement." },
  { icon: Layers, title: "Milestones & deadlines", description: "Track structured delivery phases with clear due dates and status updates from your team." },
  { icon: FileText, title: "Published updates", description: "Read dated progress notes shared directly by Boston Picks project leads and administrators." },
  { icon: MessageSquare, title: "Direct support threads", description: "Open support requests and track two-way replies with Boston Picks in one organised history." },
];

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  if (!API && !import.meta.env.DEV) {
    throw new Error("Customer portal API is not configured. Set VITE_API_BASE_URL for this deployment.");
  }
  let response: Response;
  try {
    response = await fetch(API + path, {
      ...init,
      credentials: "include",
      headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
    });
  } catch {
    throw new Error("Cannot reach the shared Boston Picks API. Check that the API is running and connected to PostgreSQL.");
  }
  if (!response.headers.get("content-type")?.includes("application/json")) {
    throw new Error(`The Boston Picks API returned a non-JSON response (HTTP ${response.status}). Check the API service and its PostgreSQL connection.`);
  }
  let data: { message?: string };
  try {
    const payload: unknown = await response.json();
    if (!payload || typeof payload !== "object") throw new Error("Invalid API response.");
    data = payload as { message?: string };
  } catch {
    throw new Error("The Boston Picks API returned invalid JSON. Check the API service logs.");
  }
  if (!response.ok) throw new Error(data.message || "Request failed.");
  return data as T;
}

function isExpectedUnauthenticated(error: unknown) {
  return error instanceof Error && /sign[- ]in required|session has expired/i.test(error.message);
}

function formatDate(value: string | null) {
  if (!value) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split("-").map(Number);
    return new Date(year, month - 1, day).toLocaleDateString();
  }
  return new Date(value).toLocaleDateString();
}

export default function App() {
  const params = new URLSearchParams(location.search);
  const initialActivation = params.get("activate") === "1" || location.pathname.endsWith("/activate");
  const initialAuthView = initialActivation || params.get("login") === "1" || location.pathname.endsWith("/login");

  const [showAuth, setShowAuth] = useState(initialAuthView);
  const [activation, setActivation] = useState(initialActivation);
  const [token, setToken] = useState(params.get("token") || "");
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [updates, setUpdates] = useState<Update[]>([]);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [ticketMessages, setTicketMessages] = useState<TicketMessage[]>([]);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [copiedField, setCopiedField] = useState<"" | "email" | "password">("");

  // Public enquiry form state
  const [inqName, setInqName] = useState("");
  const [inqOrg, setInqOrg] = useState("");
  const [inqEmail, setInqEmail] = useState("");
  const [inqPhone, setInqPhone] = useState("");
  const [inqIndustry, setInqIndustry] = useState(INDUSTRIES[6]);
  const [inqSolution, setInqSolution] = useState(SOLUTIONS[0]);
  const [inqCategory, setInqCategory] = useState(CATEGORIES[0]);
  const [inqMessage, setInqMessage] = useState("");
  const [inqWebsite, setInqWebsite] = useState("");
  const [inqBusy, setInqBusy] = useState(false);
  const [inqError, setInqError] = useState("");
  const [inqNotice, setInqNotice] = useState("");

  async function loadPortal() {
    const data = await api<{
      customer: Customer;
      projects: Project[];
      milestones: Milestone[];
      updates: Update[];
      tickets: Ticket[];
      ticketMessages: TicketMessage[];
    }>("/api/client/portal");
    setCustomer(data.customer);
    setProjects(data.projects);
    setMilestones(data.milestones);
    setUpdates(data.updates);
    setTickets(data.tickets);
    setTicketMessages(data.ticketMessages);
  }

  useEffect(() => {
    if (initialActivation) return;
    api<{ customer: Customer }>("/api/client/auth/me")
      .then(() => loadPortal())
      .catch((reason: unknown) => {
        if (!isExpectedUnauthenticated(reason) && initialAuthView) {
          setError(reason instanceof Error ? reason.message : "Customer portal could not connect.");
        }
      });
  }, [initialActivation, initialAuthView]);

  function openLogin() {
    setError("");
    setNotice("");
    setActivation(false);
    setShowAuth(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function backToHome() {
    setError("");
    setNotice("");
    setActivation(false);
    setShowAuth(false);
    if (location.search || location.pathname.endsWith("/login") || location.pathname.endsWith("/activate")) {
      history.replaceState({}, "", BASE);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function enquireForService(solution: string, category = "Request a proposal") {
    setInqSolution(solution);
    setInqCategory(category);
    setInqError("");
    setInqNotice("");
    const section = document.getElementById("enquire");
    if (section) {
      section.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function copyDemoValue(field: "email" | "password", value: string) {
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(value).then(() => {
        setCopiedField(field);
        window.setTimeout(() => setCopiedField(""), 1800);
      });
    }
  }

  function fillDemoCredentials() {
    setEmail(DEMO_EMAIL);
    setPassword(DEMO_PASSWORD);
    setError("");
    setNotice("Demo credentials filled. Click Sign in to enter the customer workspace.");
  }

  async function submitAuth(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (activation) {
        if (password !== confirm) throw new Error("Passwords do not match.");
        const result = await api<{ message: string }>("/api/client/auth/activate", {
          method: "POST",
          body: JSON.stringify({ token, password }),
        });
        setNotice(result.message);
        setActivation(false);
        history.replaceState({}, "", BASE);
        setPassword("");
        setConfirm("");
      } else {
        const result = await api<{ customer: Customer }>("/api/client/auth/login", {
          method: "POST",
          body: JSON.stringify({ email, password }),
        });
        setCustomer(result.customer);
        setPassword("");
        setShowAuth(false);
        await loadPortal();
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to complete sign-in.");
    } finally {
      setBusy(false);
    }
  }

  async function submitEnquiry(event: FormEvent) {
    event.preventDefault();
    setInqBusy(true);
    setInqError("");
    setInqNotice("");
    try {
      const result = await api<{ message: string }>("/api/contact", {
        method: "POST",
        body: JSON.stringify({
          name: inqName,
          organisation: inqOrg,
          email: inqEmail,
          phone: inqPhone,
          industry: inqIndustry,
          solution: inqSolution,
          category: inqCategory,
          message: inqMessage,
          website: inqWebsite,
        }),
      });
      setInqNotice(result.message);
      setInqName("");
      setInqOrg("");
      setInqEmail("");
      setInqPhone("");
      setInqMessage("");
      setInqWebsite("");
    } catch (reason) {
      setInqError(reason instanceof Error ? reason.message : "Could not submit your enquiry right now.");
    } finally {
      setInqBusy(false);
    }
  }

  async function signOut() {
    setError("");
    try {
      await api("/api/client/auth/logout", { method: "POST" });
      setNotice("You have signed out.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to sign out.");
    } finally {
      setCustomer(null);
      setProjects([]);
      setMilestones([]);
      setUpdates([]);
      setTickets([]);
      setTicketMessages([]);
      setShowAuth(false);
    }
  }

  async function sendTicket(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await api<{ message: string }>("/api/client/tickets", {
        method: "POST",
        body: JSON.stringify({ subject, message }),
      });
      setNotice(result.message);
      setSubject("");
      setMessage("");
      await loadPortal();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to submit support request.");
    } finally {
      setBusy(false);
    }
  }

  async function changePassword(event: FormEvent) {
    event.preventDefault();
    setError("");
    setNotice("");
    if (newPassword !== confirmNewPassword) {
      setError("New passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const result = await api<{ message: string }>("/api/client/auth/password", {
        method: "POST",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setNotice(result.message);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to update password.");
    } finally {
      setBusy(false);
    }
  }

  // Signed-in Customer Dashboard
  if (customer) {
    const upcomingMilestones = milestones
      .filter((item) => item.status !== "completed")
      .sort((a, b) => (a.dueDate || "9999-12-31").localeCompare(b.dueDate || "9999-12-31"));
    const projectNameById = new Map(projects.map((p) => [String(p.id), p.name]));

    return (
      <div className="layout">
        <aside className="sidebar">
          <a className="brand" href={BASE} aria-label="Boston Picks Customer Portal">
            <img className="brand-mark" src={`${BASE}boston-picks-mark-light.svg`} alt="" aria-hidden="true" />
            <span className="brand-word">Boston <b>Picks</b><small>CUSTOMER PORTAL</small></span>
          </a>
          <span className="eyebrow">CUSTOMER PORTAL</span>
          <div className="profile">
            <div className="avatar">{customer.name.slice(0, 1).toUpperCase()}</div>
            <b>{customer.name}</b>
            <small>{customer.organisation}</small>
            <small className="profile-email">{customer.email}</small>
          </div>
          <a href="#projects">My projects</a>
          <a href="#milestones">Upcoming milestones</a>
          <a href="#updates">Recent updates</a>
          <a href="#support">Support tickets</a>
          <a href="#account">Account &amp; security</a>
          <button className="signout" onClick={() => void signOut()}><LogOut size={16} /> Sign out</button>
        </aside>

        <main className="main">
          <header className="top">
            <div>
              <span className="eyebrow">CUSTOMER WORKSPACE · {customer.organisation.toUpperCase()}</span>
              <h1>Welcome, {customer.name.split(" ")[0]}.</h1>
              <p>Track project progress, upcoming milestones, recent updates and support conversations for {customer.organisation}.</p>
            </div>
            <span className="secure"><ShieldCheck size={16} /> Secure session</span>
          </header>

          {error && <p className="error dash-alert" role="alert">{error}</p>}
          {notice && <p className="notice dash-alert" role="status">{notice}</p>}

          <div className="stats">
            <article><span>Active projects</span><b>{projects.filter((project) => project.status !== "completed").length}</b></article>
            <article><span>Completed projects</span><b>{projects.filter((project) => project.status === "completed").length}</b></article>
            <article><span>Upcoming milestones</span><b>{upcomingMilestones.length}</b></article>
            <article><span>Support tickets</span><b>{tickets.length}</b></article>
          </div>

          <section className="panel" id="projects">
            <div className="panel-title"><h2><BriefcaseBusiness /> Your projects</h2><span>{projects.length} total</span></div>
            {projects.length ? projects.map((project) => {
              const projectMilestones = milestones.filter((item) => String(item.projectId) === String(project.id));
              return (
                <article className="project" key={project.id}>
                  <div className="project-head">
                    <div><small className="status">{project.status.replaceAll("_", " ")}</small><h3>{project.name}</h3><p>{project.description || "Your Boston Picks delivery project."}</p></div>
                    <b>{project.progress}%</b>
                  </div>
                  <div className="progress" role="progressbar" aria-valuenow={project.progress} aria-valuemin={0} aria-valuemax={100}>
                    <i style={{ width: `${project.progress}%` }} />
                  </div>
                  <small className="muted"><Clock3 size={14} /> Next milestone: {project.nextMilestone || "To be confirmed"} · Updated {formatDate(project.updatedAt)}</small>
                  {projectMilestones.length > 0 && (
                    <div className="milestones">
                      <b>Milestones</b>
                      {projectMilestones.map((milestone) => (
                        <div className="milestone" key={milestone.id}>
                          <span><strong>{milestone.title}</strong>{milestone.description && <small>{milestone.description}</small>}</span>
                          <small className={`ms-pill ms-${milestone.status}`}>{milestone.status.replaceAll("_", " ")}{milestone.dueDate ? ` · Due ${formatDate(milestone.dueDate)}` : ""}</small>
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              );
            }) : <div className="empty"><b>No projects linked yet</b><p>Your projects will appear here when Boston Picks creates them.</p></div>}
          </section>

          <section className="panel" id="milestones">
            <div className="panel-title"><h2><CalendarClock /> Upcoming milestones</h2><span>{upcomingMilestones.length} open</span></div>
            {upcomingMilestones.length ? (
              <div className="upcoming-list">
                {upcomingMilestones.map((milestone) => (
                  <article className="upcoming-row" key={milestone.id}>
                    <div>
                      <small className="upcoming-project">{projectNameById.get(String(milestone.projectId)) || "Project"}</small>
                      <strong>{milestone.title}</strong>
                      {milestone.description && <p>{milestone.description}</p>}
                    </div>
                    <div className="upcoming-meta">
                      <span className={`ms-pill ms-${milestone.status}`}>{milestone.status.replaceAll("_", " ")}</span>
                      <small>{milestone.dueDate ? `Due ${formatDate(milestone.dueDate)}` : "Date TBC"}</small>
                    </div>
                  </article>
                ))}
              </div>
            ) : <p className="muted">All recorded milestones are complete.</p>}
          </section>

          <div className="columns">
            <section className="panel" id="updates">
              <div className="panel-title"><h2><FileText /> Recent updates</h2></div>
              {updates.length ? updates.map((update) => (
                <article className="update" key={update.id}>
                  <b>{update.projectName}</b><p>{update.message}</p><small>{new Date(update.createdAt).toLocaleString()}</small>
                </article>
              )) : <p className="muted">No project updates yet.</p>}
            </section>

            <section className="panel" id="support">
              <div className="panel-title"><h2><LifeBuoy /> Support tickets</h2></div>
              <form onSubmit={sendTicket}>
                <label>Subject<input required minLength={3} maxLength={160} value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="Short summary of your request" /></label>
                <label>How can we help?<textarea required minLength={10} maxLength={4000} rows={4} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Share details so our team can assist quickly." /></label>
                <button className="primary" disabled={busy}>{busy ? "Sending…" : "Submit request"} <ArrowRight size={16} /></button>
              </form>
              {tickets.map((ticket) => {
                const conversation = ticketMessages.filter((item) => String(item.ticketId) === String(ticket.id));
                return (
                  <article className="ticket" key={ticket.id}>
                    <div className="ticket-head">
                      <b>{ticket.subject}</b>
                      <span className={`ms-pill ms-${ticket.status}`}>{ticket.status.replaceAll("_", " ")}</span>
                    </div>
                    <small>Opened {formatDate(ticket.createdAt)}</small>
                    {(conversation.length ? conversation : [{ id: `initial-${ticket.id}`, authorName: customer.name, authorType: "customer" as const, message: ticket.message, createdAt: ticket.createdAt }]).map((item) => (
                      <p className="ticket-message" key={item.id}><strong>{item.authorType === "staff" ? "Boston Picks" : item.authorName}</strong>{item.message}<small>{new Date(item.createdAt).toLocaleString()}</small></p>
                    ))}
                  </article>
                );
              })}
            </section>
          </div>

          <section className="panel" id="account">
            <div className="panel-title"><h2><ShieldCheck /> Account &amp; security</h2></div>
            <div className="account-details"><span><small>Name</small><b>{customer.name}</b></span><span><small>Organisation</small><b>{customer.organisation}</b></span><span><small>Business email</small><b>{customer.email}</b></span></div>
            <h3>Change password</h3>
            <form className="password-form" onSubmit={changePassword}>
              <label>Current password<input required type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} /></label>
              <label>New password<input required type="password" minLength={14} maxLength={200} autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} /></label>
              <label>Confirm new password<input required type="password" minLength={14} maxLength={200} autoComplete="new-password" value={confirmNewPassword} onChange={(event) => setConfirmNewPassword(event.target.value)} /></label>
              <button className="primary" disabled={busy}>{busy ? "Updating…" : "Update password"} <ArrowRight size={16} /></button>
            </form>
          </section>
        </main>
      </div>
    );
  }

  // Dedicated Login / Invitation Activation View
  if (showAuth || activation) {
    return (
      <main className="auth-wrap">
        <section className="auth-card">
          <button type="button" className="back-link" onClick={backToHome}>
            <ArrowLeft size={15} /> Back to home
          </button>
          <a className="brand" href={BASE} onClick={(event) => { event.preventDefault(); backToHome(); }} aria-label="Boston Picks">
            <img className="brand-mark" src={`${BASE}boston-picks-mark-light.svg`} alt="" aria-hidden="true" />
            <span className="brand-word">Boston <b>Picks</b><small>CUSTOMER PORTAL</small></span>
          </a>
          <span className="eyebrow">CUSTOMER ACCESS</span>
          <h1>{activation ? "Activate your account" : "Customer sign in"}</h1>
          <p>{activation ? "Set a secure password to activate your invitation." : "Sign in to view your project progress, milestones, updates and support requests."}</p>
          <form onSubmit={submitAuth}>
            {activation ? <>
              <label>Invitation token<input required autoComplete="one-time-code" value={token} onChange={(event) => setToken(event.target.value)} /></label>
              <label>Create password<input required type="password" minLength={14} maxLength={200} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} /></label>
              <label>Confirm password<input required type="password" minLength={14} maxLength={200} autoComplete="new-password" value={confirm} onChange={(event) => setConfirm(event.target.value)} /></label>
            </> : <>
              <label>Business email<input required type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} /></label>
              <label>Password<input required type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} /></label>
            </>}
            <button className="primary" disabled={busy}>{busy ? (activation ? "Activating…" : "Signing in…") : (activation ? "Activate account" : "Sign in")} <ArrowRight size={16} /></button>
          </form>

          {!activation && DEMO_MODE_ENABLED && (
            <div className="demo-panel" aria-label="Demo customer credentials">
              <div className="demo-panel-head">
                <Sparkles size={15} />
                <strong>Demo account (dev / demo mode only)</strong>
              </div>
              <div className="demo-cred-row">
                <div><small>Email</small><code>{DEMO_EMAIL}</code></div>
                <button type="button" className="demo-copy" onClick={() => copyDemoValue("email", DEMO_EMAIL)} aria-label="Copy demo email">
                  {copiedField === "email" ? <Check size={14} /> : <Copy size={14} />}
                </button>
              </div>
              <div className="demo-cred-row">
                <div><small>Password</small><code>{DEMO_PASSWORD}</code></div>
                <button type="button" className="demo-copy" onClick={() => copyDemoValue("password", DEMO_PASSWORD)} aria-label="Copy demo password">
                  {copiedField === "password" ? <Check size={14} /> : <Copy size={14} />}
                </button>
              </div>
              <button type="button" className="demo-fill-btn" onClick={fillDemoCredentials}>
                Use demo credentials <ArrowRight size={14} />
              </button>
            </div>
          )}

          {error && <p className="error" role="alert">{error}</p>}
          {notice && <p className="notice" role="status">{notice}</p>}
          <small className="footnote">Customer accounts are created by Boston Picks. Public self-registration is disabled. Invitation links expire after 24 hours.</small>
        </section>
      </main>
    );
  }

  // Public Customer Home & Services Showcase (before login)
  return (
    <div className="site">
      <header className="site-nav">
        <div className="wrap nav-inner">
          <a className="brand" href="#top" aria-label="Boston Picks home">
            <img className="brand-mark" src={`${BASE}boston-picks-mark-light.svg`} alt="" aria-hidden="true" />
            <span className="brand-word">Boston <b>Picks</b><small>CUSTOMER PORTAL</small></span>
          </a>
          <nav className="nav-links" aria-label="Primary navigation">
            <a href="#services">Services</a>
            <a href="#scrapify">Scrapify.ai</a>
            <a href="#how-it-works">How it works</a>
            <a href="#portal-features">Portal</a>
            <a href="#enquire">Enquire</a>
          </nav>
          <button type="button" className="nav-login" onClick={openLogin}>
            <LockKeyhole size={15} /> Customer login
          </button>
        </div>
      </header>

      <main id="top">
        <section className="hero">
          <div className="wrap hero-grid">
            <div className="hero-copy">
              <span className="eyebrow eyebrow-light">BOSTON PICKS · CLIENT SERVICES</span>
              <h1>Transforming ideas into <em>intelligent solutions.</em></h1>
              <p>Explore our software, digital marketing, creative and AI services—then sign in to your private customer portal to follow live project milestones, updates and support conversations.</p>
              <div className="hero-actions">
                <a className="btn-accent" href="#services">Explore services <ArrowRight size={16} /></a>
                <button type="button" className="btn-ghost" onClick={openLogin}>Customer login</button>
              </div>
              <small className="hero-note"><ShieldCheck size={14} /> Invitation-only client workspace · Public self-registration is disabled</small>
            </div>

            <aside className="hero-card" aria-label="Inside the customer portal">
              <div className="hero-card-top">
                <span className="eyebrow eyebrow-light">CLIENT WORKSPACE</span>
                <span className="hero-badge">After sign in</span>
              </div>
              <h2>Everything about your project in one place.</h2>
              <ul className="hero-list">
                <li><CheckCircle2 size={17} /> <span><strong>Live progress</strong> — status and completion percentage</span></li>
                <li><CheckCircle2 size={17} /> <span><strong>Milestones</strong> — deliverables, statuses and due dates</span></li>
                <li><CheckCircle2 size={17} /> <span><strong>Project updates</strong> — dated notes from your delivery team</span></li>
                <li><CheckCircle2 size={17} /> <span><strong>Support threads</strong> — direct tickets and reply history</span></li>
              </ul>
              <button type="button" className="btn-accent full" onClick={openLogin}>
                {DEMO_MODE_ENABLED ? "Open customer / demo login" : "Open customer login"} <ArrowRight size={16} />
              </button>
            </aside>
          </div>
        </section>

        <section className="band" id="services">
          <div className="wrap">
            <div className="section-head">
              <span className="eyebrow">OUR SERVICES</span>
              <h2>One partner across software, growth, creative and AI.</h2>
              <p>Every engagement is scoped through a clear proposal before delivery begins. Select any service below to start a tailored enquiry.</p>
            </div>
            <div className="service-grid">
              {SERVICES.map((service) => {
                const Icon = service.icon;
                return (
                  <article className="service-card" key={service.title}>
                    <div className="service-card-top">
                      <span className="icon-box"><Icon size={22} /></span>
                      <span className="service-tag">{service.tag}</span>
                    </div>
                    <h3>{service.title}</h3>
                    <p>{service.summary}</p>
                    <ul>
                      {service.items.map((item) => <li key={item}>{item}</li>)}
                    </ul>
                    <button
                      type="button"
                      className="service-cta"
                      onClick={() => enquireForService(service.solution)}
                    >
                      Enquire about this service <ArrowRight size={15} />
                    </button>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section className="band band-alt" id="scrapify">
          <div className="wrap spotlight-wrap">
            <div className="spotlight">
              <div>
                <span className="eyebrow">SEPARATE BOSTON PICKS PLATFORM</span>
                <h2>Scrapify.ai — digital waste management platform concept.</h2>
                <p>Scrapify.ai is designed to connect waste generators and waste collectors. It focuses on structured listings, location-based discovery, clearer material categorisation and recovery coordination.</p>
                <div className="hero-actions">
                  <button
                    type="button"
                    className="btn-accent"
                    onClick={() => enquireForService("Scrapify.ai", "Product demonstration")}
                  >
                    Enquire about Scrapify.ai <ArrowRight size={15} />
                  </button>
                </div>
              </div>
              <div className="spotlight-box">
                <span className="icon-box icon-box-dark"><Recycle size={24} /></span>
                <strong>Platform concept built around practical recovery coordination.</strong>
                <p>Feature availability and pilot suitability are confirmed directly with Boston Picks before procurement or deployment.</p>
              </div>
            </div>
            <div className="scrapify-grid">
              {SCRAPIFY_FEATURES.map((feature) => (
                <article className="scrapify-card" key={feature.title}>
                  <h3>{feature.title}</h3>
                  <p>{feature.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="band" id="how-it-works">
          <div className="wrap">
            <div className="section-head">
              <span className="eyebrow">HOW IT WORKS</span>
              <h2>From first enquiry to live project portal.</h2>
              <p>Customer accounts are provisioned directly by Boston Picks so every project workspace stays private and scoped to your organisation.</p>
            </div>
            <div className="steps-grid">
              {STEPS.map((item) => (
                <article className="step-card" key={item.step}>
                  <span className="step-num">{item.step}</span>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="band band-dark" id="portal-features">
          <div className="wrap">
            <div className="section-head section-head-light">
              <span className="eyebrow eyebrow-light">INSIDE THE PORTAL</span>
              <h2>What unlocks after you sign in.</h2>
              <p>Already working with Boston Picks? Use the credentials from your activation link to access your organisation’s dedicated workspace.</p>
            </div>
            <div className="highlight-grid">
              {PORTAL_HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <article className="highlight-card" key={item.title}>
                    <Icon size={21} />
                    <h3>{item.title}</h3>
                    <p>{item.description}</p>
                  </article>
                );
              })}
            </div>
            <div className="center-action">
              <button type="button" className="btn-accent" onClick={openLogin}>Sign in to customer portal <ArrowRight size={16} /></button>
            </div>
          </div>
        </section>

        <section className="band" id="industries">
          <div className="wrap industries-wrap">
            <div className="section-head">
              <span className="eyebrow">INDUSTRIES</span>
              <h2>Built for teams across sectors.</h2>
            </div>
            <div className="pill-row">
              {INDUSTRIES.filter((name) => name !== "Other").map((industry) => (
                <span className="industry-pill" key={industry}>{industry}</span>
              ))}
            </div>
          </div>
        </section>

        <section className="band band-alt" id="enquire">
          <div className="wrap enquire-grid">
            <div className="enquire-copy">
              <span className="eyebrow">NEW CLIENT ENQUIRY</span>
              <h2>Tell us about your project.</h2>
              <p>Select the service you need and describe your requirements. Our team reviews every enquiry directly through the shared Boston Picks backend and provisions customer portal access once a scope is confirmed.</p>
              <div className="enquire-note">
                <Compass size={18} />
                <div>
                  <b>Already invited?</b>
                  <span>Open your 24-hour invitation link from your email to set your password, or <button type="button" className="inline-link" onClick={openLogin}>sign in here</button>.</span>
                </div>
              </div>
            </div>
            <form className="enquire-form" onSubmit={submitEnquiry}>
              <input className="hp-field" tabIndex={-1} autoComplete="off" value={inqWebsite} onChange={(e) => setInqWebsite(e.target.value)} aria-hidden="true" />
              <div className="form-row">
                <label>Full name<input required minLength={2} maxLength={120} value={inqName} onChange={(e) => setInqName(e.target.value)} placeholder="Your name" /></label>
                <label>Company / organisation<input required minLength={2} maxLength={160} value={inqOrg} onChange={(e) => setInqOrg(e.target.value)} placeholder="Company or institution" /></label>
              </div>
              <div className="form-row">
                <label>Business email<input required type="email" maxLength={254} value={inqEmail} onChange={(e) => setInqEmail(e.target.value)} placeholder="name@company.com" /></label>
                <label>Phone<input required minLength={7} maxLength={30} value={inqPhone} onChange={(e) => setInqPhone(e.target.value)} placeholder="+1 / +91 ..." /></label>
              </div>
              <div className="form-row">
                <label>Industry
                  <select value={inqIndustry} onChange={(e) => setInqIndustry(e.target.value)}>
                    {INDUSTRIES.map((item) => <option key={item} value={item}>{item}</option>)}
                  </select>
                </label>
                <label>Selected service
                  <select value={inqSolution} onChange={(e) => setInqSolution(e.target.value)}>
                    {SOLUTIONS.map((item) => <option key={item} value={item}>{item}</option>)}
                  </select>
                </label>
              </div>
              <label>Enquiry type
                <select value={inqCategory} onChange={(e) => setInqCategory(e.target.value)}>
                  {CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
              </label>
              <label>Project details<textarea required minLength={10} maxLength={4000} rows={4} value={inqMessage} onChange={(e) => setInqMessage(e.target.value)} placeholder="Describe your requirements, goals or preferred timeline." /></label>
              <button type="submit" className="primary" disabled={inqBusy}>{inqBusy ? "Submitting…" : "Send enquiry"} <ArrowRight size={16} /></button>
              {inqError && <p className="error" role="alert">{inqError}</p>}
              {inqNotice && <p className="notice" role="status">{inqNotice}</p>}
            </form>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="wrap footer-inner">
          <div className="footer-brand">
            <a className="brand" href="#top" aria-label="Boston Picks">
              <img className="brand-mark" src={`${BASE}boston-picks-mark-light.svg`} alt="" aria-hidden="true" />
              <span className="brand-word">Boston <b>Picks</b><small>CUSTOMER PORTAL</small></span>
            </a>
            <p>Transforming ideas into intelligent solutions for a better future.</p>
          </div>
          <div className="footer-links">
            <a href="#services">Services</a>
            <a href="#scrapify">Scrapify.ai</a>
            <a href="#how-it-works">How it works</a>
            <a href="#portal-features">Portal features</a>
            <a href="#enquire">Enquire</a>
            <button type="button" className="footer-login" onClick={openLogin}>Customer login</button>
          </div>
        </div>
        <div className="wrap footer-bottom">
          <span>Boston Picks · Client Portal</span>
          <span>Accounts are provisioned by Boston Picks · Public self-registration is disabled</span>
        </div>
      </footer>
    </div>
  );
}
