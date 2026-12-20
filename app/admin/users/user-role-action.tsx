"use client";

import { useState } from "react";

const assignableRoles = [
  "CONTRIBUTOR",
  "VALIDATOR",
  "EXPERT",
  "RESEARCHER",
  "MODERATOR",
  "DATA_STEWARD",
  "AUDITOR",
] as const;

type Props = {
  userId: string;
  currentRole: string;
  actorRole: string;
};

export default function UserRoleAction({ userId, currentRole, actorRole }: Props) {
  const [role, setRole] = useState(currentRole);
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const options = actorRole === "SUPER_ADMIN"
    ? [...assignableRoles, "ADMIN"]
    : assignableRoles;

  async function promote() {
    setLoading(true);
    setMessage("");
    try {
      const response = await fetch(`/api/admin/users/${encodeURIComponent(userId)}/role`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, reason }),
      });
      const data = await response.json();
      if (!response.ok) {
        setMessage(data.error ?? "Role update failed.");
        return;
      }
      setMessage(data.unchanged ? "Role is already assigned." : "Role updated.");
      window.location.reload();
    } catch {
      setMessage("Network error. Please retry.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="userRoleAction">
      <label>
        Authorization role
        <select value={role} onChange={(event) => setRole(event.target.value)}>
          {options.map((option) => <option key={option} value={option}>{option}</option>)}
        </select>
      </label>
      <label>
        Required reason
        <input value={reason} onChange={(event) => setReason(event.target.value)} maxLength={1000} placeholder="Reason for promotion or demotion" />
      </label>
      <button className="button buttonSmall" type="button" onClick={promote} disabled={loading || role === currentRole || reason.trim().length < 5}>
        {loading ? "Saving…" : "Update role"}
      </button>
      {message && <span role="status" className="mutedLine">{message}</span>}
    </div>
  );
}
