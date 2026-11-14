import { useEffect, useState } from "react";
import {
  ArrowRight,
  Camera,
  Check,
  ImagePlus,
  MapPin,
  Sparkles,
} from "lucide-react";
import { areas, categories, samples, type Issue } from "./data";
import { Dialog } from "./ui";
export default function Report({
  close,
  save,
  join,
}: {
  close: () => void;
  save: (d: Omit<Issue, "id">) => void;
  join: () => void;
}) {
  const [step, S] = useState(0),
    [photo, P] = useState(""),
    [error, E] = useState(""),
    [title, T] = useState("Damaged road surface"),
    [desc, D] = useState("A patch of broken asphalt needs inspection."),
    [category, C] = useState("Roads"),
    [area, A] = useState(areas[0]),
    [impact, I] = useState("Difficult to cross on foot.");
  useEffect(
    () => () => {
      if (photo.startsWith("blob:")) URL.revokeObjectURL(photo);
    },
    [photo],
  );
  const steps = ["Evidence", "Details", "Location & impact", "Review"];
  return (
    <Dialog title={steps[step]} close={close}>
      <p className="sub">Report preview · Step {step + 1} of 4</p>
      <div className="progress">
        {steps.map((s, n) => (
          <i key={s} className={n <= step ? "on" : ""} />
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (step < 3) S(step + 1);
          else
            save({
              title: title.trim(),
              description: desc.trim(),
              area,
              impact: impact.trim(),
              category,
              status: "Recorded",
              team: "Ward intake",
              supporters: 1,
              photo: photo.startsWith("blob:") ? undefined : photo,
              point: samples.find((x) => x.area === area)!.point,
            });
        }}
      >
        {step === 0 && (
          <>
            <p>
              Choose a sample photo or preview one from your device. Keep the
              issue and its surroundings in frame.
            </p>
            {photo && (
              <img
                className="evidence"
                src={photo}
                alt="Selected road evidence preview"
              />
            )}
            <div className="actions">
              <button
                type="button"
                className="secondary"
                onClick={() => {
                  P("/art/road.jpg");
                  E("");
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
                    if (f) {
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
                    }
                  }}
                />
              </label>
            </div>
            <small>
              Photos stay on this device. Personal images are previewed only
              during this journey.
            </small>
            {error && <p role="alert">{error}</p>}
          </>
        )}
        {step === 1 && (
          <>
            <div className="notice">
              <Sparkles size={17} />
              Prewritten AI example. Edit it to match your photo.
            </div>
            <label>
              Issue title
              <input
                maxLength={90}
                required
                pattern=".*\S.*"
                value={title}
                onChange={(e) => T(e.target.value)}
              />
            </label>
            <label>
              Category
              <select value={category} onChange={(e) => C(e.target.value)}>
                {categories.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              Description
              <textarea
                required
                value={desc}
                onChange={(e) => D(e.target.value)}
              />
            </label>
          </>
        )}
        {step === 2 && (
          <>
            <label>
              Sample neighbourhood
              <select value={area} onChange={(e) => A(e.target.value)}>
                {areas.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <div className="notice">
              <MapPin size={17} /> {area}, New Delhi · manually selected
            </div>
            <label>
              How does it affect people?
              <textarea
                required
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
            <p>{desc}</p>
            <p>
              <strong>Community impact</strong>
              <br />
              {impact}
            </p>
            <div className="notice">
              This record lasts until you refresh. No information is sent to an
              authority.
            </div>
          </>
        )}
        <div className="formFoot">
          {step > 0 && (
            <button
              type="button"
              className="secondary"
              onClick={() => S(step - 1)}
            >
              Back
            </button>
          )}
          <button
            className="primary"
            disabled={
              !photo ||
              (step === 1 && (!title.trim() || !desc.trim())) ||
              (step === 2 && !impact.trim())
            }
          >
            {step === 3 ? "Create demo record" : "Continue"}
            {step === 3 ? <Check size={16} /> : <ArrowRight size={16} />}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
