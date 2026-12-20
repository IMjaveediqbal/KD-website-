"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { canonicalAuthEnabled, getFirebaseAuth } from "@/lib/firebase-client";

export default function RegisterPage() {
  const [form,setForm]=useState({displayName:"",username:"",email:"",password:""});
  const [error,setError]=useState(""); const [notice,setNotice]=useState(""); const [loading,setLoading]=useState(false);

  async function submit(e:FormEvent){
    e.preventDefault(); setLoading(true); setError(""); setNotice("");
    try {
      if (canonicalAuthEnabled) {
        const { createUserWithEmailAndPassword, sendEmailVerification, updateProfile, signOut } = await import("firebase/auth");
        const auth = getFirebaseAuth();
        const credential = await createUserWithEmailAndPassword(auth, form.email.trim(), form.password);
        if (form.displayName.trim()) await updateProfile(credential.user, { displayName: form.displayName.trim() });
        await sendEmailVerification(credential.user);
        await signOut(auth);
        setNotice("Account created in KDA Identity. Verify your email using the message we sent, then sign in. Your Website contributor profile will be provisioned after verified sign-in.");
        return;
      }

      const response = await fetch("/api/auth/register", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({...form,username:form.username||undefined}),
      });
      const data = await response.json();
      if (!response.ok) { setError(data.error); return; }
      window.location.href = "/dashboard";
    } catch {
      setError(canonicalAuthEnabled
        ? "Unable to create your KDA Identity account. Check the Firebase configuration and try again."
        : "Unable to create the account. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return <main className="authPage"><div className="authCard"><div className="sectionLabel">CONTRIBUTOR ACCOUNT</div><h1>Create your account</h1><p>Start preserving Khowar with accountable, traceable contributions.</p><form onSubmit={submit}><label>Display name<input value={form.displayName} onChange={e=>setForm({...form,displayName:e.target.value})} required /></label>{!canonicalAuthEnabled&&<label>Username <span>(optional)</span><input value={form.username} onChange={e=>setForm({...form,username:e.target.value})} /></label>}<label>Email<input type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} required /></label><label>Password <span>(10+ characters)</span><input type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} minLength={10} required /></label>{error&&<div className="errorBox">{error}</div>}{notice&&<div className="successBox">{notice}</div>}<button className="button" disabled={loading}>{loading?"Creating…":"Create contributor account"}</button></form><p className="authFooter">Already registered? <Link href="/login">Sign in</Link></p></div></main>;
}
