'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/utils/supabase/client';
import { useAuth } from '@/lib/hooks/useAuth';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Shield, User, Camera, Trash2 } from 'lucide-react';

export default function SettingsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const supabase = createClient();
  const [activeTab, setActiveTab] = useState<'profile' | 'security'>('profile');

  // Profile State
  const [displayName, setDisplayName] = useState('');
  const [flair, setFlair] = useState('');
  const [flairColor, setFlairColor] = useState('#8a7b9e');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Security State
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [totpQr, setTotpQr] = useState<string | null>(null);
  const [totpSecret, setTotpSecret] = useState<string | null>(null);
  const [totpCode, setTotpCode] = useState('');
  const [isMfaEnabled, setIsMfaEnabled] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) return router.push('/auth/login');
    if (user) loadProfile();
  }, [user, authLoading]);

  const loadProfile = async () => {
    const { data } = await supabase.from('profiles').select('*').eq('id', user?.id).single();
    if (data) {
      setDisplayName(data.display_name || '');
      setFlair(data.flair || '');
      setFlairColor(data.flair_color || '#8a7b9e');
      setAvatarUrl(data.avatar_url || '');
    }
    
    // Check MFA status
    const { data: mfaData } = await supabase.auth.mfa.listFactors();
    setIsMfaEnabled(mfaData?.totp.length > 0);
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', 'image');

    const res = await fetch('/api/upload', { method: 'POST', body: formData });
    if (res.ok) {
      const { path } = await res.json();
      setAvatarUrl(path);
    }
  };

  const handleSaveProfile = async () => {
    setSavingProfile(true);
    await supabase.from('profiles').update({
      display_name: displayName,
      flair: flair,
      flair_color: flairColor,
      avatar_url: avatarUrl,
    }).eq('id', user?.id);
    setSavingProfile(false);
  };

  const handleEnrollTotp = async () => {
    const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp' });
    if (data) {
      setTotpQr(data.totp.qr_code);
      setTotpSecret(data.id); // Factor ID
    }
  };

  const handleVerifyTotp = async () => {
    if (!totpSecret) return;
    const { data, error } = await supabase.auth.mfa.challengeAndVerify({
      factorId: totpSecret,
      code: totpCode,
    });
    if (!error) {
      setIsMfaEnabled(true);
      setTotpQr(null);
    }
  };

  if (authLoading) return null;

  return (
    <div className="max-w-4xl mx-auto w-full flex flex-col md:flex-row gap-8 py-8 px-4">
      {/* Sidebar Tabs */}
      <div className="w-full md:w-64 flex flex-col gap-2">
        <h1 className="text-xl font-bold text-[var(--color-dusty-lavender-50)] mb-4 px-3">Settings</h1>
        <button 
          onClick={() => setActiveTab('profile')}
          className={`flex items-center gap-3 px-3 py-2.5 rounded-[6px] text-[14px] font-medium transition-ui ${activeTab === 'profile' ? 'bg-[var(--color-vintage-grape-800)] text-[var(--color-dusty-lavender-50)]' : 'text-[var(--color-slate-grey-400)] hover:bg-[var(--color-vintage-grape-900)] hover:text-[var(--color-dusty-lavender-200)]'}`}
        >
          <User size={18} /> Public Profile
        </button>
        <button 
          onClick={() => setActiveTab('security')}
          className={`flex items-center gap-3 px-3 py-2.5 rounded-[6px] text-[14px] font-medium transition-ui ${activeTab === 'security' ? 'bg-[var(--color-vintage-grape-800)] text-[var(--color-dusty-lavender-50)]' : 'text-[var(--color-slate-grey-400)] hover:bg-[var(--color-vintage-grape-900)] hover:text-[var(--color-dusty-lavender-200)]'}`}
        >
          <Shield size={18} /> Security
        </button>
      </div>

      {/* Content Area */}
      <div className="flex-1 bg-[var(--color-dusty-lavender-900)] border border-[var(--color-vintage-grape-700)]/40 rounded-[8px] p-6 md:p-8">
        {activeTab === 'profile' && (
          <div className="flex flex-col gap-8">
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium text-[var(--color-dusty-lavender-300)]">Avatar</label>
              <div className="flex items-center gap-6">
                <div className="w-20 h-20 rounded-full bg-[var(--color-vintage-grape-800)] border border-[var(--color-vintage-grape-700)] overflow-hidden flex items-center justify-center">
                  {avatarUrl ? <img src={`https://pub-your-r2-domain.com/${avatarUrl}`} className="w-full h-full object-cover" alt="Avatar" /> : <User size={32} className="text-[var(--color-slate-grey-500)]" />}
                </div>
                <div className="flex flex-col gap-2">
                  <input type="file" ref={fileInputRef} hidden accept="image/*" onChange={handleAvatarUpload} />
                  <Button variant="secondary" onClick={() => fileInputRef.current?.click()} className="w-fit"><Camera size={16} className="mr-2" /> Upload new image</Button>
                </div>
              </div>
            </div>

            <Input label="Display Name" value={displayName} onChange={e => setDisplayName(e.target.value)} placeholder="e.g. Steve" />
            
            <div className="grid grid-cols-3 gap-4">
              <div className="col-span-2">
                <Input label="Flair Text (Max 30 chars)" value={flair} onChange={e => setFlair(e.target.value)} maxLength={30} placeholder="e.g. Redstone Engineer" />
              </div>
              <div>
                <label className="text-[13px] font-medium text-[var(--color-dusty-lavender-300)] mb-1.5 block">Flair Color</label>
                <div className="flex items-center gap-2 h-10 px-3 border border-[var(--color-vintage-grape-700)]/60 rounded-[6px] bg-[var(--color-vintage-grape-900)]">
                  <input type="color" value={flairColor} onChange={e => setFlairColor(e.target.value)} className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent p-0" />
                  <span className="text-[13px] text-[var(--color-dusty-lavender-200)] uppercase font-mono">{flairColor}</span>
                </div>
              </div>
            </div>

            <Button variant="primary" onClick={handleSaveProfile} disabled={savingProfile} className="w-fit mt-2">
              {savingProfile ? 'Saving...' : 'Save Profile Details'}
            </Button>
          </div>
        )}

        {activeTab === 'security' && (
          <div className="flex flex-col gap-8">
            {/* Password Change */}
            <div>
              <h3 className="text-lg font-bold text-[var(--color-dusty-lavender-50)] mb-4">Change Password</h3>
              <form className="flex flex-col gap-4 max-w-md">
                <Input label="Current Password" type="password" />
                <Input label="New Password" type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} />
                <Button variant="secondary" className="w-fit mt-2">Update Password</Button>
              </form>
            </div>

            <hr className="border-[var(--color-vintage-grape-700)]/40" />

            {/* TOTP */}
            <div>
              <h3 className="text-lg font-bold text-[var(--color-dusty-lavender-50)] mb-4">Two-Factor Authentication (TOTP)</h3>
              {isMfaEnabled ? (
                <div className="flex items-center gap-4 p-4 rounded-[6px] border border-[var(--color-muted-teal-700)] bg-[var(--color-muted-teal-900)]/20">
                  <Shield className="text-[var(--color-muted-teal-400)]" />
                  <div className="flex-1">
                    <p className="text-[14px] font-medium text-[var(--color-dusty-lavender-50)]">Authenticator App is Active</p>
                    <p className="text-[13px] text-[var(--color-slate-grey-300)]">Your account is protected by 2FA.</p>
                  </div>
                  <Button variant="ghost" className="text-[var(--color-brown-red-400)] hover:text-[var(--color-brown-red-300)]">Remove</Button>
                </div>
              ) : totpQr ? (
                <div className="flex flex-col gap-4 max-w-sm">
                  <p className="text-[14px] text-[var(--color-slate-grey-300)]">Scan this QR code with your authenticator app (e.g. Authy, Google Authenticator), then enter the code below to verify.</p>
                  <div className="bg-white p-2 rounded-[8px] w-fit" dangerouslySetInnerHTML={{ __html: totpQr }} />
                  <div className="flex gap-2">
                    <Input placeholder="6-digit code" value={totpCode} onChange={e => setTotpCode(e.target.value)} maxLength={6} />
                    <Button variant="primary" onClick={handleVerifyTotp}>Verify</Button>
                  </div>
                </div>
              ) : (
                <Button variant="secondary" onClick={handleEnrollTotp}>Enroll Authenticator App</Button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}