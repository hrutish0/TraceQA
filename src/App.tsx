import ThemeToggle from "./ThemeToggle";
import Dashboard from "./Dashboard";
import { dot, select } from "./controls";
import { useState, useEffect, type ReactNode } from "react";
import {
  LayoutDashboard,
  Columns3,
  Bug,
  FlaskConical,
  Rocket,
  Users,
  Layers,
  Plus,
  Download,
  Clock3,
  OctagonAlert,
  CheckCheck,
  X,
  Sparkles,
  Search,
  ArrowRight,
  ChevronDown,
  Paperclip,
} from "lucide-react";
import { createClient } from "@supabase/supabase-js";
import { Button as B } from "./components/ui/button";
import {
  blank,
  sample,
  levels,
  statuses,
  roles,
  results,
  type Bug as Ticket,
  type Data,
  type Suite,
} from "./model";
const url = import.meta.env.VITE_SUPABASE_URL,
  key = import.meta.env.VITE_SUPABASE_ANON_KEY;
const db = url && key ? createClient(url, key) : null;
const pages = [
    "Dashboard",
    "Kanban board",
    "All bugs",
    "Regression",
    "Release readiness",
    "Team",
  ],
  icons = [LayoutDashboard, Columns3, Bug, FlaskConical, Rocket, Users];
function dialog(title: string, close: () => void, body: ReactNode) {
  return (
    <div
      className="shade"
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
      }}
    >
      <section role="dialog" aria-modal="true" aria-label={title}>
        <header>
          <h2>{title}</h2>
          <B variant="ghost" autoFocus aria-label="Close" onClick={close}>
            <X />
          </B>
        </header>
        <div className="dialog-content">{body}</div>
      </section>
    </div>
  );
}
export default function App() {
  const [memberRole, setMemberRole] = useState("Tester");
  const [data, set] = useState<Data>(),
    [page, go] = useState(0),
    [role, setRole] = useState("Admin"),
    [email, setEmail] = useState(""),
    [members, setMembers] = useState<{ email: string; role: string }[]>([]),
    [rev, setRevision] = useState(0),
    [error, err] = useState(""),
    [busy, setBusy] = useState(false),
    [query, setQuery] = useState(""),
    [filter, setFilter] = useState("All severities"),
    [edit, setTicket] = useState<Ticket>(),
    [suite, setSuite] = useState<Suite>(),
    [req, setRequirements] = useState(""),
    [exports, setExports] = useState(false),
    [note, setNote] = useState("");
  async function load() {
    if (!db) {
      set(JSON.parse(localStorage.getItem("trace1") || "null") || sample());
      return;
    }
    const user = (await db.auth.getSession()).data.session?.user;
    if (!user) return;
    setEmail(user.email!);
    const { data: r } = await db.rpc("my_role");
    if (!r) return err("Ask the admin to add this account to the team.");
    setRole(r);
    setMembers((await db.from("members").select()).data || []);
    const { data: w, error } = await db.from("workspace").select().single();
    if (error) return err(error.message);
    setRevision(w.rev);
    set(w.body);
  }
  useEffect(() => {
    load().catch((e) => err(e.message));
  }, []);
  async function run(fn: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    err("");
    try {
      await fn();
    } catch (e) {
      err(String(e));
    } finally {
      setBusy(false);
    }
  }
  async function logout() {
    await db?.auth.signOut();
    location.reload();
  }
  if (!data)
    return (
      <main>
        <section className="login">
          <header>
            <h1>TraceQA</h1>
            <ThemeToggle />
          </header>
          {db && !email ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                run(async () => {
                  const { error } = await db.auth.signInWithPassword({
                    email: String(f.get("email")),
                    password: String(f.get("password")),
                  });
                  if (error) throw error.message;
                  await load();
                });
              }}
            >
              <input name="email" type="email" placeholder="Email" required />
              <input
                name="password"
                type="password"
                placeholder="Password"
                required
              />
              <B>Sign in</B>
            </form>
          ) : email ? (
            <B onClick={logout}>Sign out</B>
          ) : (
            "Loading workspace…"
          )}
          {error}
        </section>
      </main>
    );
  const { bugs, suites } = data,
    can = role !== "Developer",
    owners = [
      "Unassigned",
      ...(db
        ? members.map((m) => m.email)
        : ["Ava Shah", "Sam Lee", "Mia Chen"]),
    ];
  function save(next: Data) {
    run(async () => {
      if (db) {
        const { data: w, error } = await db
          .from("workspace")
          .update({ body: next })
          .eq("rev", rev)
          .select()
          .single();
        if (error)
          throw (
            "Save failed. Refresh to check for newer changes. " + error.message
          );
        setRevision(w.rev);
        set(w.body);
      } else {
        localStorage.setItem("trace1", JSON.stringify(next));
        set(next);
      }
      setTicket(undefined);
      setSuite(undefined);
    });
  }
  function commit(b: Ticket) {
    if (!b.title.trim()) return err("Enter a title first.");
    const old = bugs.find((x) => x.id === b.id),
      now = Date.now();
    const changes = old
      ? Object.keys(blank)
          .filter((k) => old[k as keyof Ticket] !== b[k as keyof Ticket])
          .map((k) =>
            ["status", "severity", "priority", "owner"].includes(k)
              ? k + " → " + b[k as keyof Ticket]
              : k,
          )
          .join(", ")
      : "Created";
    const item = {
      ...b,
      id: b.id || Math.max(0, ...bugs.map((x) => x.id)) + 1,
      created: b.created || now,
      closed: b.status === "Resolved" ? b.closed || now : 0,
      history: [
        new Date().toLocaleString() +
          " · " +
          role +
          " · " +
          (changes || "Saved"),
        ...b.history,
      ],
    };
    save({
      suites,
      bugs: old ? bugs.map((x) => (x === old ? item : x)) : [...bugs, item],
    });
  }
  function generate() {
    run(async () => {
      const issue = edit?.description || req;
      if (!issue.trim()) throw "Enter a description or requirements.";
      const res =
        !db || import.meta.env.DEV
          ? Response.json({ offline: true })
          : await fetch("/api/generate", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization:
                  "Bearer " +
                  (await db?.auth.getSession())?.data.session?.access_token,
              },
              body: JSON.stringify({ issue, file: edit?.file, tests: !!suite }),
            });
      if (!res.ok)
        throw "Generation failed. Check Gemini configuration and access.";
      const rows = await res.json();
      setNote(
        rows.offline
          ? "Template draft · AI unavailable. Screenshot was not analyzed."
          : "Gemini draft · Review before saving.",
      );
      if (edit)
        setTicket({
          ...edit,
          ...(rows.offline
            ? {
                title: issue.slice(0, 80),
                steps:
                  "1. Open the affected feature.\n2. Repeat the reported action.",
                actual: issue,
                expected: "Describe the intended behavior.",
              }
            : rows[0]),
        });
      if (suite)
        setSuite({
          ...suite,
          name: suite.name || issue.slice(0, 45),
          cases: (rows.offline
            ? issue
                .split("\n")
                .filter((x) => x.trim())
                .flatMap((x) => [
                  {
                    title: "Verify " + x,
                    steps: "Use valid inputs to perform: " + x,
                    expected: x,
                  },
                  {
                    title: "Validate required fields",
                    steps: "Attempt with missing required input: " + x,
                    expected: "Show validation and prevent invalid changes.",
                  },
                ])
            : rows
          ).map((c: any) => ({ ...c, result: "Untested" })),
        });
    });
  }
  const open = bugs.filter((b) => !b.closed),
    critical = open.filter((b) => b.severity === "Critical"),
    cases = suites.flatMap((s) => s.cases),
    passed = cases.filter((c) => c.result === "Passed").length,
    done = cases.filter((c) => c.result !== "Untested").length;
  const filtered = bugs
    .filter(
      (b) =>
        (filter === "All severities" || b.severity === filter) &&
        ("QA-" + b.id + " " + b.title + " " + b.owner)
          .toLowerCase()
          .includes(query.toLowerCase()),
    )
    .reverse()
    .sort((a, b) => b.created - a.created);
  function navigate(i: number) {
    go(i);
    setFilter("All severities");
    setQuery("");
    setNote("");
  }
  function ticket(b: Ticket) {
    setNote("");
    setTicket(b);
  }
  const tools = (
    <div className="flex gap-3 items-center">
      <Search />
      <input
        placeholder="Search tickets"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {select(
        filter,
        ["All severities", ...levels],
        setFilter,
        "Severity filter",
      )}
    </div>
  );
  return (
    <div className="shell">
      <aside>
        <strong>
          <span>
            <Layers />
          </span>
          TraceQA
        </strong>
        <small>WORKSPACE</small>
        {pages.map((p, i) => {
          const Icon = icons[i];
          return i === 5 && role !== "Admin" ? null : (
            <button
              key={p}
              className={page === i ? "active" : ""}
              onClick={() => navigate(i)}
            >
              <Icon />
              {p}
            </button>
          );
        })}
        <footer>
          <b>{email || "React demo"}</b>
          {db ? (
            <>
              <p>{role}</p>
              <B variant="outline" onClick={logout}>
                Sign out
              </B>
            </>
          ) : (
            select(
              role,
              roles,
              (r) => {
                setRole(r);
                navigate(0);
              },
              "Demo role",
            )
          )}
        </footer>
      </aside>
      <main>
        <header>
          <div>
            <h1>{pages[page]}</h1>
            <p>
              {
                [
                  "Track defects and testing progress across your release.",
                  "Drag tickets between stages or open one to update it.",
                  "Search, review and manage reported issues.",
                  "Build suites and record the latest test results.",
                  "Review release blockers and test coverage.",
                  "Manage workspace access.",
                ][page]
              }
            </p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <ThemeToggle />
            <B variant="outline" onClick={() => setExports(true)}>
              <Download />
              Export
              <ChevronDown />
            </B>
            {can &&
              (page === 3 ? (
                <B
                  onClick={() => {
                    setRequirements("");
                    setNote("");
                    setSuite({ name: "", cases: [] });
                  }}
                >
                  <Plus />
                  New suite
                </B>
              ) : (
                <B onClick={() => ticket(blank)}>
                  <Plus />
                  Report bug
                </B>
              ))}
          </div>
        </header>
        {page === 0 && (
          <Dashboard
            bugs={bugs}
            open={open}
            critical={critical}
            passed={passed}
            total={cases.length}
          />
        )}
        {(page === 0 || page === 2) && (
          <section className="tablebox">
            {page === 0 ? (
              <header>
                <h2>Recent bugs</h2>
                <B
                  variant="ghost"
                  className="text-indigo-600"
                  onClick={() => navigate(2)}
                >
                  View all <ArrowRight />
                </B>
              </header>
            ) : (
              tools
            )}
            <table>
              <thead>
                <tr>
                  {["ID", "Bug title", "Severity", "Status", "Assignee"].map(
                    (x) => (
                      <th key={x}>{x}</th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {filtered.slice(0, page ? undefined : 5).map((b) => (
                  <tr key={b.id} onClick={() => ticket(b)}>
                    <td>QA-{b.id}</td>
                    <td>
                      <button>{b.title}</button>
                    </td>
                    <td>
                      {dot(levels.indexOf(b.severity))}
                      {b.severity}
                    </td>
                    <td>
                      <mark className={"s" + statuses.indexOf(b.status)}>
                        {b.status}
                      </mark>
                    </td>
                    <td>{b.owner}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!filtered.length && <p>No tickets found.</p>}
          </section>
        )}

        {page === 1 && (
          <>
            {tools}
            <div className="board">
              {statuses.map((s, i) => (
                <article
                  key={s}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    const b = bugs.find(
                      (x) =>
                        x.id === Number(e.dataTransfer.getData("text/plain")),
                    );
                    if (b && b.status !== s) commit({ ...b, status: s });
                  }}
                >
                  <mark className={"s" + i}>{s}</mark>
                  {filtered
                    .filter((b) => b.status === s)
                    .map((b) => (
                      <button
                        key={b.id}
                        draggable
                        onDragStart={(e) =>
                          e.dataTransfer.setData("text/plain", String(b.id))
                        }
                        onClick={() => ticket(b)}
                      >
                        <p>
                          QA-{b.id} · {b.priority}
                        </p>
                        <b>{b.title}</b>
                        <p>
                          {dot(levels.indexOf(b.severity))}
                          {b.severity} · {b.owner}
                        </p>
                      </button>
                    ))}
                </article>
              ))}
            </div>
          </>
        )}
        {page === 3 &&
          (suites.length ? (
            suites.map((s, i) => (
              <section key={i}>
                <h2>
                  {s.name} ·{" "}
                  {s.cases.filter((c) => c.result === "Passed").length}/
                  {s.cases.length} passed
                </h2>
                {s.cases.map((c, j) => (
                  <header
                    key={j}
                    className="border-t border-slate-100 pt-4 mt-4"
                  >
                    <div>
                      <b>{c.title}</b>
                      <p className="whitespace-pre-wrap">{c.steps}</p>
                      <p>Expected · {c.expected}</p>
                    </div>
                    {can
                      ? select(
                          c.result,
                          results,
                          (result) => {
                            const next = structuredClone(suites);
                            next[i].cases[j].result = result;
                            save({ bugs, suites: next });
                          },
                          c.title,
                        )
                      : c.result}
                  </header>
                ))}
              </section>
            ))
          ) : (
            <section>No suites yet.</section>
          ))}
        {page === 4 && (
          <section>
            <h2>
              {cases.length && passed === cases.length && !critical.length
                ? "Ready for release"
                : "Release on hold"}
            </h2>
            <p>
              {done} of {cases.length} executed · {passed} passed ·{" "}
              {cases.length - done} untested
            </p>
            <progress
              className="w-full my-5"
              value={done}
              max={cases.length || 1}
            />
            <h2>{critical.length} unresolved critical defects</h2>
            {critical.map((b) => (
              <B key={b.id} variant="outline" onClick={() => ticket(b)}>
                QA-{b.id} · {b.title}
              </B>
            ))}
            <p>
              Requires a nonempty suite, all tests passing and no open critical
              defects.
            </p>
          </section>
        )}
        {page === 5 && role === "Admin" && (
          <section>
            {db ? (
              <>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const form = new FormData(e.currentTarget);
                    run(async () => {
                      const { error } = await db.from("members").upsert({
                        email: String(form.get("email")).toLowerCase(),
                        role: memberRole,
                      });
                      if (error) throw error.message;
                      location.reload();
                    });
                  }}
                >
                  <input
                    name="email"
                    type="email"
                    placeholder="Supabase user email"
                    required
                  />
                  {select(memberRole, roles, setMemberRole, "Member role")}
                  <B>Save member</B>
                </form>
                {members.map((m) => (
                  <p key={m.email}>
                    {m.email} · {m.role}
                  </p>
                ))}
              </>
            ) : (
              <p>
                Connect Supabase to manage members. Use the demo role menu to
                preview access.
              </p>
            )}
          </section>
        )}
        {edit &&
          dialog(
            edit.id ? "QA-" + edit.id : "Report bug",
            () => setTicket(undefined),
            <>
              {can && (
                <>
                  <label>
                    Describe the issue
                    <textarea
                      value={edit.description}
                      onChange={(e) =>
                        setTicket({ ...edit, description: e.target.value })
                      }
                    />
                  </label>
                  <label>
                    <Paperclip className="inline" /> Screenshot · PNG, JPEG or
                    WebP up to 1 MB
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        if (
                          f.size > 1000000 ||
                          !["image/png", "image/jpeg", "image/webp"].includes(
                            f.type,
                          )
                        )
                          return err("Choose a supported image under 1 MB.");
                        const reader = new FileReader();
                        reader.onload = () =>
                          setTicket(
                            (old) =>
                              old && { ...old, file: String(reader.result) },
                          );
                        reader.readAsDataURL(f);
                      }}
                    />
                  </label>
                  <B variant="outline" onClick={generate}>
                    <Sparkles />
                    Generate report
                  </B>
                  <p>
                    {note ||
                      "When configured, generation sends the description and image to Gemini."}
                  </p>
                </>
              )}
              {!can && <p>{edit.description}</p>}
              {edit.file && (
                <img className="max-h-52" src={edit.file} alt="Evidence" />
              )}
              {(["title", "steps", "expected", "actual"] as const).map(
                (k, i) => (
                  <label key={k}>
                    {
                      [
                        "Title",
                        "Steps to reproduce",
                        "Expected result",
                        "Actual result",
                      ][i]
                    }
                    <textarea
                      rows={i ? 2 : 1}
                      disabled={!can}
                      value={edit[k]}
                      onChange={(e) =>
                        setTicket({ ...edit, [k]: e.target.value })
                      }
                    />
                  </label>
                ),
              )}
              <div className="grid grid-cols-2 gap-3">
                <label>
                  Status
                  {select(
                    edit.status,
                    statuses,
                    (status) => setTicket({ ...edit, status }),
                    "Status",
                  )}
                </label>
                {(["severity", "priority", "owner"] as const).map((k, i) => (
                  <fieldset key={k} disabled={!can}>
                    <label>
                      {["Severity", "Priority", "Assignee"][i]}
                      {select(
                        edit[k],
                        [
                          levels,
                          ["P0", "P1", "P2", "P3"],
                          Array.from(new Set([...owners, edit.owner])),
                        ][i],
                        (v) => setTicket({ ...edit, [k]: v }),
                        ["Severity", "Priority", "Assignee"][i],
                      )}
                    </label>
                  </fieldset>
                ))}
              </div>
              <B onClick={() => commit(edit)}>Save ticket</B>
              {!!edit.id && (
                <>
                  <h2>Activity history</h2>
                  {edit.history.map((h, i) => (
                    <p key={i}>{h}</p>
                  ))}
                </>
              )}
            </>,
          )}
        {suite &&
          dialog(
            "New regression suite",
            () => setSuite(undefined),
            <>
              <input
                placeholder="Suite name"
                value={suite.name}
                onChange={(e) => setSuite({ ...suite, name: e.target.value })}
              />
              <textarea
                placeholder="Feature requirements"
                value={req}
                onChange={(e) => setRequirements(e.target.value)}
              />
              <B variant="outline" onClick={generate}>
                <Sparkles />
                Generate test cases
              </B>
              <p>
                {note ||
                  "Generation replaces draft cases and sends requirements to Gemini when configured."}
              </p>
              {suite.cases.map((c, i) => (
                <article key={i}>
                  {(["title", "steps", "expected"] as const).map((k) => (
                    <textarea
                      key={k}
                      placeholder={k}
                      value={c[k]}
                      onChange={(e) => {
                        const copy = structuredClone(suite);
                        copy.cases[i][k] = e.target.value;
                        setSuite(copy);
                      }}
                    />
                  ))}
                  <B
                    variant="ghost"
                    onClick={() =>
                      setSuite({
                        ...suite,
                        cases: suite.cases.filter((_, j) => i !== j),
                      })
                    }
                  >
                    Remove case
                  </B>
                </article>
              ))}
              <header>
                <B
                  variant="outline"
                  onClick={() =>
                    setSuite({
                      ...suite,
                      cases: [
                        ...suite.cases,
                        {
                          title: "",
                          expected: "",
                          steps: "",
                          result: "Untested",
                        },
                      ],
                    })
                  }
                >
                  Add case
                </B>
                <B
                  onClick={() =>
                    suite.name.trim() &&
                    suite.cases.length &&
                    suite.cases.every((c) => c.title.trim())
                      ? save({ bugs, suites: [suite, ...suites] })
                      : err("Enter a suite name and at least one named case.")
                  }
                >
                  Save suite
                </B>
              </header>
            </>,
          )}
        {exports &&
          dialog(
            "Export testing report",
            () => setExports(false),
            <header>
              {["PDF", "Excel"].map((x, i) => (
                <B
                  key={x}
                  onClick={() =>
                    run(async () => {
                      await (await import("./export")).report(data, !i);
                      setExports(false);
                    })
                  }
                >
                  <Download />
                  {x}
                </B>
              ))}
            </header>,
          )}
        {error && (
          <button className="toast" onClick={() => err("")}>
            {error} ×
          </button>
        )}
        {busy && <div className="shade text-white">Working…</div>}
      </main>
    </div>
  );
}
