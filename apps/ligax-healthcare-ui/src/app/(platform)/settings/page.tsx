"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { PiCamera, PiCheck } from "react-icons/pi";
import { SPRING_HOVER } from "@/lib/motion";

const TABS = ["Hospital Profile", "System", "Security", "Notifications", "Integrations"] as const;
type Tab = typeof TABS[number];

function Toggle({ enabled, onToggle }: { enabled: boolean; onToggle: () => void }) {
  return (
    <button onClick={onToggle} className="relative h-5 w-10 rounded-full transition-colors duration-200" style={{ background: enabled ? "var(--accent)" : "var(--muted)" }}>
      <span className="absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200" style={{ left: enabled ? "calc(100% - 18px)" : "2px" }} />
    </button>
  );
}

function SettingRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between border-b border-border/30 py-3.5 last:border-0">
      <span className="font-sans text-[13px] text-foreground">{label}</span>
      {children}
    </div>
  );
}

function InputField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="font-sans text-[10px] font-bold uppercase tracking-[0.12em] text-foreground/45">{label}</label>
      <input value={value} onChange={e => onChange(e.target.value)} className="mt-1 w-full rounded-lg border border-border/60 bg-muted px-3 py-2 font-sans text-[12px] outline-none focus:border-border" />
    </div>
  );
}

export default function SettingsPage() {
  const [tab, setTab] = useState<Tab>("Hospital Profile");
  const [saved, setSaved] = useState(false);
  const [profile, setProfile] = useState({
    name: "City General Hospital", type: "Multi-Specialty", license: "MH-HOS-2024-0012",
    address: "42, Andheri East, Mumbai", phone: "+91 22 4000 1234", email: "admin@citygeneral.in",
    gstin: "27AAACG1234A1ZT", accreditation: "NABH", beds: "247", depts: "18",
    timezone: "Asia/Kolkata", language: "English",
  });
  const [sysSettings, setSysSettings] = useState({ sessionTimeout: "30", debugMode: false, maintenanceMode: false });
  const [secSettings, setSecSettings] = useState({ passwordPolicy: "Strong", jwtExpiry: "8h", mfaRequired: true });
  const [notifSettings, setNotifSettings] = useState({ smsAdmit: true, smsDisch: true, smsReminder: true, emailReports: true, whatsapp: false, criticalAlerts: true });
  const [integrations, setIntegrations] = useState({ abdm: true, gst: false, razorpay: true, hl7: false });

  const save = () => { setSaved(true); setTimeout(() => setSaved(false), 2500); };

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex items-start justify-between">
        <div>
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">Platform › Settings</p>
          <h1 className="mt-1 font-display text-[30px] font-black leading-none tracking-[-0.04em] text-foreground">Settings</h1>
        </div>
        <motion.button
          whileHover={SPRING_HOVER}
          onClick={save}
          className="flex items-center gap-2 rounded-xl px-5 py-2.5 font-sans text-[13px] font-bold text-white"
          style={{ background: saved ? "#22c55e" : "var(--accent)" }}
        >
          {saved ? <PiCheck className="h-4 w-4" /> : null}
          {saved ? "Saved!" : "Save Changes"}
        </motion.button>
      </div>

      {/* Tab switcher */}
      <div className="rounded-full border border-border/50 bg-card p-0.5 flex items-center gap-0.5 w-fit flex-wrap">
        {TABS.map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-full px-3 py-1 font-sans text-[11px] font-semibold transition-colors ${tab === t ? "bg-foreground text-background" : "text-foreground/55 hover:text-foreground"}`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Hospital Profile */}
      {tab === "Hospital Profile" && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
          <div className="rounded-xl border border-border/50 bg-card p-5 lg:col-span-2">
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Logo & Identity</p>
            <div className="mt-4 flex flex-col items-center gap-3">
              <div className="relative flex h-24 w-24 items-center justify-center rounded-full bg-muted">
                <span className="font-display text-[28px] font-black" style={{ color: "var(--accent)" }}>CG</span>
                <button className="absolute bottom-0 right-0 flex h-7 w-7 items-center justify-center rounded-full bg-foreground text-background shadow">
                  <PiCamera className="h-3.5 w-3.5" />
                </button>
              </div>
              <p className="font-sans text-[11px] text-foreground/45">Click icon to change logo</p>
            </div>
            <div className="mt-5 flex flex-col gap-3">
              <InputField label="Hospital Name" value={profile.name} onChange={v => setProfile(p => ({ ...p, name: v }))} />
              <InputField label="License Number" value={profile.license} onChange={v => setProfile(p => ({ ...p, license: v }))} />
              <InputField label="GSTIN" value={profile.gstin} onChange={v => setProfile(p => ({ ...p, gstin: v }))} />
              <div>
                <label className="font-sans text-[10px] font-bold uppercase tracking-[0.12em] text-foreground/45">Hospital Type</label>
                <select value={profile.type} onChange={e => setProfile(p => ({ ...p, type: e.target.value }))} className="mt-1 w-full rounded-lg border border-border/60 bg-muted px-3 py-2 font-sans text-[12px] outline-none">
                  {["Multi-Specialty","Single Specialty","Teaching Hospital","Clinic","Nursing Home"].map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
            </div>
          </div>
          <div className="rounded-xl border border-border/50 bg-card p-5 lg:col-span-3">
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Contact & Operations</p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              {[["Phone",profile.phone,"phone"],["Email",profile.email,"email"],["Address",profile.address,"address"],["Accreditation",profile.accreditation,"accreditation"],["Total Beds",profile.beds,"beds"],["Departments",profile.depts,"depts"]].map(([l,v,k]) => (
                <div key={k}>
                  <label className="font-sans text-[10px] font-bold uppercase tracking-[0.12em] text-foreground/45">{l}</label>
                  <input value={v} onChange={e => setProfile(p => ({ ...p, [k]: e.target.value }))} className="mt-1 w-full rounded-lg border border-border/60 bg-muted px-3 py-2 font-sans text-[12px] outline-none focus:border-border" />
                </div>
              ))}
              {[["Timezone",profile.timezone,"timezone",["Asia/Kolkata","Asia/Dubai","UTC"]],["Language",profile.language,"language",["English","Hindi","Marathi"]]].map(([l,v,k,opts]) => (
                <div key={k as string}>
                  <label className="font-sans text-[10px] font-bold uppercase tracking-[0.12em] text-foreground/45">{l}</label>
                  <select value={v as string} onChange={e => setProfile(p => ({ ...p, [k as string]: e.target.value }))} className="mt-1 w-full rounded-lg border border-border/60 bg-muted px-3 py-2 font-sans text-[12px] outline-none">
                    {(opts as string[]).map(o => <option key={o}>{o}</option>)}
                  </select>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* System */}
      {tab === "System" && (
        <div className="rounded-xl border border-border/50 bg-card p-5 max-w-2xl">
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">System Configuration</p>
          <div className="mt-3 divide-y divide-border/30">
            <SettingRow label="Session Timeout (minutes)">
              <input value={sysSettings.sessionTimeout} onChange={e => setSysSettings(p => ({ ...p, sessionTimeout: e.target.value }))} className="w-20 rounded-lg border border-border/60 bg-muted px-3 py-1.5 font-mono text-[12px] outline-none text-right" />
            </SettingRow>
            <SettingRow label="Date Format">
              <select className="rounded-lg border border-border/60 bg-muted px-3 py-1.5 font-sans text-[12px] outline-none">
                <option>DD/MM/YYYY</option><option>MM/DD/YYYY</option><option>YYYY-MM-DD</option>
              </select>
            </SettingRow>
            <SettingRow label="Max Upload Size">
              <select className="rounded-lg border border-border/60 bg-muted px-3 py-1.5 font-sans text-[12px] outline-none">
                <option>10 MB</option><option>25 MB</option><option>50 MB</option>
              </select>
            </SettingRow>
            <SettingRow label="Currency"><span className="font-mono text-[12px] font-bold text-foreground">INR (₹)</span></SettingRow>
            <SettingRow label="Enable Debug Mode"><Toggle enabled={sysSettings.debugMode} onToggle={() => setSysSettings(p => ({ ...p, debugMode: !p.debugMode }))} /></SettingRow>
            <SettingRow label="Maintenance Mode"><Toggle enabled={sysSettings.maintenanceMode} onToggle={() => setSysSettings(p => ({ ...p, maintenanceMode: !p.maintenanceMode }))} /></SettingRow>
          </div>
        </div>
      )}

      {/* Security */}
      {tab === "Security" && (
        <div className="rounded-xl border border-border/50 bg-card p-5 max-w-2xl">
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Security Settings</p>
          <div className="mt-3 divide-y divide-border/30">
            <SettingRow label="Password Policy">
              <select value={secSettings.passwordPolicy} onChange={e => setSecSettings(p => ({ ...p, passwordPolicy: e.target.value }))} className="rounded-lg border border-border/60 bg-muted px-3 py-1.5 font-sans text-[12px] outline-none">
                <option>Strong</option><option>Medium</option><option>Basic</option>
              </select>
            </SettingRow>
            <SettingRow label="JWT Token Expiry">
              <input value={secSettings.jwtExpiry} onChange={e => setSecSettings(p => ({ ...p, jwtExpiry: e.target.value }))} className="w-24 rounded-lg border border-border/60 bg-muted px-3 py-1.5 font-mono text-[12px] outline-none text-right" />
            </SettingRow>
            <SettingRow label="Require MFA for All Users"><Toggle enabled={secSettings.mfaRequired} onToggle={() => setSecSettings(p => ({ ...p, mfaRequired: !p.mfaRequired }))} /></SettingRow>
            <SettingRow label="Audit Log Retention">
              <select className="rounded-lg border border-border/60 bg-muted px-3 py-1.5 font-sans text-[12px] outline-none">
                <option>7 years (HIPAA)</option><option>5 years</option><option>3 years</option>
              </select>
            </SettingRow>
            <div className="py-3">
              <label className="font-sans text-[10px] font-bold uppercase tracking-[0.12em] text-foreground/45">IP Whitelist (one per line)</label>
              <textarea className="mt-1 w-full rounded-lg border border-border/60 bg-muted px-3 py-2 font-mono text-[11px] outline-none focus:border-border" rows={3} placeholder="192.168.1.0/24&#10;10.0.0.0/8" />
            </div>
          </div>
        </div>
      )}

      {/* Notifications */}
      {tab === "Notifications" && (
        <div className="rounded-xl border border-border/50 bg-card p-5 max-w-2xl">
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.2em] text-foreground/45">Notification Preferences</p>
          <div className="mt-3 divide-y divide-border/30">
            {[
              ["SMS on Admission",    "smsAdmit"],
              ["SMS on Discharge",    "smsDisch"],
              ["SMS Appointment Reminders", "smsReminder"],
              ["Email Financial Reports", "emailReports"],
              ["WhatsApp Notifications",  "whatsapp"],
              ["Critical Clinical Alerts","criticalAlerts"],
            ].map(([l, k]) => (
              <SettingRow key={k} label={l}>
                <Toggle enabled={notifSettings[k as keyof typeof notifSettings]} onToggle={() => setNotifSettings(p => ({ ...p, [k]: !p[k as keyof typeof notifSettings] }))} />
              </SettingRow>
            ))}
          </div>
        </div>
      )}

      {/* Integrations */}
      {tab === "Integrations" && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 max-w-2xl">
          {[
            { key: "abdm",     name: "ABDM / NHA",          sub: "Ayushman Bharat Digital Mission",  cls: "bg-emerald-500/10" },
            { key: "gst",      name: "GST Portal",           sub: "GSTN e-filing integration",        cls: "bg-muted" },
            { key: "razorpay", name: "Razorpay Gateway",     sub: "Online payments & UPI",            cls: "bg-muted" },
            { key: "hl7",      name: "HL7 / FHIR Export",    sub: "Interoperability standard",        cls: "bg-indigo-500/10" },
          ].map(itg => {
            const connected = integrations[itg.key as keyof typeof integrations];
            return (
              <div key={itg.key} className="rounded-xl border border-border/50 bg-card p-4">
                <div className="flex items-start justify-between">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-xl font-display text-[16px] font-black ${itg.cls}`}>
                    {itg.name.charAt(0)}
                  </div>
                  <span className={`rounded-full px-2 py-0.5 font-sans text-[9.5px] font-bold ${connected ? "bg-emerald-600 text-white" : "bg-muted text-foreground/55"}`}>
                    {connected ? "Connected" : "Disconnected"}
                  </span>
                </div>
                <p className="mt-3 font-sans text-[13px] font-semibold text-foreground">{itg.name}</p>
                <p className="mt-0.5 font-sans text-[11px] text-foreground/50">{itg.sub}</p>
                <button
                  onClick={() => setIntegrations(p => ({ ...p, [itg.key]: !p[itg.key as keyof typeof integrations] }))}
                  className={`mt-3 w-full rounded-lg py-2 font-sans text-[12px] font-bold transition-colors ${connected ? "border border-destructive/30 text-destructive hover:bg-destructive/5" : "text-white"}`}
                  style={!connected ? { background: "var(--accent)" } : undefined}
                >
                  {connected ? "Disconnect" : "Connect"}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
