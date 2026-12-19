'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeftIcon, PencilIcon } from '@heroicons/react/24/outline';

type ProfileData = {
  firstName?: string;
  lastName?: string;
  phone?: string;
  tradingName?: string;
  businessName?: string;
  taxId?: string;
  website?: string;
  address?: string;
  city?: string;
  state?: string;
  postcode?: string;
  country?: string;
};

type AccountData = { email?: string; role?: string; status?: string };

export default function AccountDetailsPage() {
  const [profile, setProfile] = useState<ProfileData>({});
  const [account, setAccount] = useState<AccountData>({});
  const [isLoading, setIsLoading] = useState(true);

  // Personal edit state
  const [editingPersonal, setEditingPersonal] = useState(false);
  const [personalForm, setPersonalForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
  });
  const [personalSaving, setPersonalSaving] = useState(false);
  const [personalMsg, setPersonalMsg] = useState('');

  // Password edit state
  const [editingPassword, setEditingPassword] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState('');

  // Business edit state
  const [editingBusiness, setEditingBusiness] = useState(false);
  const [businessForm, setBusinessForm] = useState<ProfileData>({});
  const [businessSaving, setBusinessSaving] = useState(false);
  const [businessMsg, setBusinessMsg] = useState('');

  useEffect(() => {
    async function fetchData() {
      try {
        const [profileRes, invoiceRes] = await Promise.all([
          fetch('/api/account/profile'),
          fetch('/api/account/invoice'),
        ]);
        if (profileRes.ok) {
          const { profile: p, account: a } = await profileRes.json();
          setProfile(p || {});
          setAccount(a || {});
          setPersonalForm({
            firstName: p?.firstName || '',
            lastName: p?.lastName || '',
            email: a?.email || '',
            phone: p?.phone || '',
          });
        }
        if (invoiceRes.ok) {
          const { invoiceDetails } = await invoiceRes.json();
          const inv = invoiceDetails || {};
          setBusinessForm({
            tradingName: inv.tradingName || '',
            businessName: inv.businessName || '',
            taxId: inv.taxId || '',
            phone: inv.phone || '',
            website: inv.website || '',
            address: inv.address || '',
            city: inv.city || '',
            state: inv.state || '',
            postcode: inv.postcode || '',
            country: inv.country || '',
          });
        }
      } catch (e) {
        console.error(e);
      } finally {
        setIsLoading(false);
      }
    }
    fetchData();
  }, []);

  async function savePersonal() {
    setPersonalSaving(true);
    setPersonalMsg('');
    try {
      const res = await fetch('/api/account/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: personalForm.firstName,
          lastName: personalForm.lastName,
          phone: personalForm.phone,
          email: personalForm.email,
        }),
      });
      if (res.ok) {
        setProfile((p) => ({
          ...p,
          firstName: personalForm.firstName,
          lastName: personalForm.lastName,
          phone: personalForm.phone,
        }));
        setAccount((a) => ({ ...a, email: personalForm.email }));
        setPersonalMsg('Saved successfully');
        setEditingPersonal(false);
      } else {
        const d = await res.json();
        setPersonalMsg(d.error || 'Failed to save');
      }
    } catch {
      setPersonalMsg('Failed to save');
    } finally {
      setPersonalSaving(false);
    }
  }

  async function savePassword() {
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordMsg('Passwords do not match');
      return;
    }
    if (passwordForm.newPassword.length < 8) {
      setPasswordMsg('Password must be at least 8 characters');
      return;
    }
    setPasswordSaving(true);
    setPasswordMsg('');
    try {
      const res = await fetch('/api/account/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword,
        }),
      });
      if (res.ok) {
        setPasswordMsg('Password updated successfully');
        setEditingPassword(false);
        setPasswordForm({
          currentPassword: '',
          newPassword: '',
          confirmPassword: '',
        });
      } else {
        const d = await res.json();
        setPasswordMsg(d.error || 'Failed to update password');
      }
    } catch {
      setPasswordMsg('Failed to update password');
    } finally {
      setPasswordSaving(false);
    }
  }

  async function saveBusiness() {
    setBusinessSaving(true);
    setBusinessMsg('');
    try {
      const res = await fetch('/api/account/invoice', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(businessForm),
      });
      if (res.ok) {
        setBusinessMsg('Saved successfully');
        setEditingBusiness(false);
      } else {
        setBusinessMsg('Failed to save');
      }
    } catch {
      setBusinessMsg('Failed to save');
    } finally {
      setBusinessSaving(false);
    }
  }

  const inputClass =
    'w-full rounded-lg border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder-stone-400 focus:border-[#c49a45] focus:outline-none focus:ring-1 focus:ring-[#c49a45] day:border-[#dfd7ca] day:bg-[#fcfbf9] day:text-[#1a1714] day:placeholder-[#8c8273] day:focus:border-[#9a742f] day:focus:ring-[#9a742f]';
  const labelClass =
    'block text-xs font-medium text-stone-300 mb-1.5 day:text-[#5a5248]';
  const fieldValueClass =
    'text-sm font-medium break-words text-white day:text-[#1a1714]';
  const fieldLabelClass = 'text-xs text-stone-400 mb-1 day:text-[#786e61]';
  const emptyClass = 'text-sm italic text-stone-500 day:text-stone-400';
  const btnClass =
    'inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-white transition hover:border-white/30 hover:bg-white/10 day:border-[#dfd7ca] day:bg-[#eee8dc]/70 day:text-[#1a1714] day:hover:bg-[#e7e0d2]';

  return (
    <div className="day:bg-[#f7f4ee] day:text-[#1a1714] min-h-screen bg-[#0c0b0a] text-white">
      {/* Studio Header */}
      <section className="day:border-[#dfd7ca] day:bg-[#f5f1e8] relative overflow-hidden border-b border-white/10 bg-[#161412]">
        <div className="bg-radial-gradient-to-r pointer-events-none absolute inset-0 from-amber-500/5 via-transparent to-transparent" />
        <div className="relative mx-auto max-w-4xl px-4 py-8 md:px-6 md:py-10 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="day:border-[#9a742f]/30 day:bg-[#9a742f]/10 day:text-[#78541c] mb-2 inline-flex items-center gap-2 rounded-full border border-[#c49a45]/35 bg-[#c49a45]/10 px-3 py-1 text-[11px] font-semibold tracking-widest text-[#c49a45] uppercase">
                Customer Portal · Account Profile
              </div>
              <h1 className="day:text-[#1a1714] font-serif text-3xl font-normal tracking-tight text-white sm:text-4xl lg:text-[40px]">
                Account Details
              </h1>
              <p className="day:text-[#5a5248] mt-2 text-sm text-stone-300">
                {account.email
                  ? `Managing profile for ${account.email}`
                  : 'Update your personal info, login password and business details'}
              </p>
            </div>
            <Link
              href="/my-account"
              className="day:border-[#dfd7ca] day:bg-[#eee8dc]/70 day:text-[#1a1714] day:hover:bg-[#e7e0d2] inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-white transition hover:border-white/30 hover:bg-white/10"
            >
              <ArrowLeftIcon className="h-4 w-4" />
              <span>Back to Designs</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Main Form Content */}
      <main className="mx-auto max-w-4xl px-4 pt-6 pb-20 md:px-6 md:pt-8 lg:px-8">
        {isLoading ? (
          <div className="day:border-[#dfd7ca] day:bg-white day:shadow-[0_8px_24px_rgba(40,30,20,0.06)] rounded-xl border border-white/10 bg-[#161412] p-12 text-center">
            <div className="day:border-[#9a742f] mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[#c49a45] border-t-transparent" />
            <p className="day:text-[#5a5248] mt-4 text-sm text-stone-300">
              Loading account details…
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Personal Details Card */}
            <section className="day:border-[#dfd7ca] day:bg-white day:shadow-[0_8px_24px_rgba(40,30,20,0.06)] rounded-xl border border-white/10 bg-[#161412] p-6">
              <div className="day:border-[#dfd7ca] mb-5 flex items-center justify-between gap-3 border-b border-white/10 pb-4">
                <div>
                  <h2 className="day:text-[#1a1714] font-serif text-xl font-normal text-white">
                    Personal Details
                  </h2>
                  <p className="day:text-[#786e61] mt-1 text-xs text-stone-400">
                    Your contact information associated with orders and quotes
                  </p>
                </div>
                {!editingPersonal && (
                  <button
                    onClick={() => {
                      setEditingPersonal(true);
                      setPersonalMsg('');
                    }}
                    className={btnClass}
                    aria-label="Edit personal details"
                  >
                    <PencilIcon className="day:text-[#9a742f] h-3.5 w-3.5 text-[#c49a45]" />
                    <span>Edit</span>
                  </button>
                )}
              </div>

              {editingPersonal ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className={labelClass}>First Name</label>
                      <input
                        className={inputClass}
                        value={personalForm.firstName}
                        onChange={(e) =>
                          setPersonalForm((f) => ({
                            ...f,
                            firstName: e.target.value,
                          }))
                        }
                        placeholder="John"
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Last Name</label>
                      <input
                        className={inputClass}
                        value={personalForm.lastName}
                        onChange={(e) =>
                          setPersonalForm((f) => ({
                            ...f,
                            lastName: e.target.value,
                          }))
                        }
                        placeholder="Doe"
                      />
                    </div>
                  </div>
                  <div>
                    <label className={labelClass}>Email Address</label>
                    <input
                      className={inputClass}
                      type="email"
                      value={personalForm.email}
                      onChange={(e) =>
                        setPersonalForm((f) => ({
                          ...f,
                          email: e.target.value,
                        }))
                      }
                      placeholder="john@example.com"
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Phone Number</label>
                    <input
                      className={inputClass}
                      value={personalForm.phone}
                      onChange={(e) =>
                        setPersonalForm((f) => ({
                          ...f,
                          phone: e.target.value,
                        }))
                      }
                      placeholder="+61 400 000 000"
                    />
                  </div>
                  {personalMsg && (
                    <p
                      className={`text-xs font-medium ${personalMsg.includes('success') ? 'day:text-emerald-600 text-emerald-400' : 'day:text-rose-600 text-rose-400'}`}
                    >
                      {personalMsg}
                    </p>
                  )}
                  <div className="flex gap-3 pt-2">
                    <button
                      onClick={savePersonal}
                      disabled={personalSaving}
                      className="day:border-[#9a742f] day:bg-[#9a742f] day:text-white day:hover:bg-[#856325] inline-flex items-center justify-center rounded-lg border border-[#c49a45] bg-[#c49a45] px-4 py-2 text-xs font-semibold text-[#121110] transition hover:bg-[#d5ad55] disabled:opacity-50"
                    >
                      {personalSaving ? 'Saving…' : 'Save Changes'}
                    </button>
                    <button
                      onClick={() => {
                        setEditingPersonal(false);
                        setPersonalMsg('');
                      }}
                      className="day:border-[#dfd7ca] day:bg-[#eee8dc]/70 day:text-[#1a1714] day:hover:bg-[#e7e0d2] inline-flex items-center justify-center rounded-lg border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-medium text-white transition hover:border-white/30 hover:bg-white/10"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <dl className="grid grid-cols-1 gap-y-4 sm:grid-cols-2 sm:gap-x-8">
                  <div>
                    <dt className={fieldLabelClass}>First Name</dt>
                    <dd
                      className={
                        profile.firstName ? fieldValueClass : emptyClass
                      }
                    >
                      {profile.firstName || 'Not provided'}
                    </dd>
                  </div>
                  <div>
                    <dt className={fieldLabelClass}>Last Name</dt>
                    <dd
                      className={
                        profile.lastName ? fieldValueClass : emptyClass
                      }
                    >
                      {profile.lastName || 'Not provided'}
                    </dd>
                  </div>
                  <div>
                    <dt className={fieldLabelClass}>Email Address</dt>
                    <dd
                      className={account.email ? fieldValueClass : emptyClass}
                    >
                      {account.email || 'Not provided'}
                    </dd>
                  </div>
                  <div>
                    <dt className={fieldLabelClass}>Phone Number</dt>
                    <dd
                      className={profile.phone ? fieldValueClass : emptyClass}
                    >
                      {profile.phone || 'Not provided'}
                    </dd>
                  </div>
                  <div>
                    <dt className={fieldLabelClass}>Account Role</dt>
                    <dd className={account.role ? fieldValueClass : emptyClass}>
                      {account.role || 'Customer'}
                    </dd>
                  </div>
                  <div>
                    <dt className={fieldLabelClass}>Status</dt>
                    <dd>
                      {account.status ? (
                        <span className="day:border-emerald-600/30 day:bg-emerald-50 day:text-emerald-700 inline-block rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-400">
                          {account.status}
                        </span>
                      ) : (
                        <span className={emptyClass}>Active</span>
                      )}
                    </dd>
                  </div>
                </dl>
              )}
            </section>

            {/* Password Card */}
            <section className="day:border-[#dfd7ca] day:bg-white day:shadow-[0_8px_24px_rgba(40,30,20,0.06)] rounded-xl border border-white/10 bg-[#161412] p-6">
              <div className="day:border-[#dfd7ca] mb-5 border-b border-white/10 pb-4">
                <h2 className="day:text-[#1a1714] font-serif text-xl font-normal text-white">
                  Password &amp; Security
                </h2>
                <p className="day:text-[#786e61] mt-1 text-xs text-stone-400">
                  Ensure your account is protected with a strong password
                </p>
              </div>

              {editingPassword ? (
                <div className="space-y-4">
                  <div>
                    <label className={labelClass}>Current Password</label>
                    <input
                      className={inputClass}
                      type="password"
                      value={passwordForm.currentPassword}
                      onChange={(e) =>
                        setPasswordForm((f) => ({
                          ...f,
                          currentPassword: e.target.value,
                        }))
                      }
                      placeholder="••••••••••••"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className={labelClass}>New Password</label>
                      <input
                        className={inputClass}
                        type="password"
                        value={passwordForm.newPassword}
                        onChange={(e) =>
                          setPasswordForm((f) => ({
                            ...f,
                            newPassword: e.target.value,
                          }))
                        }
                        placeholder="At least 8 characters"
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Confirm New Password</label>
                      <input
                        className={inputClass}
                        type="password"
                        value={passwordForm.confirmPassword}
                        onChange={(e) =>
                          setPasswordForm((f) => ({
                            ...f,
                            confirmPassword: e.target.value,
                          }))
                        }
                        placeholder="Repeat new password"
                      />
                    </div>
                  </div>
                  {passwordMsg && (
                    <p
                      className={`text-xs font-medium ${passwordMsg.includes('success') ? 'day:text-emerald-600 text-emerald-400' : 'day:text-rose-600 text-rose-400'}`}
                    >
                      {passwordMsg}
                    </p>
                  )}
                  <div className="flex gap-3 pt-2">
                    <button
                      onClick={savePassword}
                      disabled={passwordSaving}
                      className="day:border-[#9a742f] day:bg-[#9a742f] day:text-white day:hover:bg-[#856325] inline-flex items-center justify-center rounded-lg border border-[#c49a45] bg-[#c49a45] px-4 py-2 text-xs font-semibold text-[#121110] transition hover:bg-[#d5ad55] disabled:opacity-50"
                    >
                      {passwordSaving ? 'Updating…' : 'Update Password'}
                    </button>
                    <button
                      onClick={() => {
                        setEditingPassword(false);
                        setPasswordMsg('');
                        setPasswordForm({
                          currentPassword: '',
                          newPassword: '',
                          confirmPassword: '',
                        });
                      }}
                      className="day:border-[#dfd7ca] day:bg-[#eee8dc]/70 day:text-[#1a1714] day:hover:bg-[#e7e0d2] inline-flex items-center justify-center rounded-lg border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-medium text-white transition hover:border-white/30 hover:bg-white/10"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <span className="day:text-[#786e61] font-mono text-sm tracking-[0.25em] text-stone-400">
                      ••••••••••••
                    </span>
                    <p className="day:text-stone-400 mt-1 text-xs text-stone-500">
                      Password was last updated previously
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setEditingPassword(true);
                      setPasswordMsg('');
                    }}
                    className={btnClass}
                  >
                    <PencilIcon className="day:text-[#9a742f] h-3.5 w-3.5 text-[#c49a45]" />
                    <span>Change Password</span>
                  </button>
                </div>
              )}
            </section>

            {/* Business Details Card */}
            <section className="day:border-[#dfd7ca] day:bg-white day:shadow-[0_8px_24px_rgba(40,30,20,0.06)] rounded-xl border border-white/10 bg-[#161412] p-6">
              <div className="day:border-[#dfd7ca] mb-5 flex items-center justify-between gap-3 border-b border-white/10 pb-4">
                <div>
                  <h2 className="day:text-[#1a1714] font-serif text-xl font-normal text-white">
                    Business &amp; Invoice Details
                  </h2>
                  <p className="day:text-[#786e61] mt-1 text-xs text-stone-400">
                    Optional business details for tax invoices and billing
                  </p>
                </div>
                {!editingBusiness && (
                  <button
                    onClick={() => {
                      setEditingBusiness(true);
                      setBusinessMsg('');
                    }}
                    className={btnClass}
                    aria-label="Edit business and invoice details"
                  >
                    <PencilIcon className="day:text-[#9a742f] h-3.5 w-3.5 text-[#c49a45]" />
                    <span>Edit</span>
                  </button>
                )}
              </div>

              {editingBusiness ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className={labelClass}>Trading Name</label>
                      <input
                        className={inputClass}
                        value={businessForm.tradingName || ''}
                        onChange={(e) =>
                          setBusinessForm((f) => ({
                            ...f,
                            tradingName: e.target.value,
                          }))
                        }
                        placeholder="Acme Co."
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Business Name</label>
                      <input
                        className={inputClass}
                        value={businessForm.businessName || ''}
                        onChange={(e) =>
                          setBusinessForm((f) => ({
                            ...f,
                            businessName: e.target.value,
                          }))
                        }
                        placeholder="Acme Pty Ltd"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className={labelClass}>ABN / Tax ID</label>
                      <input
                        className={inputClass}
                        value={businessForm.taxId || ''}
                        onChange={(e) =>
                          setBusinessForm((f) => ({
                            ...f,
                            taxId: e.target.value,
                          }))
                        }
                        placeholder="12 345 678 901"
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Business Phone</label>
                      <input
                        className={inputClass}
                        value={businessForm.phone || ''}
                        onChange={(e) =>
                          setBusinessForm((f) => ({
                            ...f,
                            phone: e.target.value,
                          }))
                        }
                        placeholder="+61 2 0000 0000"
                      />
                    </div>
                  </div>
                  <div>
                    <label className={labelClass}>Website</label>
                    <input
                      className={inputClass}
                      value={businessForm.website || ''}
                      onChange={(e) =>
                        setBusinessForm((f) => ({
                          ...f,
                          website: e.target.value,
                        }))
                      }
                      placeholder="https://example.com.au"
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Street Address</label>
                    <input
                      className={inputClass}
                      value={businessForm.address || ''}
                      onChange={(e) =>
                        setBusinessForm((f) => ({
                          ...f,
                          address: e.target.value,
                        }))
                      }
                      placeholder="123 Example Street"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <label className={labelClass}>City</label>
                      <input
                        className={inputClass}
                        value={businessForm.city || ''}
                        onChange={(e) =>
                          setBusinessForm((f) => ({
                            ...f,
                            city: e.target.value,
                          }))
                        }
                        placeholder="Sydney"
                      />
                    </div>
                    <div>
                      <label className={labelClass}>State</label>
                      <input
                        className={inputClass}
                        value={businessForm.state || ''}
                        onChange={(e) =>
                          setBusinessForm((f) => ({
                            ...f,
                            state: e.target.value,
                          }))
                        }
                        placeholder="NSW"
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Postcode</label>
                      <input
                        className={inputClass}
                        value={businessForm.postcode || ''}
                        onChange={(e) =>
                          setBusinessForm((f) => ({
                            ...f,
                            postcode: e.target.value,
                          }))
                        }
                        placeholder="2000"
                      />
                    </div>
                  </div>
                  <div>
                    <label className={labelClass}>Country</label>
                    <input
                      className={inputClass}
                      value={businessForm.country || ''}
                      onChange={(e) =>
                        setBusinessForm((f) => ({
                          ...f,
                          country: e.target.value,
                        }))
                      }
                      placeholder="Australia"
                    />
                  </div>
                  {businessMsg && (
                    <p
                      className={`text-xs font-medium ${businessMsg.includes('success') ? 'day:text-emerald-600 text-emerald-400' : 'day:text-rose-600 text-rose-400'}`}
                    >
                      {businessMsg}
                    </p>
                  )}
                  <div className="flex gap-3 pt-2">
                    <button
                      onClick={saveBusiness}
                      disabled={businessSaving}
                      className="day:border-[#9a742f] day:bg-[#9a742f] day:text-white day:hover:bg-[#856325] inline-flex items-center justify-center rounded-lg border border-[#c49a45] bg-[#c49a45] px-4 py-2 text-xs font-semibold text-[#121110] transition hover:bg-[#d5ad55] disabled:opacity-50"
                    >
                      {businessSaving ? 'Saving…' : 'Save Changes'}
                    </button>
                    <button
                      onClick={() => {
                        setEditingBusiness(false);
                        setBusinessMsg('');
                      }}
                      className="day:border-[#dfd7ca] day:bg-[#eee8dc]/70 day:text-[#1a1714] day:hover:bg-[#e7e0d2] inline-flex items-center justify-center rounded-lg border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-medium text-white transition hover:border-white/30 hover:bg-white/10"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <dl className="grid grid-cols-1 gap-y-4 sm:grid-cols-2 sm:gap-x-8">
                  <div>
                    <dt className={fieldLabelClass}>Trading Name</dt>
                    <dd
                      className={
                        businessForm.tradingName ? fieldValueClass : emptyClass
                      }
                    >
                      {businessForm.tradingName || 'Not provided'}
                    </dd>
                  </div>
                  <div>
                    <dt className={fieldLabelClass}>Business Name</dt>
                    <dd
                      className={
                        businessForm.businessName ? fieldValueClass : emptyClass
                      }
                    >
                      {businessForm.businessName || 'Not provided'}
                    </dd>
                  </div>
                  <div>
                    <dt className={fieldLabelClass}>ABN / Tax ID</dt>
                    <dd
                      className={
                        businessForm.taxId ? fieldValueClass : emptyClass
                      }
                    >
                      {businessForm.taxId || 'Not provided'}
                    </dd>
                  </div>
                  <div>
                    <dt className={fieldLabelClass}>Business Phone</dt>
                    <dd
                      className={
                        businessForm.phone ? fieldValueClass : emptyClass
                      }
                    >
                      {businessForm.phone || 'Not provided'}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className={fieldLabelClass}>Website</dt>
                    <dd
                      className={
                        businessForm.website ? fieldValueClass : emptyClass
                      }
                    >
                      {businessForm.website || 'Not provided'}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className={fieldLabelClass}>Street Address</dt>
                    <dd
                      className={
                        businessForm.address ? fieldValueClass : emptyClass
                      }
                    >
                      {businessForm.address || 'Not provided'}
                    </dd>
                  </div>
                  <div>
                    <dt className={fieldLabelClass}>City</dt>
                    <dd
                      className={
                        businessForm.city ? fieldValueClass : emptyClass
                      }
                    >
                      {businessForm.city || 'Not provided'}
                    </dd>
                  </div>
                  <div>
                    <dt className={fieldLabelClass}>State &amp; Postcode</dt>
                    <dd
                      className={
                        businessForm.state || businessForm.postcode
                          ? fieldValueClass
                          : emptyClass
                      }
                    >
                      {[businessForm.state, businessForm.postcode]
                        .filter(Boolean)
                        .join(' ') || 'Not provided'}
                    </dd>
                  </div>
                  <div>
                    <dt className={fieldLabelClass}>Country</dt>
                    <dd
                      className={
                        businessForm.country ? fieldValueClass : emptyClass
                      }
                    >
                      {businessForm.country || 'Not provided'}
                    </dd>
                  </div>
                </dl>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
