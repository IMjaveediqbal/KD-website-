"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { canonicalAuthEnabled, getFirebaseAuth } from "@/lib/firebase-client";

export default function LoginPage() {
  const [email,setEmail]=useState(""); const [password,setPassword]=useState("");
  const [error,setError]=useState(""); const [loading,setLoading]=useState(false);

  async function submit(e:FormEvent){
    e.preventDefault(); setLoading(true); setError("");
    try {
      if (canonicalAuthEnabled) {
        const { signInWithEmailAndPassword } = await import("firebase/auth");
        const credential = await signInWithEmailAndPassword(getFirebaseAuth(), email.trim(), password);
        if (!credential.user.emailVerified) {
          setError("Please verify your email address first. Check your inbox for the Firebase verification email.");
          return;
        }
        const idToken = await credential.user.getIdToken(true);
        const response = await fetch("/api/auth/canonical-exchange", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ idToken }),
        });
        const data = await response.json();
        if (!response.ok) { setError(data.error ?? "Unable to sign in."); return; }
        window.location.href = "/dashboard";
        return;
      }

      const response = await fetch("/api/auth/login", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();
      if (!response.ok) { setError(data.error); return; }
      window.location.href = "/dashboard";
    } catch {
      setError(canonicalAuthEnabled
        ? "Unable to sign in with KDA Identity. Check your credentials or Firebase configuration."
        : "Unable to sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return <main className="authPage"><div className="authCard"><div className="sectionLabel">KHOWAR DATASET</div><h1>Sign in</h1><p>Access your contributor workspace.</p><form onSubmit={submit}><label>Email<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required /></label><label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required /></label>{error&&<div className="errorBox">{error}</div>}<button className="button" disabled={loading}>{loading?"Signing in…":"Sign in"}</button></form><p className="authFooter">New contributor? <Link href="/register">Create an account</Link></p></div></main>;
}
