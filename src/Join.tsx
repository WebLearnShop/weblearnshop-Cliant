import { FormEvent, useState } from "react";
import { api } from "./api";
import { DEPARTMENTS } from "./roles";

export default function Join() {
  const [dept, setDept] = useState("Development Team");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [refCode, setRefCode] = useState("");

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    setBusy(true);
    setMsg("");
    try {
      const res = await api<{ ok: boolean; ref: string }>("/apply", "POST", { ...data, department: dept });
      setRefCode(res.ref || "APP-RECEIVED");
      form.reset();
    } catch (err: any) {
      setMsg(err?.message || "Failed to submit.");
    } finally {
      setBusy(false);
    }
  };

  if (refCode) {
    return (
      <div className="card">
        <h3>Application received!</h3>
        <p className="muted">Reference number: <strong>{refCode}</strong></p>
      </div>
    );
  }

  return (
    <form className="card fgrid" onSubmit={submit}>
      <div className="field">
        <label>Name *</label>
        <input name="name" required />
      </div>
      <div className="field">
        <label>Email *</label>
        <input name="email" type="email" required />
      </div>
      <div className="field">
        <label>Phone *</label>
        <input name="phone" required />
      </div>
      <div className="field">
        <label>Department *</label>
        <select value={dept} onChange={(e) => setDept(e.target.value)}>
          {Object.keys(DEPARTMENTS).map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label>Role *</label>
        <select name="position" key={dept}>
          {(DEPARTMENTS[dept] ?? []).map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label>CV link *</label>
        <input name="cv" type="url" required />
      </div>
      <div className="field full">
        <label>Why do you want to join? *</label>
        <textarea name="why" rows={3} required />
      </div>
      {msg && <div className="msg-err full">{msg}</div>}
      <div className="full">
        <button type="submit" className="btn" disabled={busy}>
          {busy ? "Submitting…" : "Submit application"}
        </button>
      </div>
    </form>
  );
}
