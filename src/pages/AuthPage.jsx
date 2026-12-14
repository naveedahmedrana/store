import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { Building2, CheckCircle2, Eye, EyeOff, FileUp, ShoppingBag } from "lucide-react";
import PakistanLocationFields from "../components/PakistanLocationFields";
import { Button, Input, Label, useDocumentTitle } from "../components/ui";
import { PHONE, readUploadFile } from "../lib";
import { useStore } from "../store";

function GoogleIcon() {
  return (
    <svg aria-hidden="true" width="18" height="18" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

function Row({ htmlFor, label, children }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
    </div>
  );
}

function PasswordInput({ id, className, ...props }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Input id={id} type={visible ? "text" : "password"} className={className ? `pr-8 ${className}` : "pr-8"} {...props} />
      <button
        type="button"
        onClick={() => setVisible((current) => !current)}
        aria-label={visible ? "Hide password" : "Show password"}
        className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer text-muted-foreground hover:text-foreground"
      >
        {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

function DocumentUploadBox({ id, label, hint, doc, onChange }) {
  const isImage = doc?.dataUrl?.startsWith("data:image/");
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <label
        htmlFor={id}
        className={`flex cursor-pointer items-center gap-3 rounded-xl border border-dashed p-3 text-sm transition-colors hover:border-primary ${
          doc ? "border-primary bg-primary-soft" : "border-input bg-muted"
        }`}
      >
        {isImage ? (
          <img src={doc.dataUrl} alt={doc.name} className="size-12 shrink-0 rounded-lg border object-cover" />
        ) : (
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-card text-primary">
            {doc ? <CheckCircle2 className="size-5" /> : <FileUp className="size-5" />}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-foreground">{doc ? doc.name : "Choose file to upload"}</p>
          <p className="text-xs text-muted-foreground">{doc ? "Uploaded · Click to replace" : hint}</p>
        </div>
        <input id={id} type="file" accept="image/*,.pdf" className="sr-only" onChange={onChange} />
      </label>
    </div>
  );
}

const tabBase =
  "flex h-full w-full items-center justify-center whitespace-nowrap rounded-md px-3 py-1 text-sm font-medium ring-offset-background cursor-pointer transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 disabled:cursor-not-allowed data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow";

export default function AuthPage() {
  const [params] = useSearchParams();
  const redirectParam = params.get("redirect");
  const redirect =
    redirectParam && redirectParam.startsWith("/") && !redirectParam.startsWith("//") && !redirectParam.startsWith("/auth")
      ? redirectParam
      : "/";
  const [tab, setTab] = useState(params.get("mode") === "signup" ? "signup" : "signin");
  const [accountRole, setAccountRole] = useState(params.get("role") === "seller" ? "seller" : "buyer");
  const [busy, setBusy] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [forgotError, setForgotError] = useState("");
  const [signupError, setSignupError] = useState("");
  const [idCardDoc, setIdCardDoc] = useState(null);
  const [visitingCardDoc, setVisitingCardDoc] = useState(null);
  const [district, setDistrict] = useState("");
  const [tehsil, setTehsil] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const { user, signIn, signUp, hasAccount, notify } = useStore();
  const navigate = useNavigate();
  useDocumentTitle("Sign in or join — store.pk");

  useEffect(() => {
    if (params.get("mode") === "signup") setTab("signup");
    if (params.get("role") === "seller") {
      setTab("signup");
      setAccountRole("seller");
    }
  }, [params]);

  if (user) return <Navigate to={redirect} replace />;

  function onGoogle() {
    notify("Sign-in failed", "Google sign-in isn't enabled on this site yet. Please continue with email.");
  }

  function onSignIn(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    const result = signIn(String(form.get("email") ?? ""), String(form.get("password") ?? ""));
    setBusy(false);
    if (!result.ok) {
      notify("Couldn't sign in", result.error);
      return;
    }
    navigate(redirect, { replace: true });
  }

  async function handleDocUpload(event, setter) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const uploaded = await readUploadFile(file);
      setter(uploaded);
      if (signupError) setSignupError("");
    } catch {
      notify("Upload failed", "Could not read that file. Please try another image or PDF.");
    }
  }

  function onSignUp(event) {
    event.preventDefault();
    setSignupError("");
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const phone = String(form.get("phone") ?? "").trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      const msg = "Enter a valid email address.";
      setSignupError(msg);
      notify("Invalid email", msg);
      return;
    }
    if (!PHONE.test(phone)) {
      const msg = "Enter a Pakistani mobile number, e.g. 0300 1234567";
      setSignupError(msg);
      notify("Invalid mobile number", msg);
      return;
    }
    if (password.length < 8) {
      const msg = "Password must be at least 8 characters.";
      setSignupError(msg);
      notify(msg);
      return;
    }

    if (accountRole === "seller") {
      const companyName = String(form.get("companyName") ?? "").trim();
      const trimmedCity = city.trim();
      const trimmedAddress = address.trim();
      if (companyName.length < 2) {
        const msg = "Enter your company name.";
        setSignupError(msg);
        notify(msg);
        return;
      }
      if (!district) {
        const msg = "Select your district in Pakistan.";
        setSignupError(msg);
        notify("District required", msg);
        return;
      }
      if (!tehsil) {
        const msg = "Select your tehsil.";
        setSignupError(msg);
        notify("Tehsil required", msg);
        return;
      }
      if (trimmedCity.length < 2) {
        const msg = "Enter your city name.";
        setSignupError(msg);
        notify("City required", msg);
        return;
      }
      if (trimmedAddress.length < 5) {
        const msg = "Enter your shop, factory, or street address.";
        setSignupError(msg);
        notify("Address required", msg);
        return;
      }
      if (!idCardDoc) {
        const msg = "Please upload your ID card (CNIC) to create a seller account.";
        setSignupError(msg);
        notify("ID card required", msg);
        return;
      }
      if (!visitingCardDoc) {
        const msg = "Please upload your company visiting card to create a seller account.";
        setSignupError(msg);
        notify("Visiting card required", msg);
        return;
      }

      setBusy(true);
      const result = signUp({
        role: "seller",
        companyName,
        district,
        tehsil,
        city: trimmedCity,
        address: trimmedAddress,
        email,
        password,
        phone,
        idCardDoc,
        visitingCardDoc,
      });
      setBusy(false);
      if (!result.ok) {
        setSignupError(result.error);
        notify("Couldn't create seller account", result.error);
        return;
      }
      navigate(redirect !== "/" ? redirect : "/sell", { replace: true });
      return;
    }

    setBusy(true);
    const result = signUp({ role: "buyer", email, password, phone });
    setBusy(false);
    if (!result.ok) {
      setSignupError(result.error);
      notify("Couldn't create account", result.error);
      return;
    }
    navigate(redirect, { replace: true });
  }

  function onForgot(event) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email") ?? "").trim();
    if (!email) {
      setForgotError("Enter your account email.");
      return;
    }
    if (!hasAccount(email)) {
      const message = "We couldn't find an account with that email.";
      setForgotError(message);
      notify("Account not found", message);
      return;
    }
    setForgotError("");
    notify("Reset link ready", "Set your new password below.");
    navigate(`/reset-password?email=${encodeURIComponent(email)}`);
  }

  return (
    <div className="container-page flex justify-center py-8">
      <div className="w-full max-w-lg rounded-2xl border bg-card p-6 shadow-card md:p-8">
        {forgot ? (
          <form onSubmit={onForgot} className="space-y-4">
            <h1 className="text-2xl font-bold">Reset password</h1>
            <p className="text-sm text-muted-foreground">Enter your account email to set a new password.</p>
            {forgotError && (
              <div className="rounded-lg border border-destructive/50 bg-muted p-3 text-sm text-destructive">
                <p>{forgotError}</p>
                <button
                  type="button"
                  className="mt-1 text-xs font-medium text-primary hover:underline"
                  onClick={() => {
                    setForgot(false);
                    setForgotError("");
                    setTab("signup");
                  }}
                >
                  Create a free account instead
                </button>
              </div>
            )}
            <Row htmlFor="forgot-email" label="Email">
              <Input
                id="forgot-email"
                name="email"
                type="email"
                defaultValue={params.get("email") ?? ""}
                onChange={() => forgotError && setForgotError("")}
                required
              />
            </Row>
            <Button type="submit" variant="cta" className="h-11 w-full" disabled={busy}>
              Continue to set new password
            </Button>
            <button
              type="button"
              className="w-full text-sm text-primary hover:underline"
              onClick={() => {
                setForgot(false);
                setForgotError("");
              }}
            >
              Back to sign in
            </button>
          </form>
        ) : (
          <div className="space-y-6">
            <div className="text-center">
              <h1 className="text-2xl font-bold">Welcome to store.pk</h1>
              <p className="mt-1 text-sm text-muted-foreground">Order wholesale or sell directly across Pakistan.</p>
            </div>
            <div className="space-y-2.5">
              <button
                type="button"
                className="google-button inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-full text-sm"
                onClick={onGoogle}
              >
                <GoogleIcon />
                Continue with Google
              </button>
            </div>
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-border" /> or with email <span className="h-px flex-1 bg-border" />
            </div>
            <div>
              <div role="tablist" className="grid h-10 w-full grid-cols-2 items-center rounded-lg bg-muted p-1 text-muted-foreground">
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === "signin"}
                  data-state={tab === "signin" ? "active" : "inactive"}
                  onClick={() => setTab("signin")}
                  className={tabBase}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === "signup"}
                  data-state={tab === "signup" ? "active" : "inactive"}
                  onClick={() => setTab("signup")}
                  className={tabBase}
                >
                  Create account
                </button>
              </div>
              {tab === "signin" ? (
                <form onSubmit={onSignIn} className="mt-2 space-y-4 pt-4">
                  <Row htmlFor="in-email" label="Email">
                    <Input key={params.get("email") ?? ""} id="in-email" name="email" type="email" autoComplete="email" defaultValue={params.get("email") ?? ""} required />
                  </Row>
                  <Row htmlFor="in-password" label="Password">
                    <PasswordInput id="in-password" name="password" autoComplete="current-password" required />
                  </Row>
                  <Button type="submit" variant="cta" className="h-11 w-full" disabled={busy}>
                    Sign in
                  </Button>
                  <button
                    type="button"
                    className="w-full text-sm text-primary hover:underline"
                    onClick={() => {
                      setForgotError("");
                      setForgot(true);
                    }}
                  >
                    Forgot password?
                  </button>
                </form>
              ) : (
                <form onSubmit={onSignUp} className="mt-2 space-y-4 pt-4" noValidate>
                  <div className="space-y-1.5">
                    <Label>Account type</Label>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setAccountRole("buyer");
                          setSignupError("");
                        }}
                        className={`flex cursor-pointer flex-col items-start gap-1 rounded-xl border p-3 text-left transition-colors ${
                          accountRole === "buyer" ? "border-primary bg-primary-soft" : "bg-card hover:bg-muted"
                        }`}
                      >
                        <span className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                          <ShoppingBag className="size-4 text-primary" /> Buyer
                        </span>
                        <span className="text-xs text-muted-foreground">Email, mobile & password</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAccountRole("seller");
                          setSignupError("");
                        }}
                        className={`flex cursor-pointer flex-col items-start gap-1 rounded-xl border p-3 text-left transition-colors ${
                          accountRole === "seller" ? "border-primary bg-primary-soft" : "bg-card hover:bg-muted"
                        }`}
                      >
                        <span className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                          <Building2 className="size-4 text-cta" /> Seller Account
                        </span>
                        <span className="text-xs text-muted-foreground">Company, CNIC & visiting card</span>
                      </button>
                    </div>
                  </div>

                  {signupError && (
                    <div className="rounded-lg border border-destructive/50 bg-muted p-3 text-sm text-destructive">
                      {signupError}
                    </div>
                  )}

                  {accountRole === "seller" && (
                    <div className="space-y-3">
                      <Row htmlFor="up-company" label="Company name *">
                        <Input
                          id="up-company"
                          name="companyName"
                          placeholder="e.g. Al-Noor Textiles"
                          onChange={() => signupError && setSignupError("")}
                          required
                        />
                      </Row>
                      <PakistanLocationFields
                        idPrefix="up"
                        district={district}
                        tehsil={tehsil}
                        city={city}
                        address={address}
                        onDistrictChange={(val) => {
                          setDistrict(val);
                          if (signupError) setSignupError("");
                        }}
                        onTehsilChange={(val) => {
                          setTehsil(val);
                          if (signupError) setSignupError("");
                        }}
                        onCityChange={(val) => {
                          setCity(val);
                          if (signupError) setSignupError("");
                        }}
                        onAddressChange={(val) => {
                          setAddress(val);
                          if (signupError) setSignupError("");
                        }}
                      />
                    </div>
                  )}

                  <Row htmlFor="up-email" label="Email">
                    <Input
                      id="up-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      onChange={() => signupError && setSignupError("")}
                      required
                    />
                  </Row>

                  <Row htmlFor="up-phone" label="Mobile number">
                    <Input
                      id="up-phone"
                      name="phone"
                      type="tel"
                      autoComplete="tel"
                      placeholder="0300 1234567"
                      onChange={() => signupError && setSignupError("")}
                      required
                    />
                  </Row>

                  <Row htmlFor="up-password" label="Password (min. 8 characters)">
                    <PasswordInput
                      id="up-password"
                      name="password"
                      autoComplete="new-password"
                      minLength={8}
                      onChange={() => signupError && setSignupError("")}
                      required
                    />
                  </Row>

                  {accountRole === "seller" && (
                    <div className="space-y-3 pt-1">
                      <DocumentUploadBox
                        id="up-id-card"
                        label="ID Card (CNIC) upload"
                        hint="Upload front/back CNIC photo or PDF"
                        doc={idCardDoc}
                        onChange={(event) => handleDocUpload(event, setIdCardDoc)}
                      />
                      <DocumentUploadBox
                        id="up-visiting-card"
                        label="Company / Visiting Card upload"
                        hint="Upload business visiting card photo or PDF"
                        doc={visitingCardDoc}
                        onChange={(event) => handleDocUpload(event, setVisitingCardDoc)}
                      />
                    </div>
                  )}

                  <Button type="submit" variant="cta" className="h-11 w-full" disabled={busy}>
                    {accountRole === "seller" ? "Create Seller Account" : "Create Buyer Account"}
                  </Button>
                </form>
              )}
            </div>
            <p className="text-center text-xs text-muted-foreground">
              <Link to="/" className="hover:text-primary">
                Continue browsing without signing in
              </Link>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export function ResetPage() {
  const { resetPassword, notify } = useStore();
  const [params] = useSearchParams();
  const [email, setEmail] = useState(params.get("email") ?? "");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  useDocumentTitle("Reset password — store.pk");

  useEffect(() => {
    const paramEmail = params.get("email");
    if (paramEmail) setEmail(paramEmail);
  }, [params]);

  function submit(event) {
    event.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError("Enter your account email.");
      return;
    }
    if (password.length < 8) {
      const message = "Password must be at least 8 characters.";
      setError(message);
      notify("Invalid password", message);
      return;
    }
    if (password !== confirmPassword) {
      const message = "Passwords do not match.";
      setError(message);
      notify("Passwords don't match", message);
      return;
    }
    setError("");
    setBusy(true);
    const result = resetPassword(trimmedEmail, password, { autoSignIn: true });
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      notify("Couldn't update password", result.error);
      return;
    }
    navigate("/", { replace: true });
  }

  return (
    <div className="container-page flex justify-center py-12">
      <form onSubmit={submit} className="w-full max-w-md space-y-4 rounded-2xl border bg-card p-8 shadow-card">
        <div>
          <h1 className="text-2xl font-bold">Set a new password</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Choose a new password for your account (min. 8 characters).
          </p>
        </div>
        {error && (
          <div className="rounded-lg border border-destructive/50 bg-muted p-3 text-sm text-destructive">
            {error}
          </div>
        )}
        <Row htmlFor="reset-email" label="Email">
          <Input
            id="reset-email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              if (error) setError("");
            }}
            required
          />
        </Row>
        <Row htmlFor="new-password" label="New password (min. 8 characters)">
          <PasswordInput
            id="new-password"
            name="password"
            autoComplete="new-password"
            minLength={8}
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              if (error) setError("");
            }}
            required
          />
        </Row>
        <Row htmlFor="confirm-password" label="Confirm new password">
          <PasswordInput
            id="confirm-password"
            name="confirmPassword"
            autoComplete="new-password"
            minLength={8}
            value={confirmPassword}
            onChange={(event) => {
              setConfirmPassword(event.target.value);
              if (error) setError("");
            }}
            required
          />
        </Row>
        <Button type="submit" variant="cta" className="h-11 w-full" disabled={busy}>
          Save password
        </Button>
        <p className="text-center text-sm">
          <Link to="/auth" className="text-primary hover:underline">
            Back to sign in
          </Link>
        </p>
      </form>
    </div>
  );
}
