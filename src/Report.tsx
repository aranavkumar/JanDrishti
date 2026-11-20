import { newSubmissionId } from "./reportService";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Camera,
  Check,
  ImagePlus,
  MapPin,
  Sparkles,
  LoaderCircle,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import { areas, categories, samples, type ReportDraft } from "./data";
import { Dialog } from "./ui";
import MapLink from "./MapLink";
import { draftPhoto, photoCanvas } from "./reportDraft";
import { checkImageQuality } from "./imageQuality";
import { qualityLabels, type QualityResult } from "./quality";
export default function Report({
  close,
  save,
  join,
}: {
  close: () => void;
  save: (d: ReportDraft, requestId:string) => Promise<void>;
  join: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const requestId = useRef("");
  const [step, S] = useState(0),
    [photo, P] = useState(""),
    [error, E] = useState(""),
    [title, T] = useState(""),
    [desc, D] = useState(""),
    [category, C] = useState(""),
    [area, A] = useState(""),
    [impact, I] = useState("Difficult to cross on foot.");
  const [locationMode, setLocationMode] = useState<"manual" | "gps" | null>(null);
  const [locationState, setLocationState] = useState<"idle" | "locating" | "ready" | "error">("idle");
  const [locationError, setLocationError] = useState("");
  const [gps, setGps] = useState<{ latitude: number; longitude: number; accuracy: number } | null>(null);
  const locationRequest = useRef(0);
  useEffect(() => () => { locationRequest.current++; }, []);
  const locationReady = locationMode === "manual" ? !!area.trim() : locationMode === "gps" && locationState === "ready" && !!gps;

  function chooseLocation(mode: "manual" | "gps") {
    locationRequest.current++;
    setLocationMode(mode);
    setLocationState("idle");
    setLocationError("");
    setGps(null);
    A("");
  }

  function locate() {
    const request = ++locationRequest.current;
    setLocationError("");
    setGps(null);
    A("");
    if (!window.isSecureContext || !navigator.geolocation) {
      setLocationState("error");
      setLocationError("GPS is unavailable here. Open this page over HTTPS or enter the issue location manually.");
      return;
    }
    setLocationState("locating");
    navigator.geolocation.getCurrentPosition((position) => {
      if (request !== locationRequest.current) return;
      const { latitude, longitude, accuracy } = position.coords;
      setGps({ latitude, longitude, accuracy });
      A("GPS pin");
      setLocationState("ready");
    }, (failure) => {
      if (request !== locationRequest.current) return;
      setLocationState("error");
      setLocationError(failure.code === 1
        ? "Location permission was denied. Allow location access in your browser and try again, or enter the location manually."
        : failure.code === 3
          ? "Finding your location timed out. Try again or enter the location manually."
          : "Your device could not find your location. Try again or enter the location manually.");
    }, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
  }
  const [quality, setQuality] = useState<QualityResult | null>(null);
  const [checking, setChecking] = useState(false);
  const [sampleSelection, setSampleSelection] = useState(0);
  const isSample = photo === "/art/road.jpg";
  const evidenceReady = !!photo && !error && !checking && quality?.accepted === true;
  useEffect(() => {
    if (!photo) return;
    let cancelled = false;
    let presentationTimer: number;
    const presentation = new Promise<void>((resolve) => {
      presentationTimer = window.setTimeout(resolve, 5000);
    });
    Promise.all([checkImageQuality(photo), presentation]).then(([result]) => {
      if (!cancelled) { setQuality(result); setChecking(false); }
    }).catch(() => {
      if (!cancelled) {
        E("We could not read or check this image. Upload a fresh JPG, PNG or WebP photo.");
        setChecking(false);
      }
    });
    return () => { cancelled = true; window.clearTimeout(presentationTimer); };
  }, [photo, sampleSelection]);
  useEffect(
    () => () => {
      if (photo.startsWith("blob:")) URL.revokeObjectURL(photo);
    },
    [photo],
  );
  const [draftState, setDraftState] = useState<"idle" | "loading" | "ready" | "unclear" | "failed">("idle");
  const pendingDraft = useRef<AbortController | null>(null);
  useEffect(() => () => pendingDraft.current?.abort(), []);

  function resetDraft() {
    pendingDraft.current?.abort();
    setDraftState("idle");
    T(""); C(""); D("");
  }

  async function startDraft() {
    if (isSample) {
      T("Damaged road surface"); C("Roads"); D("A patch of broken asphalt needs inspection.");
      setDraftState("ready");
      return;
    }
    const controller = new AbortController();
    pendingDraft.current = controller;
    setDraftState("loading");
    try {
      const draft = await draftPhoto(photo, controller.signal);
      if (controller.signal.aborted) return;
      if (draft) {
        T(draft.title); C(draft.category); D(draft.description);
      }
      setDraftState(draft ? "ready" : "unclear");
    } catch {
      if (!controller.signal.aborted) setDraftState("failed");
    }
  }
  const steps = ["Evidence", "Details", "Location & impact", "Review"];
  return (
    <Dialog title={steps[step]} close={() => { if (!saving) close(); }}>
      <p className="sub">Report preview · Step {step + 1} of 4</p>
      <div className="progress">
        {steps.map((s, n) => (
          <i key={s} className={n <= step ? "on" : ""} />
        ))}
      </div>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (saving || !evidenceReady) return;
          if (step === 1 && (draftState === "loading" || !category || !title.trim() || !desc.trim())) return;
          if (step === 2 && (!locationReady || !impact.trim())) return;
          if (step === 0 && draftState === "idle") void startDraft();
          if (step < 3) S(step + 1);
          else {
            setSaving(true); setSaveError("");
            try {
              requestId.current ||= newSubmissionId();
              await save({
                title: title.trim(),
                description: desc.trim(),
                area: area.trim(),
                location: locationMode === "gps" && gps ? { ...gps, source: "gps" } : { source: "manual" },
                impact: impact.trim(),
                category,
                photo: photo.startsWith("blob:") ? (await photoCanvas(photo)).toDataURL("image/jpeg", 0.85) : photo,
              }, requestId.current);
            } catch (err) { setSaveError((err as Error).message); }
            finally { setSaving(false); }
          }
        }}
      >
        {step === 0 && (
          <>
            <p>
              Upload a clear photo of the issue and its surroundings. We check
              image quality automatically before you continue.
            </p>
            {photo && (
              <img
                className="evidence"
                src={photo}
                alt="Selected civic issue evidence preview"
              />
            )}
            <div className="actions">
              <button
                type="button"
                className="secondary"
                onClick={() => {
                  resetDraft();
                  P("/art/road.jpg");
                  E("");
                  setQuality(null);
                  setChecking(true);
                  setSampleSelection((selection) => selection + 1);
                }}
              >
                <Camera size={17} />
                Use sample photo
              </button>
              <label className="upload">
                <ImagePlus size={17} />
                Choose image
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (f) {
                      resetDraft();
                      P("");
                      setQuality(null);
                      setChecking(false);
                      if (
                        !["image/jpeg", "image/png", "image/webp"].includes(
                          f.type,
                        ) ||
                        f.size > 12000000
                      ) {
                        E("Choose a JPG, PNG or WebP image under 12 MB.");
                        return;
                      }
                      P(URL.createObjectURL(f));
                      E("");
                      setChecking(true);
                    }
                  }}
                />
              </label>
            </div>
            <div aria-live="polite" aria-atomic="true" aria-busy={checking}>
              {checking && <section className="qualityAgent" aria-label="Image Quality Agent evaluation">
                <div className="qualityAgentHeading"><LoaderCircle className="qualitySpinner" size={20} /><strong>Image Quality Agent</strong></div>
                <p>Evaluating your photo…</p>
                <ol className="qualityAgentSteps">
                  {["Sharpness (blur)", "Lighting", "Exposure / glare estimate", "Illumination balance", "Resolution"].map((label, index) => <li key={label} style={{ animationDelay: `${index * 900}ms` }}><span>{index + 1}</span>{label}</li>)}
                </ol>
                <small>Demo agent · on-device image processing</small>
              </section>}
              {isSample && <div className="notice"><Camera size={18} /> Demo sample · evaluated with the same checks as your uploads.</div>}
              {quality && <div className={`qualityResult ${quality.accepted ? "qualityAccepted" : "qualityRejected"}`}>
                <p className="qualityAgentCaption">Image Quality Agent · Evaluation complete</p>
                <strong>{quality.accepted ? <ShieldCheck size={18} /> : <TriangleAlert size={18} />}{quality.accepted ? "Photo passed the quality check" : "Please retake this photo"}</strong>
                <p className="qualityExplanation">All 5 checks evaluated. Higher scores are better; each check needs at least 60/100 to pass. Scores are heuristic estimates.</p>
                <div className="qualityMetrics" aria-label="Photo quality evaluation">
                  {quality.metrics.map((metric) => <div className={`qualityMetric ${metric.passed ? "metricPassed" : "metricFailed"}`} key={metric.code}>
                    <div className="qualityMetricHeading">
                      <span className="qualityMetricName">{qualityLabels[metric.code]}</span>
                      <span className="qualityMetricScore">{metric.score}<span>/100</span></span>
                      <span className="qualityMetricStatus">{metric.passed ? <Check size={13} /> : <TriangleAlert size={13} />}{metric.passed ? "Passed" : "Failed"}</span>
                    </div>
                    <div className="qualityMetricTrack" aria-hidden="true"><span style={{ width: `${metric.score}%` }} /></div>
                    <p className="qualityMeasurement">{metric.measurement}</p>
                    <details><summary>Evaluation criteria</summary><p>{metric.requirement}</p></details>
                  </div>)}
                </div>
                {quality.accepted ? <p>No major quality problems detected. Check that the civic issue is clearly visible.</p> : <ul>{quality.issues.map((issue) => <li key={issue.code}><b>{qualityLabels[issue.code]}:</b> {issue.advice}</li>)}</ul>}
                {!quality.accepted && <p>This photo cannot be used. Choose a fresh image to continue.</p>}
              </div>}
            </div>
            <small>
              Quality checks run on your device. For your own upload, choosing Continue sends a resized copy to the Diagnosis Agent to draft the issue details.
            </small>
            {error && <p role="alert">{error}</p>}
          </>
        )}
        {step === 1 && (
          <>
            <div className="notice" role="status">
              <Sparkles size={17} />
              {isSample ? "Sample report details. Edit them to match the photo."
                : draftState === "loading" ? "Diagnosis Agent is reviewing your photo…"
                : draftState === "ready" ? "Diagnosis Agent drafted these details. Review and edit them before continuing."
                : draftState === "unclear" ? "No clear civic issue was identified. Describe what you observed or choose another photo."
                : "Diagnosis Agent could not draft this report. Enter the details yourself or try again."}
            </div>
            {draftState === "failed" && !title && !category && !desc &&
              <button className="secondary" type="button" onClick={() => void startDraft()}>Try again</button>}
            <label>
              Issue title
              <input
                disabled={draftState === "loading"}
                maxLength={90}
                required
                pattern=".*\S.*"
                value={title}
                onChange={(e) => T(e.target.value)}
              />
            </label>
            <label>
              Category
              <select required disabled={draftState === "loading"} value={category} onChange={(e) => C(e.target.value)}>
                <option value="" disabled>Choose a category</option>
                {categories.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              Description
              <textarea
                required
                disabled={draftState === "loading"}
                maxLength={4000}
                value={desc}
                onChange={(e) => D(e.target.value)}
              />
            </label>
          </>
        )}
        {step === 2 && (
          <>
            <fieldset className="locationChoices">
              <legend>How would you like to add the issue location?</legend>
              <p>Reporting from the scene? Use the Location Agent. Uploading an older photo? Enter where the issue happened.</p>
              <div className="actions">
                <button type="button" className={locationMode === "gps" ? "primary" : "secondary"} aria-pressed={locationMode === "gps"} onClick={() => chooseLocation("gps")}><MapPin size={17} />Use Location Agent</button>
                <button type="button" className={locationMode === "manual" ? "primary" : "secondary"} aria-pressed={locationMode === "manual"} onClick={() => chooseLocation("manual")}>Enter manually</button>
              </div>
            </fieldset>
            {locationMode === "manual" && <label>
              Issue address or location
              <textarea required maxLength={300} placeholder="Street, nearby landmark, neighbourhood and city" value={area} onChange={(e) => A(e.target.value)} />
              <small>Enter the location shown in the photo, even if you are somewhere else now.</small>
            </label>}
            {locationMode === "gps" && <section className="qualityAgent" aria-label="Location Agent">
              <div className="qualityAgentHeading"><MapPin size={20} /><strong>Location Agent</strong></div>
              <p>Use your current device location only if you are at the issue. Your browser will ask for location permission if needed.</p>
              <button type="button" className="secondary" disabled={locationState === "locating"} onClick={locate}>{locationState === "ready" ? "Refresh GPS location" : locationState === "error" ? "Try GPS again" : "Allow GPS & find my location"}</button>
              <div role="status" aria-live="polite" aria-busy={locationState === "locating"}>
                {locationState === "locating" && <p className="qualityAgentHeading"><LoaderCircle className="qualitySpinner" size={18} />Location Agent is working… Waiting for permission and finding your current GPS location.</p>}
                {locationState === "ready" && gps && <>
                  <p className="qualityAgentHeading"><Check size={18} />Current location filled</p>
                  <p><MapLink area={area} location={{source:"gps",...gps}}/></p>
                  <small>Estimated accuracy: within {Math.ceil(gps.accuracy)} metres. Confirm this is the issue location before continuing.</small>
                </>}
              </div>
              {locationError && <p role="alert">{locationError}</p>}
            </section>}
            <label>
              How does it affect people?
              <textarea
                required
                maxLength={4000}
                value={impact}
                onChange={(e) => I(e.target.value)}
              />
            </label>
            {category === "Roads" && area === areas[0] && (
              <aside>
                <strong>Existing report example</strong>
                <p>
                  {samples[0].title} · {area}
                </p>
                <button type="button" className="textBtn" onClick={join}>
                  Review this report instead <ArrowRight size={15} />
                </button>
              </aside>
            )}
          </>
        )}
        {step === 3 && (
          <>
            <img
              className="evidence"
              src={photo}
              alt="Evidence selected for review"
            />
            <h3>{title}</h3>
            <p>
              {category} · {area}
            </p>
            <MapLink area={area} location={gps && locationMode === "gps" ? {source:"gps",...gps} : {source:"manual"}}/>
            <p><MapPin size={16} /> {locationMode === "gps" ? "Current GPS location" : "Manually entered location"}{gps && locationMode === "gps" ? ` · accuracy within ${Math.ceil(gps.accuracy)} m` : ""}</p>
            <p>{desc}</p>
            <p>
              <strong>Community impact</strong>
              <br />
              {impact}
            </p>
            <div className="notice">
              Submitting shares the report, photo and location with the JanDrishti community and officer desk.
            </div>
          </>
        )}
        {saveError && <p role="alert">{saveError}</p>}
        <div className="formFoot">
          {step > 0 && (
            <button
              type="button"
              className="secondary"
              disabled={saving}
              onClick={() => {
                if (draftState === "loading") resetDraft();
                setSaveError("");
                S(step - 1);
              }}
            >
              Back
            </button>
          )}
          <button
            className="primary"
            disabled={
              saving || !evidenceReady ||
              (step === 1 && (draftState === "loading" || !category || !title.trim() || !desc.trim())) ||
              (step === 2 && (!locationReady || !impact.trim()))
            }
          >
            {step === 3 ? (saving ? "Submitting…" : "Submit report") : "Continue"}
            {step === 3 ? <Check size={16} /> : <ArrowRight size={16} />}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
