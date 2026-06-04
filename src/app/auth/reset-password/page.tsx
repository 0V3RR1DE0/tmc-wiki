'use client';

import { useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/utils/supabase/client';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { AlertCircle, CheckCircle2 } from 'lucide-react';

export default function ResetPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const supabase = createClient();

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/update-password`,
    });

    if (error) setError(error.message);
    else setIsSubmitted(true);
    
    setLoading(false);
  };

  if (isSubmitted) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-12rem)] px-4">
        <div className="w-full max-w-md bg-[var(--color-dusty-lavender-900)] border border-[var(--color-vintage-grape-700)]/40 rounded-[8px] p-8 text-center flex flex-col items-center gap-4">
          <CheckCircle2 size={48} className="text-[var(--color-honeydew-500)] mb-2" />
          <h1 className="text-2xl font-bold text-[var(--color-dusty-lavender-50)]">Check your email</h1>
          <p className="text-[14px] text-[var(--color-slate-grey-300)]">
            If an account exists for <span className="text-[var(--color-dusty-lavender-200)] font-medium">{email}</span>, you will receive a password reset link shortly.
          </p>
          <Link href="/auth/login" className="mt-4 w-full">
            <Button variant="secondary" className="w-full">Return to sign in</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-12rem)] px-4">
      <div className="w-full max-w-md bg-[var(--color-dusty-lavender-900)] border border-[var(--color-vintage-grape-700)]/40 rounded-[8px] p-8">
        <h1 className="text-2xl font-bold text-[var(--color-dusty-lavender-50)] mb-2 text-center">Reset Password</h1>
        <p className="text-[14px] text-[var(--color-slate-grey-300)] mb-6 text-center">
          Enter your email address and we&apos;ll send you a link to reset your password.
        </p>

        {error && (
          <div className="mb-6 p-3 rounded-[6px] bg-[var(--color-brown-red-900)]/50 border border-[var(--color-brown-red-700)] flex items-start gap-2 text-[var(--color-brown-red-200)] text-[13px]">
            <AlertCircle size={16} className="shrink-0 mt-0.5" />
            <p>{error}</p>
          </div>
        )}

        <form onSubmit={handleReset} className="flex flex-col gap-4">
          <Input 
            label="Email address" 
            type="email" 
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="steve@example.com"
          />
          <Button type="submit" variant="primary" className="w-full mt-2" disabled={loading}>
            {loading ? 'Sending link...' : 'Send reset link'}
          </Button>
        </form>
      </div>
    </div>
  );
}