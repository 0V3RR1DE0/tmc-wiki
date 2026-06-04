'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Github, Gitlab, AlertCircle } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    } else {
      router.push('/');
      router.refresh();
    }
  };

  const handleOAuthLogin = async (provider: 'github' | 'gitlab') => {
    setError(null);
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) setError(error.message);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-12rem)] px-4">
      <div className="w-full max-w-md bg-[var(--color-dusty-lavender-900)] border border-[var(--color-vintage-grape-700)]/40 rounded-[8px] p-8 shadow-xl">
        <div className="flex flex-col items-center text-center mb-8 gap-2">
          <h1 className="text-2xl font-heading font-bold text-[var(--color-dusty-lavender-50)]">
            Welcome back
          </h1>
          <p className="text-[14px] text-[var(--color-slate-grey-300)]">
            Sign in to your TMC Archive account
          </p>
        </div>

        {error && (
          <div className="mb-6 p-3 rounded-[6px] bg-[var(--color-brown-red-900)]/50 border border-[var(--color-brown-red-700)] flex items-start gap-2.5 text-[var(--color-brown-red-200)] text-[13px]">
            <AlertCircle size={16} className="shrink-0 mt-0.5" />
            <p>{error}</p>
          </div>
        )}

        <div className="flex flex-col gap-3 mb-6">
          <Button 
            variant="secondary" 
            type="button" 
            className="w-full gap-2"
            onClick={() => handleOAuthLogin('github')}
          >
            <Github size={18} /> Continue with GitHub
          </Button>
          <Button 
            variant="secondary" 
            type="button" 
            className="w-full gap-2"
            onClick={() => handleOAuthLogin('gitlab')}
          >
            <Gitlab size={18} /> Continue with GitLab
          </Button>
        </div>

        <div className="relative flex items-center mb-6">
          <div className="flex-grow border-t border-[var(--color-vintage-grape-700)]/40"></div>
          <span className="flex-shrink-0 px-4 text-[12px] uppercase tracking-wider text-[var(--color-slate-grey-400)] font-medium">Or</span>
          <div className="flex-grow border-t border-[var(--color-vintage-grape-700)]/40"></div>
        </div>

        <form onSubmit={handleEmailLogin} className="flex flex-col gap-4">
          <Input 
            label="Email address" 
            type="email" 
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="steve@example.com"
          />
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label className="text-[13px] font-medium text-[var(--color-dusty-lavender-300)]">Password</label>
              <Link href="/auth/reset-password" className="text-[12px] text-[var(--color-muted-teal-400)] hover:text-[var(--color-muted-teal-300)] transition-ui">
                Forgot password?
              </Link>
            </div>
            <Input 
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="••••••••"
            />
          </div>
          
          <Button type="submit" variant="primary" className="w-full mt-2" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign in'}
          </Button>
        </form>

        <p className="mt-6 text-center text-[13px] text-[var(--color-slate-grey-300)]">
          Don&apos;t have an account?{' '}
          <Link href="/auth/register" className="text-[var(--color-muted-teal-400)] hover:text-[var(--color-muted-teal-300)] transition-ui font-medium">
            Sign up
          </Link>
        </p>
      </div>
    </div>
  );
}