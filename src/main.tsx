import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowRight,
  ArrowUpRight,
  MapPin,
  Camera,
  BookOpen,
  Compass,
  Layers,
  CheckCheck,
  Activity,
  Search,
  Sparkles,
  Check,
  UsersRound,
  ClipboardList,
  Phone,
} from "lucide-react";
import { samples, stages, areas, type Issue, type ReportDraft } from "./data";
import { CityMap, Dialog, Mark, Row, Status } from "./ui";
import Report from "./Report";
import CallAgent from "./CallAgent";
import Landing, { ProfileForm, usePhotoUrl } from "./Landing";
import Services from "./Services";
import Leaderboard from "./Leaderboard";
import "./officer.css";
import MapLink from "./MapLink";
import { request, useReports } from "./reportService";
import "./style.css";
const pages = ["Overview", "Community", "Services", "My reports", "Call agent"];
const current = () =>
  pages.find(
    (x) => x.toLowerCase().replace(" ", "-") === location.hash.slice(1),
  ) ?? "Overview";
function App() {
  const [page, Page] = useState(current),
    [modal, M] = useState(""),
    [opened, Sel] = useState<Issue | null>(null),
    [mineIds, setMineIds] = useState<string[]>(() => JSON.parse(sessionStorage.getItem("jd-mine") || "[]")),
    [supported, Support] = useState<string[]>([]),
    [name, Name] = useState(""),
    [photo, setPhoto] = useState<File | null>(null),
    [query, Q] = useState(""),
    [filter, F] = useState("All statuses"),
    [place, Place] = useState("All areas"),
    [topic, Topic] = useState("");
  const avatar = usePhotoUrl(photo);
  const store = useReports(!!name);
  const issues = store.issues;
  const mine = issues.filter(issue => mineIds.includes(issue.id));
  const selected = issues.find(issue => issue.id === opened?.id) ?? opened;
  async function submit(draft: ReportDraft, requestId: string) {
    const issue = await request<Issue>("", {
      method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({...draft, requestId}),
    });
    store.remember(issue);
    setMineIds(previous => {
      const next = Array.from(new Set([...previous,issue.id]));
      sessionStorage.setItem("jd-mine",JSON.stringify(next));
      return next;
    });
    return issue;
  }
  useEffect(() => {
    const change = () => {
      Page(current());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  useEffect(() => {
    document.title = "JanDrishti · " + (name ? page : "Welcome");
  }, [page, name]);
  function nav(p: string) {
    location.hash = p.toLowerCase().replace(" ", "-");
    M("");
    Sel(null);
  }
  function report() {
    M("report");
  }
  const open = (i: Issue) => {
    M("");
    Sel(i);
  };
  const visible = issues.filter(
    (i) =>
      (filter === "All statuses" || filter === i.status) &&
      (place === "All areas" || place === i.area) &&
      (i.title + " " + i.category + " " + i.area)
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const links = (
    <>
      {pages.map((p) => (
        <a
          key={p}
          href={"#" + p.toLowerCase().replace(" ", "-")}
          aria-current={page === p ? "page" : undefined}
        >
          {p}
        </a>
      ))}
    </>
  );
  if (!name)
    return (
      <Landing
        finish={(username, picture) => {
          Name(username);
          setPhoto(picture);
          nav("Overview");
          Page("Overview");
          window.scrollTo(0, 0);
        }}
      />
    );
  return (
    <>
      <a
        href="#main"
        className="skip"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("main")?.focus();
        }}
      >
        Skip to content
      </a>
      <header>
        <div className="bar">
          <a className="brand" href="#overview">
            <Mark />
            JanDrishti
          </a>
          <nav aria-label="Citizen navigation">{links}</nav>
          <div className="topActions">
            <button className="signOut" onClick={() => {sessionStorage.removeItem("jd-mine");location.replace(location.pathname + location.search);}}>Sign out</button>
            <button
              className="profile"
              aria-label="Demo profile"
              onClick={() => {
                M("entry");
              }}
            >
              {avatar ? <img src={avatar} alt="" /> : name[0].toUpperCase()}
            </button>
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1}>
        <div className="edition">
          <span>
            <i /> CIVIC FIELD DESK
          </span>
          <b />
          <span>
            <MapPin size={13} /> NEW DELHI EDITION
          </span>
        </div>
        {store.error && <div className="notice" role="alert">{store.error}<button className="textBtn" onClick={store.refresh}>Retry</button></div>}
        {page === "Call agent" ? (
          <CallAgent issues={issues} save={async (draft,requestId) => (await submit(draft,requestId)).id} support={(id) => Support(previous => previous.includes(id) ? previous : [...previous, id])} />
        ) : page === "Services" ? (
          <Services />
        ) : page === "Overview" ? (
          <>
            <section className="hero">
              <div className="heroCopy">
                <span className="eyeline">CITIZEN OVERVIEW</span>
                <h1>
                  Your city,
                  <br />
                  <em>in focus.</em>
                </h1>
                <p>
                  Spot a civic issue, document it, and follow what happens next
                  in your neighbourhood.
                </p>
                <div className="actions">
                  <button className="primary" onClick={report}>
                    <Camera size={19} />
                    Report an issue
                    <ArrowRight size={16} />
                  </button>
                  <button
                    className="secondary"
                    onClick={() => nav("Community")}
                  >
                    <Compass size={18} />
                    Explore issues
                  </button>
                </div>
              </div>
              <figure>
                <img
                  src="/art/new-delhi.jpg"
                  alt="An illustration of India Gate on a tree-lined avenue in New Delhi"
                />
                <figcaption>
                  <span>
                    <MapPin size={13} /> India Gate, New Delhi
                  </span>
                  <span>FIELD ILLUSTRATION</span>
                </figcaption>
              </figure>
            </section>
            <div className="pulse">
              <div className="pulseTitle">
                <Activity size={18} />
                <span>JanDrishti</span>
                <small>Report register</small>
              </div>
              {[
                [ClipboardList, issues.length, "issues recorded"],
                [
                  Layers,
                  issues.filter((i) =>
                    ["Assigned", "In progress"].includes(i.status),
                  ).length,
                  "being addressed",
                ],
                [CheckCheck, issues.filter(i => i.status === "Verified resolved").length, "verified resolved"],
              ].map(([Icon, n, s]) => {
                const I = Icon as typeof Layers;
                return (
                  <div className="metric" key={String(s)}>
                    <I size={18} />
                    <strong>{String(n).padStart(2, "0")}</strong>
                    <span>{String(s)}</span>
                  </div>
                );
              })}
            </div>
            <section className="deskGrid">
              <div className="panel">
                <div className="panelHead">
                  <div>
                    <span className="kicker">COMMUNITY LOG</span>
                    <h2>Recent issues</h2>
                  </div>
                  <button className="textBtn" onClick={() => nav("Community")}>
                    View all <ArrowRight size={15} />
                  </button>
                </div>
                {issues.slice(0, 3).map((i) => (
                  <Row key={i.id} issue={i} onOpen={open} />
                ))}
              </div>
              <div className="panel mapPanel">
                <div className="panelHead">
                  <div>
                    <span className="kicker">AREA EXPLORER</span>
                    <h2>Neighbourhood map</h2>
                  </div>
                  <button
                    className="square"
                    aria-label="Explore larger map"
                    onClick={() => nav("Community")}
                  >
                    <ArrowUpRight size={18} />
                  </button>
                </div>
                <CityMap issues={issues} onOpen={open} />
              </div>
            </section>
          </>
        ) : (
          <>
            <div className="pageHeading">
              <span className="kicker">CITIZEN WORKSPACE</span>
              <h1>
                {page === "Community" ? "Community issues" : "My reports"}
              </h1>
              <p>
                {page === "Community"
                  ? "Explore New Delhi neighbourhoods or find a local issue in the community log."
                  : "Follow the issues you record or support during this visit."}
              </p>
            </div>
            {page === "My reports" ? (
              <section className="panel">
                <div className="panelHead">
                  <h2>Your activity</h2>
                  <button className="primary" onClick={report}>
                    <Camera size={16} />
                    Report an issue
                  </button>
                </div>
                {issues
                  .filter((i) => mine.includes(i) || supported.includes(i.id))
                  .map((i) => (
                    <Row key={i.id} issue={i} onOpen={open} />
                  ))}
                {!mine.length && !supported.length && (
                  <div className="empty">
                    <BookOpen />
                    <h3>Your field log starts here.</h3>
                    <p>
                      Create a demo report or support a nearby issue to track it
                      here.
                    </p>
                    <button
                      className="textBtn"
                      onClick={() => nav("Community")}
                    >
                      Browse community issues <ArrowRight size={15} />
                    </button>
                  </div>
                )}
              </section>
            ) : (
              <>
                <CityMap issues={visible} large onOpen={open} />
                <div className="filters">
                  <label className="search">
                    <Search size={17} />
                    <input
                      aria-label="Search issues"
                      placeholder="Search issues or neighbourhoods"
                      value={query}
                      onChange={(e) => Q(e.target.value)}
                    />
                  </label>
                  <select
                    aria-label="Filter by neighbourhood"
                    value={place}
                    onChange={(e) => Place(e.target.value)}
                  >
                    {["All areas", ...areas].map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                  <select
                    aria-label="Filter by status"
                    value={filter}
                    onChange={(e) => F(e.target.value)}
                  >
                    {["All statuses", ...stages].map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </div>
                <section className="panel">
                  <div className="panelHead">
                    <h2>Issue log</h2>
                    <small>{visible.length} records</small>
                  </div>
                  {visible.map((i) => (
                    <Row key={i.id} issue={i} onOpen={open} />
                  ))}
                  {!visible.length && (
                    <div className="empty">
                      <p>No matching records.</p>
                      <button
                        className="textBtn"
                        onClick={() => {
                          Q("");
                          F("All statuses");
                          Place("All areas");
                        }}
                      >
                        Clear filters
                      </button>
                    </div>
                  )}
                </section>
                <Leaderboard mine={mine} name={name} />
              </>
            )}
          </>
        )}
        <div className="help">
          <div>
            <Sparkles size={22} />
            <span>
              <strong>Need a hand reporting?</strong>
              <small>Try a guided conversation with the civic assistant.</small>
            </span>
          </div>
          <button
            className="textBtn"
            onClick={() => {
              Topic("");
              M("assistant");
            }}
          >
            Meet the assistant <ArrowRight size={16} />
          </button>
        </div>
      </main>
      {page !== "Call agent" && <button className="callLauncher primary" onClick={() => nav("Call agent")} aria-label="Call JanDrishti · जनदृष्टि से बात करें"><Phone size={21} /><span>बात करें · Call</span></button>}
      <footer>
        <a className="textBtn" href="/officer/" target="_blank" rel="noopener noreferrer">Officer portal <ArrowUpRight size={14}/></a>
        <div>
          <Mark />
          <b>JanDrishti</b>
        </div>
        <span>
          Independent civic technology prototype. Not an official government
          service.
        </span>
        <small>
          <i />{" "}
          {page === "Services" ? "Government records" : "Shared report register"}
        </small>
      </footer>
      {modal === "entry" && (
        <Dialog title="Demo profile" close={() => M("")}>
          <ProfileForm
            initialName={name}
            initialPhoto={photo}
            submitLabel="Save profile"
            onSave={(username, picture) => {
              Name(username);
              setPhoto(picture);
              M("");
            }}
          />
        </Dialog>
      )}
      {modal === "report" && (
        <Report
          close={() => M("")}
          join={() => open(issues.find(i => i.id === samples[0].id) ?? samples[0])}
          save={async (draft,requestId) => {
            const issue = await submit(draft,requestId);
            nav("My reports");
            open(issue);
          }}
        />
      )}
      {selected && (
        <Dialog title={selected.title} close={() => Sel(null)}>
          <div className="detailMeta">
            <span>
              {selected.id} · {selected.area}
            </span>
            <Status value={selected.status} />
          </div>
          {selected.photo && (
            <img
              className="evidence"
              src={selected.photo}
              alt={selected.title}
            />
          )}
          <MapLink {...selected}/>
          <p>{selected.description}</p>
          <aside>
            <strong>Community impact</strong>
            <p>{selected.impact}</p>
            <small>Responsible team · {selected.team}</small>
          </aside>
          {selected.officerNote && <aside><strong>Officer update</strong><p>{selected.officerNote}</p></aside>}
          <h3>Issue timeline</h3>
          <ol className="timeline">
            {stages.map((s, n) => (
              <li
                className={n <= stages.indexOf(selected.status) ? "done" : ""}
                key={s}
              >
                {n <= stages.indexOf(selected.status) ? (
                  <Check size={13} />
                ) : (
                  <i />
                )}
                {s}
                {s === selected.status ? " · current stage" : ""}
              </li>
            ))}
          </ol>
          <div className="detailMeta">
            <small>
              {selected.supporters + Number(supported.includes(selected.id))}{" "}
              community supporters
            </small>
            {!mine.includes(selected) && (
              <button
                className="secondary"
                onClick={() =>
                  Support(
                    supported.includes(selected.id)
                      ? supported.filter((id) => id !== selected.id)
                      : [...supported, selected.id],
                  )
                }
              >
                <UsersRound size={15} />
                {supported.includes(selected.id)
                  ? "Withdraw support"
                  : "Support in demo"}
              </button>
            )}
          </div>
          <small>
            {selected.sample ? "Illustrative sample record" : "Recorded in the JanDrishti officer queue"}
          </small>
        </Dialog>
      )}
      {modal === "assistant" && (
        <Dialog title="Civic assistant" close={() => M("")}>
          <div className="notice">
            <Sparkles size={16} />
            Scripted conversation preview
          </div>
          <p>What would you like help with?</p>
          <div className="actions">
            {["Reporting an issue", "Tracking progress"].map((t) => (
              <button key={t} className="secondary" onClick={() => Topic(t)}>
                {t}
              </button>
            ))}
          </div>
          {topic && (
            <aside aria-live="polite">
              <strong>{topic}</strong>
              <p>
                {topic.startsWith("Reporting")
                  ? "Start with a clear photo. You can try the sample, edit the suggested details, then review everything before submitting your report."
                  : "Open My reports to find issues you created or supported. Select one to see its team and progress through verification."}
              </p>
              <button
                className="textBtn"
                onClick={() =>
                  topic.startsWith("Reporting") ? report() : nav("My reports")
                }
              >
                {topic.startsWith("Reporting")
                  ? "Start report preview"
                  : "Open my reports"}
                <ArrowRight size={15} />
              </button>
            </aside>
          )}
        </Dialog>
      )}
    </>
  );
}
if (location.hash === "#officer") location.replace("/officer/");
else createRoot(document.getElementById("root")!).render(<App />);
