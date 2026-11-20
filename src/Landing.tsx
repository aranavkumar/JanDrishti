import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Camera, MapPin, UserRound } from "lucide-react";
import { Mark } from "./ui";

const phone = "9316842753";
const otp = "246810";

export function ProfileForm({
  initialName = "",
  initialPhoto = null,
  submitLabel,
  onSave,
}: {
  initialName?: string;
  initialPhoto?: File | null;
  submitLabel: string;
  onSave: (name: string, photo: File | null) => void;
}) {
  const [name, setName] = useState(initialName),
    [photo, setPhoto] = useState<File | null>(initialPhoto),
    [error, setError] = useState("");
  const preview = usePhotoUrl(photo);
  return (
    <form
      className="entryForm"
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim()) {
          setError("Enter a username to continue.");
          return;
        }
        onSave(name.trim(), photo);
      }}
    >
      <div className="portraitEdit">
        <span className="portrait">
          {preview ? (
            <img src={preview} alt="Selected profile picture" />
          ) : (
            <UserRound />
          )}
        </span>
        <div>
          <label className="photoPicker">
            <Camera size={16} /> Choose photo
            <input
              type="file"
              aria-label="Choose profile picture"
              accept="image/jpeg,image/png,image/webp"
              onChange={async (e) => {
                const input = e.currentTarget,
                  f = input.files?.[0];
                if (!f) return;
                if (
                  !["image/jpeg", "image/png", "image/webp"].includes(f.type) ||
                  f.size > 5 * 1024 * 1024
                ) {
                  setError("Choose a JPG, PNG or WebP under 5 MB.");
                  input.value = "";
                  return;
                }
                const url = URL.createObjectURL(f);
                try {
                  const img = new Image();
                  img.src = url;
                  await img.decode();
                  if (input.files?.[0] === f) {
                    setPhoto(f);
                    setError("");
                  }
                } catch {
                  setError(
                    "This picture could not be opened. Choose another image.",
                  );
                } finally {
                  URL.revokeObjectURL(url);
                }
              }}
            />
          </label>
          <small>Optional · up to 5 MB</small>
        </div>
        {photo && (
          <button
            type="button"
            className="textBtn"
            onClick={() => setPhoto(null)}
          >
            Remove
          </button>
        )}
      </div>
      <label>
        Username
        <input
          autoFocus
          required
          maxLength={30}
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setError("");
          }}
          placeholder="How should we call you?"
        />
      </label>
      {error && <p role="alert">{error}</p>}
      <button className="primary">
        {submitLabel}
        <ArrowRight size={16} />
      </button>
    </form>
  );
}
export function usePhotoUrl(file: File | null) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const next = file ? URL.createObjectURL(file) : "";
    setUrl(next);
    return () => {
      if (next) URL.revokeObjectURL(next);
    };
  }, [file]);
  return url;
}

export default function Landing({
  finish,
}: {
  finish: (name: string, photo: File | null) => void;
}) {
  const [step, setStep] = useState(0),
    [number, setNumber] = useState(""),
    [code, setCode] = useState(""),
    [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  function move(n: number) {
    setStep(n);
    setError("");
  }
  useEffect(() => {
    if (step === 1) input.current?.focus();
  }, [step]);
  return (
    <div className="landing">
      <header>
        <div className="bar">
          <div className="brand">
            <Mark />
            JanDrishti
          </div>
          <a className="citizenReturn" href="/officer/" target="_blank" rel="noopener noreferrer">Officer portal <ArrowRight size={15}/></a>
          <span className="landingLocation">
            <MapPin size={15} />
            New Delhi
          </span>
        </div>
      </header>
      <main className="welcomeMain">
        <div className="welcomeGrid">
          <section className="welcomeIntro">
            <div className="welcomeCopy">
              <h1>
                Your neighbourhood,
                <br />
                <em>in focus.</em>
              </h1>
              <p>
                Document a broken streetlight, follow a repair, or find the
                department responsible for your street.
              </p>
            </div>
            <figure>
              <img
                src="/art/new-delhi.jpg"
                alt="Illustrated view of India Gate in New Delhi"
              />
              <figcaption>
                <MapPin size={13} />
                India Gate, New Delhi
              </figcaption>
            </figure>
          </section>
          <section className="welcomeCard" aria-labelledby="welcomeStep">
            <div
              className="welcomeProgress"
              aria-label={`Step ${step + 1} of 3`}
            >
              {["Phone", "OTP", "Profile"].map((s, i) => (
                <span
                  key={s}
                  aria-current={step === i ? "step" : undefined}
                  className={i <= step ? "active" : ""}
                >
                  {s}
                </span>
              ))}
            </div>
            <h2 id="welcomeStep">
              {
                [
                  "Citizen sign-in",
                  "Enter the demo OTP",
                  "Create your profile",
                ][step]
              }
            </h2>
            {step < 2 ? (
              <>
                <p>
                  {step === 0
                    ? "Use the sample number below to enter the New Delhi demo."
                    : "Enter the six-digit sample code to continue. This demo runs without SMS."}
                </p>
                <form
                  key={step}
                  className="entryForm"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (
                      step === 0
                        ? number.replace(/\s/g, "") !== phone
                        : code !== otp
                    ) {
                      setError(
                        step === 0
                          ? "Use the demo number shown below."
                          : "Use the six-digit demo OTP shown below.",
                      );
                      return;
                    }
                    move(step + 1);
                  }}
                >
                  <label>
                    {step === 0 ? "Phone number" : "One-time password"}
                    <span className="entryField">
                      {step === 0 && <span>+91</span>}
                      <input
                        ref={input}
                        type={step === 0 ? "tel" : "text"}
                        inputMode="numeric"
                        autoComplete="off"
                        required
                        aria-invalid={!!error}
                        aria-describedby="credentialHint"
                        value={step === 0 ? number : code}
                        placeholder={
                          step === 0
                            ? "10-digit demo number"
                            : "6-digit demo OTP"
                        }
                        onChange={(e) => {
                          (step === 0 ? setNumber : setCode)(e.target.value);
                          setError("");
                        }}
                      />
                    </span>
                  </label>
                  <div className="credential" id="credentialHint">
                    <span>
                      {step === 0 ? "Demo phone number" : "Demo OTP"}{" "}
                      <b>{step === 0 ? phone.slice(0, 5) + " " + phone.slice(5) : otp}</b>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        (step === 0 ? setNumber : setCode)(
                          step === 0 ? phone : otp,
                        );
                        setError("");
                        input.current?.focus();
                      }}
                    >
                      Fill in
                    </button>
                  </div>
                  {error && <p role="alert">{error}</p>}
                  <button className="primary">
                    {step === 0 ? "Continue to OTP" : "Continue to profile"}
                    <ArrowRight size={16} />
                  </button>
                </form>
              </>
            ) : (
              <>
                <p>
                  Choose a username and an optional picture for this visit. Your
                  profile stays in this browser until you refresh.
                </p>
                <ProfileForm
                  submitLabel="Enter citizen overview"
                  onSave={finish}
                />
              </>
            )}
            {step > 0 && (
              <button className="textBtn" onClick={() => move(step - 1)}>
                <ArrowLeft size={15} />
                Back
              </button>
            )}
          </section>
        </div>
      </main>
      <footer>
        <div>
          <Mark />
          JanDrishti
        </div>
        <span>
          Independent civic technology prototype. Not an official government
          service.
        </span>
      </footer>
    </div>
  );
}
