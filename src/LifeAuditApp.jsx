import { useState, useEffect, useMemo, useRef } from "react";
import {
  Heart, Sparkles, Flame, BookOpen, Music2, Users, Rocket, Briefcase, Brain,
  Plus, X, Check, Shuffle, AlertTriangle, Clock, ChevronDown, ChevronUp,
  Trash2, RotateCcw, Settings2, CalendarDays, LayoutGrid, ListChecks, Zap
} from "lucide-react";

// ---------- constants ----------

const ICONS = { Heart, Sparkles, Flame, BookOpen, Music2, Users, Rocket, Briefcase, Brain, Zap };
const ICON_KEYS = Object.keys(ICONS);

const DEFAULT_AREAS = [
  { name: "Health & Fitness", type: "health", icon: "Heart" },
  { name: "Looks & Grooming", type: "looks", icon: "Sparkles" },
  { name: "Devotional", type: "devotional", icon: "Flame" },
  { name: "Academics", type: "academics", icon: "BookOpen" },
  { name: "Creative (Music)", type: "creative", icon: "Music2" },
  { name: "Family & Friends", type: "family_friends", icon: "Users" },
  { name: "Side Quests", type: "side_quests", icon: "Rocket" },
  { name: "Career & Skills", type: "career_skills", icon: "Briefcase" },
  { name: "Mind & Reflection", type: "mind_reflection", icon: "Brain" },
];

const SUGGESTIONS = {
  health: ["Hit the gym, or do a 20-min home workout", "Go for a run or a brisk walk outside", "Drink water like it's your job today", "Actually sleep before 1am tonight", "Stretch for 10 minutes before bed", "Skip the fried stuff, just for today"],
  looks: ["Get that haircut / grooming touch-up you've been postponing", "Sort your wardrobe, bin what you don't wear", "Do a basic skincare routine today", "Iron and organize clothes for the week", "Try a new fit for your next reel"],
  devotional: ["Sit for 10 minutes of quiet reflection or prayer", "Visit your usual temple / spot", "Read a page of scripture or philosophy", "Do a short guided meditation", "Journal one line of gratitude"],
  academics: ["Revise one topic from your syllabus", "Finish that pending assignment or lab file", "Attend the lecture you've been skipping", "Solve a previous year question paper", "Clear one doubt with a prof or senior"],
  creative: ["Write a new verse or hook", "Record a 15-sec riff for a reel", "Experiment with a new chord progression", "Edit and post that pending reel", "Mess around with an AI-assisted production idea"],
  family_friends: ["Call your parents, just to talk", "Text the friend you've been ghosting", "Plan a hangout this week", "Have a proper meal with family, phone away", "Check in on someone who's had it rough lately"],
  side_quests: ["Push the patent draft one section further", "Sketch out the canteen footfall project's data plan", "Research one technical reference for your patent claims", "Outline next steps for the ML project", "Refine the BRT divider diagrams a bit more"],
  career_skills: ["Solve one DSA pattern problem — two pointers or sliding window", "Update your resume with a recent project", "Research one internship or off-campus posting", "Revise one core subject for placements", "Push a small commit to a side project on GitHub"],
  mind_reflection: ["Journal whatever's been on your mind", "Do a 5-minute no-phone reset", "Note down 3 things going right this week", "Ask yourself: what am I avoiding right now?", "Sit in silence for a bit — no music, no scroll"],
  custom: ["Spend 15 focused minutes on this today", "Do one small, deliberate action here", "Remind yourself why this area matters to you", "Set one tiny, doable goal for this this week"],
};

const QUOTES = [
  "Discipline is choosing what you want most over what you want right now.",
  "You don't get better by wanting it. You get better by showing up.",
  "Nobody's coming to save your week. Save it yourself.",
  "Small reps done daily beat big plans done never.",
  "Your future self is watching how you decide right now.",
  "Motivation is a spark. Systems are the fire.",
  "Skipping one day is a rest. Skipping ten is a pattern.",
  "You can't scroll your way to the life you want.",
  "Comfort is a slow leak, not a big blowout.",
  "Show up ugly. Consistency doesn't care about your mood.",
  "The version of you a year from now is being built this week.",
  "Excuses are just plans in disguise — bad ones.",
  "Progress doesn't ask for motivation. It asks for reps.",
  "If it's actually important, it goes on the calendar, not just in your head.",
  "Tired is not the same as done.",
];

const STORAGE_KEY = "lifeaudit:state";

// ---------- helpers ----------

function uid() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); }

function getWeekKey(d) {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - dayNum + 3);
  const firstThursday = new Date(Date.UTC(date.getUTCFullYear(), 0, 4));
  const weekNum = 1 + Math.round(((date - firstThursday) / 86400000 - 3 + ((firstThursday.getUTCDay() + 6) % 7)) / 7);
  return `${date.getUTCFullYear()}-W${String(weekNum).padStart(2, "0")}`;
}
function getMonthKey(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; }
function monthLabel(monthKey) {
  const [y, m] = monthKey.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: "long", year: "numeric" });
}
function weekRangeLabel(weekKey) {
  const [y, w] = weekKey.split("-W").map(Number);
  const jan4 = new Date(Date.UTC(y, 0, 4));
  const dayNum = (jan4.getUTCDay() + 6) % 7;
  const week1Mon = new Date(jan4); week1Mon.setUTCDate(jan4.getUTCDate() - dayNum);
  const start = new Date(week1Mon); start.setUTCDate(week1Mon.getUTCDate() + (w - 1) * 7);
  const end = new Date(start); end.setUTCDate(start.getUTCDate() + 6);
  const fmt = (dt) => dt.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  return `${fmt(start)} – ${fmt(end)}`;
}
function daysSince(iso) {
  if (!iso) return null;
  const diff = Date.now() - new Date(iso).getTime();
  return Math.max(0, Math.floor(diff / 86400000));
}
function humanDays(iso) {
  const d = daysSince(iso);
  if (d === null) return "never logged";
  if (d === 0) return "today";
  if (d === 1) return "yesterday";
  return `${d}d ago`;
}
function decayColor(days) {
  const d = Math.max(0, Math.min(days ?? 0, 14));
  let hue;
  if (d <= 7) hue = 142 - (142 - 45) * (d / 7);
  else hue = 45 - 45 * ((d - 7) / 7);
  return `hsl(${hue.toFixed(1)}, 72%, 54%)`;
}
function freshnessPct(days) {
  const d = Math.max(0, Math.min(days ?? 0, 14));
  return Math.max(6, Math.round(100 - (d / 14) * 100));
}
function statusLabel(days) {
  if (days === null) return "Unlogged";
  if (days <= 2) return "Thriving";
  if (days <= 5) return "Steady";
  if (days <= 9) return "Cooling";
  if (days <= 13) return "Needs attention";
  return "Critical";
}

function defaultState() {
  const now = new Date().toISOString();
  return {
    createdAt: now,
    weekKey: getWeekKey(new Date()),
    areas: DEFAULT_AREAS.map((a) => ({
      id: uid(), name: a.name, type: a.type, icon: a.icon, custom: false,
      goal: "", goalDone: false, lastActivity: null, streak: 0, notes: "",
      activityLog: [], createdAt: now,
    })),
    todos: [],
    weekHistory: [],
    monthlyAudits: [],
    suggestionSeed: 0,
    lastQuoteIdx: 0,
  };
}

function rolloverWeekIfNeeded(state) {
  const currentWeek = getWeekKey(new Date());
  if (state.weekKey === currentWeek) return state;
  const monthKey = getMonthKey(new Date());
  const snapshot = {
    weekKey: state.weekKey,
    monthKey,
    areas: state.areas.map((a) => ({ id: a.id, name: a.name, goal: a.goal, goalDone: a.goalDone })),
  };
  const areas = state.areas.map((a) => ({
    ...a,
    streak: a.goalDone ? a.streak + 1 : 0,
    goal: "",
    goalDone: false,
  }));
  const weekHistory = [snapshot, ...state.weekHistory].slice(0, 20);
  return { ...state, weekKey: currentWeek, areas, weekHistory };
}

function computeMonthScores(state, monthKey) {
  const weeksInMonth = state.weekHistory.filter((w) => w.monthKey === monthKey);
  return state.areas.map((a) => {
    const goalWeeks = weeksInMonth.filter((w) => w.areas.some((x) => x.id === a.id && x.goal.trim()));
    const doneWeeks = weeksInMonth.filter((w) => w.areas.some((x) => x.id === a.id && x.goalDone));
    const goalScore = goalWeeks.length ? (doneWeeks.length / goalWeeks.length) * 60 : 0;
    const monthStart = new Date(`${monthKey}-01T00:00:00`);
    const monthEnd = new Date(monthStart); monthEnd.setMonth(monthEnd.getMonth() + 1);
    const logsInMonth = (a.activityLog || []).filter((iso) => {
      const t = new Date(iso);
      return t >= monthStart && t < monthEnd;
    }).length;
    const activityScore = Math.min(logsInMonth, 8) / 8 * 40;
    return { id: a.id, name: a.name, icon: a.icon, score: Math.round(goalScore + activityScore), logs: logsInMonth, weeksTracked: weeksInMonth.length };
  });
}

function pickSuggestion(areas, seed) {
  const candidates = areas.map((a) => ({ a, days: daysSince(a.lastActivity) ?? daysSince(a.createdAt) ?? 0 }))
    .sort((x, y) => y.days - x.days);
  if (!candidates.length) return null;
  const poolSize = Math.max(1, Math.min(4, candidates.length));
  const pick = candidates[seed % poolSize];
  const bank = SUGGESTIONS[pick.a.type] || SUGGESTIONS.custom;
  const text = bank[Math.floor((seed * 7 + pick.days) % bank.length)];
  return { areaId: pick.a.id, areaName: pick.a.name, days: pick.days, text };
}

// ---------- small UI atoms ----------

function IconFor({ name, ...props }) {
  const Cmp = ICONS[name] || Zap;
  return <Cmp {...props} />;
}

function VitalsGauge({ days, size = 92 }) {
  const r = 38, c = 2 * Math.PI * r;
  const pct = freshnessPct(days);
  const color = decayColor(days);
  const critical = (days ?? 0) >= 10;
  return (
    <svg width={size} height={size} viewBox="0 0 96 96" className={critical ? "gauge-critical" : ""}>
      <circle cx="48" cy="48" r={r} fill="none" stroke="var(--border)" strokeWidth="7" />
      <circle
        cx="48" cy="48" r={r} fill="none" stroke={color} strokeWidth="7" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)}
        transform="rotate(-90 48 48)" style={{ transition: "stroke-dashoffset 500ms ease, stroke 500ms ease" }}
      />
    </svg>
  );
}

function Bar({ pct, color }) {
  return (
    <div className="bar-track">
      <div className="bar-fill" style={{ width: `${Math.max(0, Math.min(100, pct))}%`, background: color || "var(--accent)" }} />
    </div>
  );
}

// ---------- main app ----------

export default function LifeAuditApp() {
  const [state, setState] = useState(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [tab, setTab] = useState("weekly");
  const [expandedArea, setExpandedArea] = useState(null);
  const [addingArea, setAddingArea] = useState(false);
  const [newAreaName, setNewAreaName] = useState("");
  const [newAreaIcon, setNewAreaIcon] = useState("Zap");
  const [newTodoText, setNewTodoText] = useState("");
  const [newTodoArea, setNewTodoArea] = useState("");
  const [newTodoUrgent, setNewTodoUrgent] = useState(false);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [monthReflection, setMonthReflection] = useState("");
  const [saveFlash, setSaveFlash] = useState(false);
  const firstLoad = useRef(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await window.storage.get(STORAGE_KEY);
        if (res && res.value) {
          let parsed = JSON.parse(res.value);
          parsed = rolloverWeekIfNeeded(parsed);
          setState(parsed);
        } else {
          setState(defaultState());
        }
      } catch (e) {
        setState(defaultState());
      } finally {
        setIsLoaded(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (!isLoaded || !state) return;
    if (firstLoad.current) { firstLoad.current = false; }
    (async () => {
      try { await window.storage.set(STORAGE_KEY, JSON.stringify(state)); } catch (e) { console.error("save failed", e); }
    })();
  }, [state, isLoaded]);

  useEffect(() => {
    if (!state) return;
    const monthKey = getMonthKey(new Date());
    const existing = state.monthlyAudits.find((m) => m.monthKey === monthKey);
    setMonthReflection(existing ? existing.reflection : "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab === "monthly"]);

  const currentMonthKey = getMonthKey(new Date());
  const monthScores = useMemo(() => (state ? computeMonthScores(state, currentMonthKey) : []), [state, currentMonthKey]);
  const savedAudit = useMemo(() => state?.monthlyAudits.find((m) => m.monthKey === currentMonthKey), [state, currentMonthKey]);

  if (!state) {
    return (
      <div className="la-root la-loading">
        <style>{CSS}</style>
        <div className="loading-pulse">tuning the dashboard…</div>
      </div>
    );
  }

  const areas = state.areas;
  const lifeScore = Math.round(areas.reduce((s, a) => s + freshnessPct(daysSince(a.lastActivity) ?? daysSince(a.createdAt)), 0) / Math.max(1, areas.length));
  const goalsSet = areas.filter((a) => a.goal.trim());
  const goalsDone = goalsSet.filter((a) => a.goalDone);
  const weeklyPct = goalsSet.length ? Math.round((goalsDone.length / goalsSet.length) * 100) : 0;

  const staleAlerts = areas
    .map((a) => ({ a, days: daysSince(a.lastActivity) ?? daysSince(a.createdAt) ?? 0 }))
    .filter((x) => x.days >= 10)
    .sort((x, y) => y.days - x.days);
  const urgentTodos = state.todos.filter((t) => t.urgent && !t.done);
  const hasAlerts = staleAlerts.length > 0 || urgentTodos.length > 0;

  const suggestion = pickSuggestion(areas, state.suggestionSeed);

  function update(fn) { setState((prev) => fn(structuredClone(prev))); }

  function logActivity(areaId) {
    update((s) => {
      const a = s.areas.find((x) => x.id === areaId);
      if (!a) return s;
      const now = new Date().toISOString();
      a.lastActivity = now;
      a.activityLog = [now, ...(a.activityLog || [])].slice(0, 80);
      return s;
    });
  }
  function setGoal(areaId, text) {
    update((s) => { const a = s.areas.find((x) => x.id === areaId); if (a) a.goal = text; return s; });
  }
  function toggleGoalDone(areaId) {
    update((s) => { const a = s.areas.find((x) => x.id === areaId); if (a) a.goalDone = !a.goalDone; return s; });
  }
  function setNotes(areaId, text) {
    update((s) => { const a = s.areas.find((x) => x.id === areaId); if (a) a.notes = text; return s; });
  }
  function deleteArea(areaId) {
    update((s) => { s.areas = s.areas.filter((a) => a.id !== areaId); return s; });
    setExpandedArea(null);
  }
  function addArea() {
    if (!newAreaName.trim()) return;
    update((s) => {
      s.areas.push({
        id: uid(), name: newAreaName.trim(), type: "custom", icon: newAreaIcon, custom: true,
        goal: "", goalDone: false, lastActivity: null, streak: 0, notes: "", activityLog: [], createdAt: new Date().toISOString(),
      });
      return s;
    });
    setNewAreaName(""); setNewAreaIcon("Zap"); setAddingArea(false);
  }
  function addTodo(text, areaId, urgent) {
    if (!text.trim()) return;
    update((s) => {
      s.todos.unshift({ id: uid(), text: text.trim(), areaId: areaId || null, done: false, urgent: !!urgent, createdAt: new Date().toISOString() });
      return s;
    });
  }
  function toggleTodo(id) {
    update((s) => { const t = s.todos.find((x) => x.id === id); if (t) t.done = !t.done; return s; });
  }
  function deleteTodo(id) {
    update((s) => { s.todos = s.todos.filter((x) => x.id !== id); return s; });
  }
  function toggleUrgent(id) {
    update((s) => { const t = s.todos.find((x) => x.id === id); if (t) t.urgent = !t.urgent; return s; });
  }
  function shuffleQuote() {
    update((s) => { s.lastQuoteIdx = (s.lastQuoteIdx + 1 + Math.floor(Math.random() * (QUOTES.length - 1))) % QUOTES.length; return s; });
  }
  function skipSuggestion() {
    update((s) => { s.suggestionSeed = s.suggestionSeed + 1; return s; });
  }
  function addSuggestionToTodo() {
    if (!suggestion) return;
    addTodo(suggestion.text, suggestion.areaId, suggestion.days >= 10);
    update((s) => { s.suggestionSeed = s.suggestionSeed + 1; return s; });
  }
  function saveMonthlyAudit() {
    update((s) => {
      const scores = computeMonthScores(s, currentMonthKey);
      const overall = Math.round(scores.reduce((sum, x) => sum + x.score, 0) / Math.max(1, scores.length));
      const entry = { monthKey: currentMonthKey, scores, overallScore: overall, reflection: monthReflection, savedAt: new Date().toISOString() };
      s.monthlyAudits = [entry, ...s.monthlyAudits.filter((m) => m.monthKey !== currentMonthKey)].slice(0, 24);
      return s;
    });
    setSaveFlash(true);
    setTimeout(() => setSaveFlash(false), 1800);
  }
  function resetAll() {
    setState(defaultState());
    setConfirmingReset(false);
  }

  return (
    <div className="la-root">
      <style>{CSS}</style>

      {/* header */}
      <header className="la-header">
        <div className="header-top">
          <div>
            <div className="eyebrow">LIFE AUDIT</div>
            <h1 className="title">Weekly control room</h1>
          </div>
          <div className="score-block">
            <div className="score-num">{lifeScore}</div>
            <div className="score-label">life score</div>
          </div>
        </div>
        <div className="quote-row">
          <span className="quote-text">"{QUOTES[state.lastQuoteIdx % QUOTES.length]}"</span>
          <button className="icon-btn" onClick={shuffleQuote} title="Another one"><Shuffle size={15} /></button>
        </div>
      </header>

      {/* tabs */}
      <div className="tabs">
        <button className={`tab ${tab === "weekly" ? "tab-active" : ""}`} onClick={() => setTab("weekly")}>
          <LayoutGrid size={14} /> Weekly
        </button>
        <button className={`tab ${tab === "monthly" ? "tab-active" : ""}`} onClick={() => setTab("monthly")}>
          <CalendarDays size={14} /> Monthly audit
        </button>
      </div>

      {tab === "weekly" && (
        <>
          {/* weekly progress */}
          <section className="panel">
            <div className="panel-row-header">
              <span className="panel-label">Weekly goal progress · {weekRangeLabel(state.weekKey)}</span>
              <span className="mono-stat">{goalsDone.length}/{goalsSet.length || 0} done</span>
            </div>
            <Bar pct={weeklyPct} />
          </section>

          {/* red alerts */}
          <section className={`panel ${hasAlerts ? "panel-alert" : ""}`}>
            <div className="panel-row-header">
              <span className="panel-label alert-label">
                <AlertTriangle size={14} /> Red alerts {hasAlerts ? `(${staleAlerts.length + urgentTodos.length})` : ""}
              </span>
            </div>
            {!hasAlerts && <div className="calm-text">All quiet. Nothing's screaming for attention right now.</div>}
            {staleAlerts.map(({ a, days }) => (
              <div className="alert-row" key={a.id}>
                <span className="alert-dot" style={{ background: decayColor(days) }} />
                <span className="alert-text"><b>{a.name}</b> — {days}d quiet. {days >= 14 ? "Get on it." : "Needs attention."}</span>
                <button className="mini-btn" onClick={() => logActivity(a.id)}>Log activity</button>
              </div>
            ))}
            {urgentTodos.map((t) => (
              <div className="alert-row" key={t.id}>
                <span className="alert-dot" style={{ background: "var(--danger)" }} />
                <span className="alert-text">URGENT — {t.text}</span>
                <button className="mini-btn" onClick={() => toggleTodo(t.id)}>Done</button>
              </div>
            ))}
          </section>

          {/* radar grid */}
          <section className="panel">
            <div className="panel-row-header">
              <span className="panel-label">Life radar</span>
              <button className="mini-btn ghost" onClick={() => setAddingArea((v) => !v)}><Plus size={13} /> Area</button>
            </div>

            {addingArea && (
              <div className="add-area-form">
                <input className="text-input" placeholder="Area name (e.g. Finance)" value={newAreaName} onChange={(e) => setNewAreaName(e.target.value)} />
                <div className="icon-pick-row">
                  {ICON_KEYS.map((k) => (
                    <button key={k} className={`icon-pick ${newAreaIcon === k ? "icon-pick-active" : ""}`} onClick={() => setNewAreaIcon(k)}>
                      <IconFor name={k} size={15} />
                    </button>
                  ))}
                </div>
                <div className="row-gap">
                  <button className="mini-btn primary" onClick={addArea}><Check size={13} /> Add</button>
                  <button className="mini-btn ghost" onClick={() => setAddingArea(false)}><X size={13} /> Cancel</button>
                </div>
              </div>
            )}

            <div className="radar-grid">
              {areas.map((a) => {
                const days = daysSince(a.lastActivity) ?? daysSince(a.createdAt) ?? 0;
                const open = expandedArea === a.id;
                return (
                  <div className={`area-card ${open ? "area-card-open" : ""}`} key={a.id}>
                    <button className="area-card-main" onClick={() => setExpandedArea(open ? null : a.id)}>
                      <div className="gauge-wrap">
                        <VitalsGauge days={days} />
                        <IconFor name={a.icon} size={22} className="gauge-icon" style={{ color: decayColor(days) }} />
                      </div>
                      <div className="area-name">{a.name}</div>
                      <div className="area-status" style={{ color: decayColor(days) }}>{statusLabel(a.lastActivity ? days : null)}</div>
                      <div className="area-meta-row">
                        <span className="area-last"><Clock size={11} /> {humanDays(a.lastActivity)}</span>
                        {a.streak > 0 && <span className="area-streak"><Flame size={11} /> {a.streak}</span>}
                      </div>
                      {open ? <ChevronUp size={14} className="chev" /> : <ChevronDown size={14} className="chev" />}
                    </button>

                    {open && (
                      <div className="area-detail">
                        <div className="detail-field">
                          <label className="detail-label">This week's goal</label>
                          <input
                            className="text-input"
                            placeholder="What does winning this area look like this week?"
                            value={a.goal}
                            onChange={(e) => setGoal(a.id, e.target.value)}
                          />
                        </div>
                        <div className="row-gap">
                          <button className={`mini-btn ${a.goalDone ? "primary" : "ghost"}`} onClick={() => toggleGoalDone(a.id)}>
                            <Check size={13} /> {a.goalDone ? "Marked done" : "Mark goal done"}
                          </button>
                          <button className="mini-btn ghost" onClick={() => logActivity(a.id)}><Zap size={13} /> Log activity</button>
                        </div>
                        <div className="detail-field">
                          <label className="detail-label">Notes</label>
                          <textarea
                            className="text-area"
                            rows={2}
                            placeholder="Anything worth remembering about this area..."
                            value={a.notes}
                            onChange={(e) => setNotes(a.id, e.target.value)}
                          />
                        </div>
                        {a.custom && (
                          <button className="mini-btn danger" onClick={() => deleteArea(a.id)}><Trash2 size={13} /> Remove area</button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* suggestion */}
          {suggestion && (
            <section className="panel suggestion-panel">
              <div className="panel-row-header"><span className="panel-label">Up next</span></div>
              <div className="suggestion-text">
                <b>{suggestion.areaName}</b> {suggestion.days >= 6 ? `has been quiet for ${suggestion.days}d.` : "could use a nudge."} Maybe: {suggestion.text}
              </div>
              <div className="row-gap">
                <button className="mini-btn primary" onClick={addSuggestionToTodo}><Plus size={13} /> Add to to-do</button>
                <button className="mini-btn ghost" onClick={skipSuggestion}><Shuffle size={13} /> Skip</button>
              </div>
            </section>
          )}

          {/* todos */}
          <section className="panel">
            <div className="panel-row-header">
              <span className="panel-label"><ListChecks size={14} /> To-do</span>
              <span className="mono-stat">{state.todos.filter((t) => !t.done).length} open</span>
            </div>
            <div className="todo-add-row">
              <input
                className="text-input"
                placeholder="Add something to do..."
                value={newTodoText}
                onChange={(e) => setNewTodoText(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { addTodo(newTodoText, newTodoArea, newTodoUrgent); setNewTodoText(""); setNewTodoUrgent(false); } }}
              />
              <select className="select-input" value={newTodoArea} onChange={(e) => setNewTodoArea(e.target.value)}>
                <option value="">No area</option>
                {areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
              <button className={`mini-btn ${newTodoUrgent ? "danger" : "ghost"}`} onClick={() => setNewTodoUrgent((v) => !v)} title="Mark urgent">
                <AlertTriangle size={13} />
              </button>
              <button className="mini-btn primary" onClick={() => { addTodo(newTodoText, newTodoArea, newTodoUrgent); setNewTodoText(""); setNewTodoUrgent(false); }}>
                <Plus size={13} />
              </button>
            </div>
            {state.todos.length === 0 && <div className="calm-text">Nothing on the list. Add something above, or take a suggestion from Up Next.</div>}
            <div className="todo-list">
              {state.todos.map((t) => {
                const area = areas.find((a) => a.id === t.areaId);
                return (
                  <div className={`todo-row ${t.done ? "todo-done" : ""}`} key={t.id}>
                    <button className="checkbox" onClick={() => toggleTodo(t.id)}>{t.done && <Check size={12} />}</button>
                    <span className="todo-text">{t.text}</span>
                    {area && <span className="todo-tag">{area.name}</span>}
                    {t.urgent && !t.done && <AlertTriangle size={13} className="todo-urgent-icon" onClick={() => toggleUrgent(t.id)} />}
                    <button className="icon-btn" onClick={() => deleteTodo(t.id)}><Trash2 size={13} /></button>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}

      {tab === "monthly" && (
        <section className="panel">
          <div className="panel-row-header">
            <span className="panel-label">{monthLabel(currentMonthKey)}</span>
            {savedAudit && <span className="mono-stat">saved · score {savedAudit.overallScore}</span>}
          </div>
          <div className="month-scores">
            {monthScores.map((m) => (
              <div className="month-score-row" key={m.id}>
                <IconFor name={m.icon} size={15} style={{ color: decayColor((100 - m.score) / 100 * 14) }} />
                <span className="month-score-name">{m.name}</span>
                <Bar pct={m.score} color={decayColor((100 - m.score) / 100 * 14)} />
                <span className="mono-stat">{m.score}</span>
              </div>
            ))}
          </div>
          <div className="lowest-callout">
            Focus next month: {[...monthScores].sort((a, b) => a.score - b.score).slice(0, 2).map((m) => m.name).join(", ") || "—"}
          </div>
          <div className="detail-field">
            <label className="detail-label">Reflection — how did the month actually go?</label>
            <textarea className="text-area" rows={4} placeholder="Be honest with yourself here..." value={monthReflection} onChange={(e) => setMonthReflection(e.target.value)} />
          </div>
          <div className="row-gap">
            <button className="mini-btn primary" onClick={saveMonthlyAudit}><Check size={13} /> Save this month's audit</button>
            {saveFlash && <span className="saved-flash">saved.</span>}
          </div>

          {state.monthlyAudits.filter((m) => m.monthKey !== currentMonthKey).length > 0 && (
            <div className="past-audits">
              <div className="panel-label" style={{ marginTop: 18, marginBottom: 8 }}>Past audits</div>
              {state.monthlyAudits.filter((m) => m.monthKey !== currentMonthKey).map((m) => (
                <div className="past-audit-row" key={m.monthKey}>
                  <span className="mono-stat">{monthLabel(m.monthKey)}</span>
                  <Bar pct={m.overallScore} />
                  <span className="mono-stat">{m.overallScore}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <footer className="la-footer">
        {!confirmingReset ? (
          <button className="icon-btn faint" onClick={() => setConfirmingReset(true)}><Settings2 size={12} /> Reset all data</button>
        ) : (
          <span className="reset-confirm">
            Wipe everything? This can't be undone.
            <button className="mini-btn danger" onClick={resetAll}>Yes, reset</button>
            <button className="mini-btn ghost" onClick={() => setConfirmingReset(false)}>Cancel</button>
          </span>
        )}
      </footer>
    </div>
  );
}

// ---------- styles ----------

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500;600&display=swap');

.la-root {
  --bg: #0A0C10;
  --panel: #12151C;
  --panel-alt: #171B24;
  --border: #232833;
  --text: #E7E9EE;
  --text-dim: #8A93A6;
  --text-faint: #545D70;
  --accent: #FF8A3D;
  --accent-dim: rgba(255,138,61,0.14);
  --accent-line: rgba(255,138,61,0.4);
  --danger: #F2545B;
  --danger-dim: rgba(242,84,91,0.13);
  --font-display: 'Space Grotesk', sans-serif;
  --font-body: 'Inter', sans-serif;
  --font-mono: 'JetBrains Mono', monospace;

  background: radial-gradient(circle at 15% -10%, #171B24 0%, #0A0C10 55%);
  color: var(--text);
  font-family: var(--font-body);
  max-width: 640px;
  margin: 0 auto;
  padding: 20px 16px 40px;
  border-radius: 18px;
  box-sizing: border-box;
}
.la-root * { box-sizing: border-box; }
.la-loading { display: flex; align-items: center; justify-content: center; min-height: 240px; }
.loading-pulse { font-family: var(--font-mono); color: var(--text-dim); font-size: 13px; animation: pulseOpacity 1.4s ease-in-out infinite; }

.la-header { margin-bottom: 14px; }
.header-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
.eyebrow { font-family: var(--font-mono); font-size: 11px; letter-spacing: 0.14em; color: var(--accent); margin-bottom: 2px; }
.title { font-family: var(--font-display); font-size: 22px; font-weight: 700; margin: 0; letter-spacing: -0.01em; }
.score-block { text-align: right; flex-shrink: 0; }
.score-num { font-family: var(--font-display); font-size: 30px; font-weight: 700; line-height: 1; color: var(--accent); }
.score-label { font-family: var(--font-mono); font-size: 10px; color: var(--text-faint); letter-spacing: 0.06em; text-transform: uppercase; }

.quote-row { display: flex; align-items: center; gap: 8px; margin-top: 12px; padding: 10px 12px; background: var(--panel); border: 1px solid var(--border); border-radius: 10px; }
.quote-text { font-family: var(--font-mono); font-size: 12.5px; color: var(--text-dim); flex: 1; line-height: 1.5; }

.tabs { display: flex; gap: 6px; margin-bottom: 14px; }
.tab { display: flex; align-items: center; gap: 6px; font-family: var(--font-body); font-size: 12.5px; font-weight: 600; color: var(--text-faint); background: transparent; border: 1px solid var(--border); padding: 7px 12px; border-radius: 8px; cursor: pointer; transition: all 150ms ease; }
.tab:hover { color: var(--text-dim); }
.tab-active { color: var(--bg); background: var(--accent); border-color: var(--accent); }

.panel { background: var(--panel); border: 1px solid var(--border); border-radius: 14px; padding: 14px; margin-bottom: 12px; }
.panel-alert { border-color: rgba(242,84,91,0.35); }
.panel-row-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
.panel-label { font-family: var(--font-mono); font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: var(--text-dim); display: flex; align-items: center; gap: 6px; }
.alert-label { color: #F5989E; }
.mono-stat { font-family: var(--font-mono); font-size: 11px; color: var(--text-faint); }

.bar-track { height: 8px; border-radius: 5px; background: var(--panel-alt); border: 1px solid var(--border); overflow: hidden; }
.bar-fill { height: 100%; border-radius: 5px; transition: width 400ms ease; }

.calm-text { font-size: 12.5px; color: var(--text-faint); font-style: italic; }
.alert-row { display: flex; align-items: center; gap: 8px; padding: 7px 0; border-top: 1px solid var(--border); }
.alert-row:first-of-type { border-top: none; }
.alert-dot { width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0; }
.alert-text { flex: 1; font-size: 12.5px; color: var(--text-dim); }

.radar-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
@media (max-width: 460px) { .radar-grid { grid-template-columns: repeat(2, 1fr); } }
.area-card { grid-column: span 1; background: var(--panel-alt); border: 1px solid var(--border); border-radius: 12px; overflow: hidden; transition: border-color 150ms ease; }
.area-card-open { grid-column: 1 / -1; border-color: var(--accent-line); }
.area-card-main { width: 100%; background: transparent; border: none; padding: 12px 10px 10px; display: flex; flex-direction: column; align-items: center; gap: 3px; cursor: pointer; color: inherit; font-family: inherit; position: relative; }
.gauge-wrap { position: relative; width: 92px; height: 92px; display: flex; align-items: center; justify-content: center; }
.gauge-icon { position: absolute; }
.gauge-critical circle:nth-child(2) { animation: gaugePulse 1.6s ease-in-out infinite; }
.area-name { font-family: var(--font-display); font-size: 12.5px; font-weight: 600; text-align: center; margin-top: 2px; }
.area-status { font-family: var(--font-mono); font-size: 10px; letter-spacing: 0.04em; }
.area-meta-row { display: flex; gap: 10px; margin-top: 2px; }
.area-last, .area-streak { font-family: var(--font-mono); font-size: 10px; color: var(--text-faint); display: flex; align-items: center; gap: 3px; }
.area-streak { color: var(--accent); }
.chev { position: absolute; top: 8px; right: 8px; color: var(--text-faint); }

.area-detail { padding: 4px 14px 14px; border-top: 1px solid var(--border); display: flex; flex-direction: column; gap: 10px; }
.detail-field { display: flex; flex-direction: column; gap: 5px; }
.detail-label { font-family: var(--font-mono); font-size: 10.5px; color: var(--text-faint); text-transform: uppercase; letter-spacing: 0.05em; }

.text-input, .select-input, .text-area {
  background: var(--bg); border: 1px solid var(--border); color: var(--text); border-radius: 8px;
  padding: 8px 10px; font-family: var(--font-body); font-size: 12.5px; outline: none; width: 100%;
}
.text-input:focus, .select-input:focus, .text-area:focus { border-color: var(--accent-line); }
.text-area { resize: vertical; font-family: var(--font-body); }
.select-input { flex-shrink: 0; width: auto; max-width: 118px; }

.row-gap { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
.mini-btn {
  display: flex; align-items: center; gap: 5px; font-family: var(--font-body); font-size: 12px; font-weight: 600;
  padding: 7px 11px; border-radius: 8px; border: 1px solid var(--border); background: var(--panel-alt); color: var(--text-dim); cursor: pointer;
  transition: all 150ms ease; white-space: nowrap;
}
.mini-btn:hover { border-color: var(--accent-line); color: var(--text); }
.mini-btn.primary { background: var(--accent); border-color: var(--accent); color: #1A0E04; }
.mini-btn.primary:hover { filter: brightness(1.08); }
.mini-btn.ghost { background: transparent; }
.mini-btn.danger { background: var(--danger-dim); border-color: rgba(242,84,91,0.35); color: #F5989E; }

.icon-btn { background: transparent; border: none; color: var(--text-faint); cursor: pointer; padding: 4px; border-radius: 6px; display: flex; align-items: center; }
.icon-btn:hover { color: var(--text-dim); background: var(--panel-alt); }
.icon-btn.faint { font-family: var(--font-mono); font-size: 10.5px; gap: 5px; }

.add-area-form { display: flex; flex-direction: column; gap: 8px; padding: 10px; background: var(--panel-alt); border: 1px solid var(--border); border-radius: 10px; margin-bottom: 10px; }
.icon-pick-row { display: flex; flex-wrap: wrap; gap: 5px; }
.icon-pick { background: var(--bg); border: 1px solid var(--border); border-radius: 6px; padding: 6px; color: var(--text-faint); cursor: pointer; }
.icon-pick-active { border-color: var(--accent); color: var(--accent); }

.suggestion-panel { border-color: var(--accent-line); }
.suggestion-text { font-size: 13px; color: var(--text); line-height: 1.5; margin-bottom: 10px; }

.todo-add-row { display: flex; gap: 6px; margin-bottom: 10px; }
.todo-list { display: flex; flex-direction: column; gap: 2px; }
.todo-row { display: flex; align-items: center; gap: 8px; padding: 8px 2px; border-top: 1px solid var(--border); }
.todo-row:first-child { border-top: none; }
.todo-done .todo-text { text-decoration: line-through; color: var(--text-faint); }
.checkbox { width: 17px; height: 17px; border-radius: 5px; border: 1px solid var(--border); background: var(--panel-alt); display: flex; align-items: center; justify-content: center; color: var(--accent); cursor: pointer; flex-shrink: 0; }
.todo-text { flex: 1; font-size: 12.5px; }
.todo-tag { font-family: var(--font-mono); font-size: 9.5px; color: var(--text-faint); background: var(--panel-alt); border: 1px solid var(--border); padding: 2px 6px; border-radius: 5px; }
.todo-urgent-icon { color: var(--danger); cursor: pointer; flex-shrink: 0; }

.month-scores { display: flex; flex-direction: column; gap: 8px; margin-bottom: 12px; }
.month-score-row { display: grid; grid-template-columns: 16px 110px 1fr 26px; align-items: center; gap: 8px; }
.month-score-name { font-size: 12px; color: var(--text-dim); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.lowest-callout { font-size: 12px; color: var(--text-faint); font-style: italic; margin-bottom: 14px; }
.saved-flash { font-family: var(--font-mono); font-size: 11px; color: var(--accent); }
.past-audits { border-top: 1px solid var(--border); padding-top: 4px; }
.past-audit-row { display: grid; grid-template-columns: 90px 1fr 26px; align-items: center; gap: 8px; padding: 5px 0; }

.la-footer { display: flex; justify-content: center; margin-top: 6px; }
.reset-confirm { font-family: var(--font-mono); font-size: 10.5px; color: var(--text-faint); display: flex; align-items: center; gap: 8px; }

@keyframes gaugePulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.55; } }
@keyframes pulseOpacity { 0%, 100% { opacity: 0.5; } 50% { opacity: 1; } }
@media (prefers-reduced-motion: reduce) {
  .gauge-critical circle:nth-child(2) { animation: none; }
  .loading-pulse { animation: none; }
}
`;
