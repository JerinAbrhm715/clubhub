import { useEffect, useState } from "react";
import { X } from "lucide-react";

const INITIAL_LOGIN = { email: "", password: "" };
const INITIAL_REGISTER = {
  name: "",
  email: "",
  department: "",
  password: "",
  inviteCode: "",
};

const AuthModal = ({ onClose, onLogin, onRegister, notice = "" }) => {
  const [mode, setMode] = useState("login");
  const [loginForm, setLoginForm] = useState(INITIAL_LOGIN);
  const [registerForm, setRegisterForm] = useState(INITIAL_REGISTER);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !submitting) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [submitting, onClose]);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      if (mode === "login") {
        await onLogin({
          email: loginForm.email.trim(),
          password: loginForm.password,
        });
      } else {
        if (registerForm.password.length < 8) {
          setError("Password must be at least 8 characters.");
          setSubmitting(false);
          return;
        }
        await onRegister({
          name: registerForm.name.trim(),
          email: registerForm.email.trim(),
          department: registerForm.department.trim(),
          password: registerForm.password,
          ...(registerForm.inviteCode.trim()
            ? { inviteCode: registerForm.inviteCode.trim() }
            : {}),
        });
      }
      onClose();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          (mode === "login" ? "Could not sign in." : "Could not create account.")
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={() => !submitting && onClose()}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2 id="auth-modal-title">
              {mode === "login" ? "Sign in to ClubHub" : "Create account"}
            </h2>
            <p className="modal-sub">
              {mode === "login"
                ? "Sign in to manage club events or pre-fill registrations."
                : "Create a student account, or enter an invite code for organizer access."}
            </p>
          </div>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close modal"
            onClick={onClose}
            disabled={submitting}
          >
            <X size={18} />
          </button>
        </div>

        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "login"}
            className={`auth-tab ${mode === "login" ? "active" : ""}`}
            onClick={() => switchMode("login")}
          >
            Sign in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "register"}
            className={`auth-tab ${mode === "register" ? "active" : ""}`}
            onClick={() => switchMode("register")}
          >
            Create account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          {notice && !error && <div className="form-notice">{notice}</div>}
          {error && <div className="form-error">{error}</div>}

          {mode === "login" ? (
            <>
              <label>
                Email
                <input
                  type="email"
                  value={loginForm.email}
                  onChange={(e) =>
                    setLoginForm((prev) => ({ ...prev, email: e.target.value }))
                  }
                  placeholder="you@college.edu"
                  autoComplete="email"
                  required
                />
              </label>

              <label>
                Password
                <input
                  type="password"
                  value={loginForm.password}
                  onChange={(e) =>
                    setLoginForm((prev) => ({ ...prev, password: e.target.value }))
                  }
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />
              </label>
            </>
          ) : (
            <>
              <label>
                Full name
                <input
                  value={registerForm.name}
                  onChange={(e) =>
                    setRegisterForm((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="Your name"
                  maxLength={80}
                  required
                />
              </label>

              <div className="form-row">
                <label>
                  Email
                  <input
                    type="email"
                    value={registerForm.email}
                    onChange={(e) =>
                      setRegisterForm((prev) => ({ ...prev, email: e.target.value }))
                    }
                    placeholder="you@college.edu"
                    autoComplete="email"
                    required
                  />
                </label>

                <label>
                  Department
                  <input
                    value={registerForm.department}
                    onChange={(e) =>
                      setRegisterForm((prev) => ({
                        ...prev,
                        department: e.target.value,
                      }))
                    }
                    placeholder="e.g., CSE"
                    maxLength={60}
                  />
                </label>
              </div>

              <label>
                Password
                <input
                  type="password"
                  value={registerForm.password}
                  onChange={(e) =>
                    setRegisterForm((prev) => ({
                      ...prev,
                      password: e.target.value,
                    }))
                  }
                  placeholder="At least 8 characters"
                  autoComplete="new-password"
                  minLength={8}
                  required
                />
              </label>

              <label>
                Organizer invite code (optional)
                <input
                  value={registerForm.inviteCode}
                  onChange={(e) =>
                    setRegisterForm((prev) => ({
                      ...prev,
                      inviteCode: e.target.value,
                    }))
                  }
                  placeholder="Leave blank for student account"
                />
                <span className="field-hint">
                  Required only to create and manage club events.
                </span>
              </label>
            </>
          )}

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting
                ? mode === "login"
                  ? "Signing in..."
                  : "Creating..."
                : mode === "login"
                  ? "Sign in"
                  : "Create account"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AuthModal;
