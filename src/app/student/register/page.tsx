"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/icon";
import { RoleLoginPing } from "@/components/role-login-ping";
import { fileToDataUrl, postJson } from "@/lib/client-api";

const inputClasses =
  "w-full px-gutter-md py-2.5 rounded bg-light-surface border border-light-outline-variant text-light-on-surface font-body text-body-md placeholder:text-light-on-surface-variant/60 focus:border-light-secondary focus:ring-1 focus:ring-light-secondary focus:outline-none transition-colors duration-150 ease-out";
const selectClasses =
  "w-full appearance-none px-gutter-md py-2.5 pr-10 rounded bg-light-surface border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-secondary focus:ring-1 focus:ring-light-secondary focus:outline-none transition-colors duration-150 ease-out";

function PasswordField({ id, name, label, placeholder }: { id: string; name: string; label: string; placeholder: string }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="flex flex-col gap-gutter-xs">
      <label htmlFor={id} className="font-label text-label-md text-light-primary">{label}</label>
      <div className="relative flex items-center">
        <input id={id} name={name} type={visible ? "text" : "password"} autoComplete="new-password" placeholder={placeholder} required className={inputClasses + " pl-gutter-md pr-10"} />
        <button type="button" onClick={() => setVisible((v) => !v)} aria-label={"Toggle " + label.toLowerCase() + " visibility"} className="absolute right-2.5 rounded p-1 text-light-on-surface-variant hover:text-light-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-secondary">
          <Icon name={visible ? "visibility_off" : "visibility"} className="text-body-lg" />
        </button>
      </div>
    </div>
  );
}

export default function StudentRegisterPage() {
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  return (
    <div className="flex min-h-screen flex-col bg-light-surface">
      <RoleLoginPing role="student" />
      <header className="sticky top-0 z-30 border-b border-light-outline-variant bg-light-surface">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-gutter-md px-gutter-md sm:px-gutter-lg lg:px-gutter-xl">
          <Link href="/" className="flex shrink-0 items-center gap-gutter-sm rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-secondary">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-light-primary text-light-on-primary"><Icon name="school" className="text-headline-sm" /></span>
            <span className="font-headline text-headline-sm tracking-tight text-light-primary">BIIT JOB FAIR</span>
          </Link>
          <Link href="/" className="inline-flex shrink-0 items-center gap-gutter-xs rounded border border-light-outline-variant bg-light-surface px-gutter-md py-2 font-label text-label-md text-light-primary transition-colors duration-150 ease-out hover:border-light-primary hover:bg-light-surface-container-low focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-secondary">
            <Icon name="arrow_back" className="text-body-lg" /><span>Back to Home</span>
          </Link>
        </div>
      </header>
      <main className="flex-1 bg-light-surface-container-low py-gutter-xl sm:py-section">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-gutter-xl px-gutter-md sm:px-gutter-lg lg:grid-cols-12 lg:px-gutter-xl">
          <section aria-labelledby="registration-heading" className="flex flex-col gap-gutter-lg rounded-lg border border-light-outline-variant bg-light-surface p-gutter-lg sm:p-gutter-xl lg:col-span-7">
            <div className="flex flex-col gap-gutter-xs">
              <h1 id="registration-heading" className="text-balance font-display text-headline-lg-mobile text-light-primary md:text-headline-lg">Create Your Student Account</h1>
              <p className="text-pretty font-body text-body-md text-light-on-surface-variant">Join the job fair and connect with leading companies.</p>
            </div>
            <form onSubmit={async (e) => { e.preventDefault(); const form = e.currentTarget; const data = new FormData(form); const degrees: Record<string, string> = { BSCS: "BS Computer Science", BSSE: "BS Software Engineering", BSAI: "BS Artificial Intelligence", BSDS: "BS Data Science", BBA: "BBA / Management Sciences" }; const semesters: Record<string, string> = { "5": "5th Semester", "6": "6th Semester", "7": "7th Semester", "8": "8th Semester", graduate: "Graduated" }; const photo = form.querySelector<HTMLInputElement>('#profile-photo')?.files?.[0]; const result = await postJson('/api/auth/register', { role: 'student', fullName: String(data.get('full_name') ?? ''), email: String(data.get('email') ?? ''), phone: String(data.get('phone') ?? ''), university: String(data.get('university') ?? ''), degreeProgram: degrees[String(data.get('degree') ?? '')] ?? String(data.get('degree') ?? ''), currentSemester: semesters[String(data.get('semester') ?? '')] ?? String(data.get('semester') ?? ''), password: String(data.get('password') ?? ''), confirmPassword: String(data.get('confirm_password') ?? ''), photoUrl: await fileToDataUrl(photo) }); if (result.ok) { window.location.replace('/student/dashboard'); return; } window.alert(result.message); }} className="flex flex-col gap-gutter-md">
              <div className="flex flex-wrap items-center justify-between gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-low p-gutter-md">
                <div className="flex items-center gap-gutter-md">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-light-outline-variant bg-light-secondary-container text-light-on-secondary-container">
                    {photoUrl ? <Image src={photoUrl} alt="Selected profile preview" width={56} height={56} unoptimized className="h-full w-full object-cover" /> : <Icon name="person" className="text-headline-md" />}
                  </div>
                  <div className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-light-primary">Profile Photo (Optional)</span>
                    <span className="font-body text-body-sm text-light-on-surface-variant">JPG or PNG, up to 2 MB</span>
                  </div>
                </div>
                <label htmlFor="profile-photo" className="inline-flex cursor-pointer items-center gap-gutter-xs rounded border border-light-outline-variant bg-light-surface px-gutter-md py-2 font-label text-label-md text-light-primary transition-colors duration-150 ease-out hover:border-light-primary hover:bg-light-surface-container">
                  <Icon name="upload" className="text-body-lg" /><span>Upload Photo</span>
                  <input id="profile-photo" name="profile_photo" type="file" accept="image/png, image/jpeg" className="sr-only" onChange={(e) => { const file = e.target.files?.[0]; if (file) setPhotoUrl(URL.createObjectURL(file)); }} />
                </label>
              </div>
              <div className="flex flex-col gap-gutter-xs"><label htmlFor="full-name" className="font-label text-label-md text-light-primary">Full Name</label><input id="full-name" name="full_name" type="text" autoComplete="name" placeholder="Ayesha Siddiqui" required className={inputClasses} /></div>
              <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
                <div className="flex flex-col gap-gutter-xs"><label htmlFor="email" className="font-label text-label-md text-light-primary">Email Address</label><input id="email" name="email" type="email" autoComplete="email" placeholder="ayesha.siddiqui@biit.edu.pk" required className={inputClasses} /></div>
                <div className="flex flex-col gap-gutter-xs"><label htmlFor="phone" className="font-label text-label-md text-light-primary">Phone Number</label><input id="phone" name="phone" type="tel" autoComplete="tel" placeholder="+92 300 1234567" required className={inputClasses} /></div>
              </div>
              <div className="flex flex-col gap-gutter-xs"><label htmlFor="university" className="font-label text-label-md text-light-primary">University / Institute</label><input id="university" name="university" type="text" defaultValue="Barani Institute of Information Technology (BIIT)" required className={inputClasses} /></div>
              <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
                <div className="flex flex-col gap-gutter-xs"><label htmlFor="degree" className="font-label text-label-md text-light-primary">Degree Program</label><div className="relative"><select id="degree" name="degree" required defaultValue="" className={selectClasses}><option value="" disabled>Select degree program</option><option value="BSCS">BS Computer Science (BSCS)</option><option value="BSSE">BS Software Engineering (BSSE)</option><option value="BSAI">BS Artificial Intelligence (BSAI)</option><option value="BSDS">BS Data Science (BSDS)</option><option value="BBA">BBA / Management Sciences</option></select><Icon name="expand_more" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-body-lg text-light-on-surface-variant" /></div></div>
                <div className="flex flex-col gap-gutter-xs"><label htmlFor="semester" className="font-label text-label-md text-light-primary">Current Semester</label><div className="relative"><select id="semester" name="semester" required defaultValue="" className={selectClasses}><option value="" disabled>Select current semester</option><option value="5">5th Semester</option><option value="6">6th Semester</option><option value="7">7th Semester</option><option value="8">8th Semester (Final Year)</option><option value="graduate">Recent Graduate</option></select><Icon name="expand_more" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-body-lg text-light-on-surface-variant" /></div></div>
              </div>
              <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
                <PasswordField id="password" name="password" label="Password" placeholder="Create a password" />
                <PasswordField id="confirm-password" name="confirm_password" label="Confirm Password" placeholder="Re-enter password" />
              </div>
              <div className="flex items-start gap-gutter-sm pt-gutter-xs">
                <input id="terms" name="terms" type="checkbox" required className="mt-1 h-4 w-4 rounded-sm border-light-outline-variant accent-light-primary focus:ring-light-secondary" />
                <label htmlFor="terms" className="font-body text-body-sm text-light-on-surface-variant">I agree to the <a href="#terms" className="font-label text-light-secondary underline hover:text-light-primary">Terms and Conditions</a> and <a href="#privacy" className="font-label text-light-secondary underline hover:text-light-primary">Privacy Policy</a> of BIIT Job Fair.</label>
              </div>
              <button type="submit" className="inline-flex w-full items-center justify-center gap-gutter-sm rounded bg-light-primary px-gutter-lg py-3 font-label text-label-lg text-light-on-primary transition-colors duration-150 ease-out hover:bg-light-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-secondary">Create Account</button>
              <div className="flex flex-col items-center justify-between gap-gutter-sm border-t border-light-outline-variant/60 pt-gutter-sm sm:flex-row">
                <p className="font-body text-body-sm text-light-on-surface-variant">Already have an account? <Link href="/student/login" className="font-label text-label-md text-light-secondary transition-colors duration-150 ease-out hover:text-light-primary">Login</Link></p>
                <Link href="/" className="font-label text-label-md text-light-primary transition-colors duration-150 ease-out hover:text-light-secondary">Back to Home</Link>
              </div>
            </form>
          </section>
          <aside aria-label="Student portal benefits" className="flex flex-col gap-gutter-lg rounded-lg border border-light-outline-variant bg-light-surface p-gutter-lg sm:p-gutter-xl lg:sticky lg:top-24 lg:col-span-5">
            <div className="flex flex-col items-start gap-gutter-sm">
              <span role="status" className="inline-flex items-center gap-gutter-sm rounded-full bg-light-secondary-container px-3 py-1 font-label text-label-sm text-light-on-secondary-container"><span className="h-2 w-2 rounded-full bg-light-secondary" aria-hidden="true" /><span>Spring 2026 Student Portal</span></span>
              <h2 className="font-headline text-headline-md text-light-primary">Launch Your Career at BIIT</h2>
            </div>
            <div className="overflow-hidden rounded-md border border-light-outline-variant bg-light-surface-container-low"><Image src="/student-portal.png" alt="Student launching their career through the BIIT Job Fair portal" width={1200} height={896} className="h-auto w-full" /></div>
            <ul className="flex flex-col gap-gutter-md">
              {["Apply directly to 85+ verified technology and enterprise employers.","Showcase your degree track, semester, and resume to campus recruiters.","Receive interview slot updates and placement notifications in one place."].map((benefit) => (
                <li key={benefit} className="flex items-start gap-gutter-sm"><Icon name="check_circle" className="shrink-0 text-headline-sm text-light-secondary" /><span className="font-body text-body-sm text-light-on-surface-variant">{benefit}</span></li>
              ))}
            </ul>
          </aside>
        </div>
      </main>
    </div>
  );
}
