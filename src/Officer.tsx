import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, CheckCheck, ChevronRight, ClipboardList, Inbox, Layers, LocateFixed, MapPin, Pencil, RefreshCw, Search, ShieldCheck } from "lucide-react";
import { stages, type Issue } from "./data";
import { Category, Dialog, Mark, Status } from "./ui";
import MapLink from "./MapLink";
import { request, type useReports } from "./reportService";
import "./officer.css";

function Editor({issue, officerKey, close, saved}: {issue:Issue; officerKey:string; close:()=>void; saved:(issue:Issue)=>void}) {
  const [team, setTeam] = useState(issue.team);
  const [status, setStatus] = useState(issue.status);
  const [note, setNote] = useState(issue.officerNote || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return <Dialog title="Update report" close={() => { if (!busy) close(); }}>
    <p>{issue.id} · {issue.title}</p>
    <form onSubmit={async event => {
      event.preventDefault();
      if (busy) return;
      setBusy(true); setError("");
      try {
        const updated = await request<Issue>("/" + issue.id, {
          method:"PATCH", headers:{"Content-Type":"application/json", Authorization:"Bearer " + officerKey},
          body:JSON.stringify({team, status, officerNote:note, version:issue.version}),
        });
        saved(updated);
      } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
    }}>
      <label>Responsible team<input required maxLength={100} value={team} onChange={e => setTeam(e.target.value)}/></label>
      <label>Stage<select value={status} onChange={e => setStatus(e.target.value)}>{stages.map(stage => <option key={stage}>{stage}</option>)}</select></label>
      <label>Update for the citizen<textarea maxLength={1000} value={note} onChange={e => setNote(e.target.value)} placeholder="What has been done, or what happens next?"/></label>
      {error && <p role="alert">{error}</p>}
      <div className="formFoot"><button type="button" className="secondary" disabled={busy} onClick={close}>Cancel</button>
        <button className="primary" disabled={busy || !team.trim()}>{busy ? "Saving…" : "Save update"}</button></div>
    </form>
  </Dialog>;
}
export default function Officer({store}: {store: ReturnType<typeof useReports>}) {
  const [query, setQuery] = useState("");
  const [stage, setStage] = useState("");
  const [id, select] = useState("");
  const [editing, edit] = useState<Issue | null>(null);
  const [notice, setNotice] = useState("");
  const [officerKey, setKey] = useState("");
  const [access, setAccess] = useState<"checking"|"key"|"local"|"ready"|"error">("checking");
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let current = true;
    request<{officer:boolean; configured:boolean}>("/access", {headers:{Authorization:"Bearer " + officerKey}})
      .then(result => {
        if (!current) return;
        setAccess(result.officer ? "ready" : result.configured ? "key" : "local");
        setNotice(officerKey && !result.officer ? "The access key was not accepted." : "");
      }).catch(err => { if (current) { setNotice(err.message); setAccess("error"); } });
    return () => { current = false; };
  }, [officerKey, attempt]);
  const {issues, loaded, error} = store;
  const filtered = issues.filter(i => (!stage || i.status === stage) &&
    [i.id,i.title,i.category,i.team,i.area].join(" ").toLowerCase().includes(query.toLowerCase().trim()));
  const selected = filtered.find(i => id === i.id) ?? filtered[0];
  const metrics = [
    {label:"Total reports",count:issues.length, icon:ClipboardList},
    {label:"Awaiting review",count:issues.filter(i=>i.status==="Recorded").length,icon:Inbox},
    {label:"Being addressed",count:issues.filter(i=>["Assigned","In progress"].includes(i.status)).length,icon:Layers},
    {label:"Resolved",count:issues.filter(i=>i.status==="Verified resolved").length,icon:CheckCheck},
  ];
  return <div className="officer">
    <header><div className="bar"><a className="brand" href="/officer/"><Mark/>JanDrishti</a>
      <span className="officerRole"><ShieldCheck size={16}/> Officer portal</span>
      <a className="citizenReturn" href="/" target="_blank" rel="noopener noreferrer"><ArrowLeft size={15}/> Citizen portal</a></div></header>
    <main>
      <div className="edition"><span><i/> MUNICIPAL OPERATIONS</span><b/><span><MapPin size={13}/> NEW DELHI</span></div>
      <div className="officerTitle"><h1>Officer desk</h1>
      {access==="ready" && <span className="syncState"><i className={error ? "offline" : ""}/>{error ? "Connection interrupted" : loaded ? "Auto-updating" : "Connecting…"}</span>}</div>
      {access!=="ready" ? <section className="panel accessPanel">
        <ShieldCheck size={24}/><h2>Officer access</h2>
        {access==="checking" && <p role="status">Checking access…</p>}
        {access==="local" && <p>Open this desk on the server’s localhost, or configure an officer access key for remote access.</p>}
        {access==="key" && <form onSubmit={e => {e.preventDefault(); setKey(String(new FormData(e.currentTarget).get("key"))); retry(n=>n+1);}}>
          <label>Officer access key<input name="key" type="password" required autoComplete="current-password"/></label>
          <button className="primary">Enter officer desk <ArrowRight size={15}/></button></form>}
        {notice && <p role="alert">{notice}</p>}{access==="error" && <button className="secondary" onClick={()=>retry(n=>n+1)}>Retry</button>}
      </section> : <>
        <section className="officerStats" aria-label="Queue totals">{metrics.map(({label,count,icon:Icon}) =>
          <div key={label}><Icon size={19}/><strong>{loaded ? String(count).padStart(2,"0") : "—"}</strong><span>{label}</span></div>)}</section>
        {error && <div className="notice" role="alert">{error}<button className="textBtn" onClick={store.refresh}><RefreshCw size={15}/> Retry</button></div>}
        <div className="officerDesk">
          <section className="panel queue"><div className="panelHead"><h2>Report queue</h2><small>{filtered.length} reports</small></div>
            <div className="queueFilters"><label className="search"><Search size={16}/><input aria-label="Search report queue" placeholder="Search reports or teams" value={query} onChange={e=>setQuery(e.target.value)}/></label>
              <select aria-label="Filter queue by stage" value={stage} onChange={e=>setStage(e.target.value)}><option value="">All stages</option>{stages.map(s=><option key={s}>{s}</option>)}</select></div>
            <div className="queueRows">{filtered.map(issue=><button key={issue.id} className="queueRow" aria-pressed={selected?.id===issue.id} onClick={()=>{select(issue.id);setNotice(""); document.getElementById("case-detail")?.scrollIntoView({block:"nearest"});}}>
              <Category name={issue.category}/><span className="queueText"><small>{issue.id} · {issue.category}</small><strong>{issue.title}</strong><Status value={issue.status}/></span><ChevronRight size={15}/></button>)}</div>
            {!filtered.length && <div className="empty">{loaded ? "No matching reports." : error ? "Queue unavailable." : "Loading reports…"}</div>}
          </section>
          {selected && <section className="panel caseFile" id="case-detail" aria-label="Selected report">
            <div className="caseTop"><span className="caseId">{selected.id} {selected.sample && <small> / SAMPLE</small>}</span><Status value={selected.status}/></div>
            <h2>{selected.title}</h2>
            <div className="caseMeta"><Category name={selected.category}/>{selected.category}
              {selected.createdAt && <span> · {new Date(selected.createdAt).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}</span>}</div>
            <p>{selected.description}</p>
            {selected.photo && <img className="casePhoto" src={selected.photo} alt={"Evidence for " + selected.title}/>}
            <div className="caseLocation"><LocateFixed size={20}/><div><strong>{selected.location?.source==="gps" ? "Reported GPS location" : selected.area}</strong>
              {selected.location?.accuracy != null && <small>Device accuracy ±{Math.ceil(selected.location.accuracy)} m</small>}
              <MapLink {...selected}/></div></div>
            <dl><dt>Community impact</dt><dd>{selected.impact}</dd><dt>Responsible team</dt><dd>{selected.team}</dd>
              {selected.officerNote && <><dt>Update for the citizen</dt><dd>{selected.officerNote}</dd></>}</dl>
            <button className="primary" onClick={()=>edit(selected)}><Pencil size={15}/>Update report</button>
            <div className="saveNotice" role="status">{notice}</div>
          </section>}
        </div></>}
    </main>
    {editing && <Editor issue={editing} officerKey={officerKey} close={()=>edit(null)} saved={issue=>{store.remember(issue);edit(null);select(issue.id);setNotice("Update saved to citizen tracking.");}}/>}
  </div>;
}
