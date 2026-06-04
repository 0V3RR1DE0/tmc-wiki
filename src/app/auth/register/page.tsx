'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Github, Gitlab, AlertCircle, CheckCircle2 } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export default function RegisterPage() {
  const supabase = createClient();
  
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const validateForm = () => {
    const usernameRegex = /^[a-z0-9-]{3,20}$/;
    if (!usernameRegex.test(username)) {
      return "Username must be 3-20 characters, lowercase alphanumeric or hyphens only.";
    }
    if (password.length < 8) {
      return "Password must be at least 8 characters long.";
    }
    if (password !== confirmPassword) {
      return "Passwords do not match.";
    }
    return null;
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    
    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          username: username,
        },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    } else {
      setIsSubmitted(true);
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

  if (isSubmitted) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-12rem)] px-4">
        <div className="w-full max-w-md bg-[var(--color-dusty-lavender-900)] border border-[var(--color-vintage-grape-700)]/40 rounded-[8px] p-8 shadow-xl text-center flex flex-col items-center gap-4">
          <CheckCircle2 size={48} className="text-[var(--color-honeydew-500)] mb-2" />
          <h1 className="text-2xl font-heading font-bold text-[var(--color-dusty-lavender-50)]">
            Check your email
          </h1>
          <p className="text-[14px] text-[var(--color-slate-grey-300)] leading-relaxed">
            We&apos;ve sent a verification link to <span className="text-[var(--color-dusty-lavender-200)] font-medium">{email}</span>. Please check your inbox to confirm your account.
          </p>
          <Link href="/auth/login" className="mt-4 w-full">
            <Button variant="secondary" className="w-full">Return to sign in</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-12rem)] px-4 py-12">
      <div className="w-full max-w-md bg-[var(--color-dusty-lavender-900)] border border-[var(--color-vintage-grape-700)]/40 rounded-[8px] p-8 shadow-xl">
        <div className="flex flex-col items-center text-center mb-8 gap-2">
          <h1 className="text-2xl font-heading font-bold text-[var(--color-dusty-lavender-50)]">
            Create an account
          </h1>
          <p className="text-[14px] text-[var(--color-slate-grey-300)]">
            Join the technical Minecraft archive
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
            <Github size={18} /> Sign up with GitHub
          </Button>
          <Button 
            variant="secondary" 
            type="button" 
            className="w-full gap-2"
            onClick={() => handleOAuthLogin('gitlab')}
          >
            <Gitlab size={18} /> Sign up with GitLab
          </Button>
        </div>

        <div className="relative flex items-center mb-6">
          <div className="flex-grow border-t border-[var(--color-vintage-grape-700)]/40"></div>
          <span className="flex-shrink-0 px-4 text-[12px] uppercase tracking-wider text-[var(--color-slate-grey-400)] font-medium">Or</span>
          <div className="flex-grow border-t border-[var(--color-vintage-grape-700)]/40"></div>
        </div>

        <form onSubmit={handleRegister} className="flex flex-col gap-4">
          <Input 
            label="Username" 
            type="text" 
            value={username}
            onChange={(e) => setUsername(e.target.value.toLowerCase())}
            required
            placeholder="e.g. ilmango"
            pattern="^[a-z0-9-]{3,20}$"
            title="3-20 characters, lowercase alphanumeric or hyphens only"
          />
          <Input 
            label="Email address" 
            type="email" 
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="steve@example.com"
          />
          <Input 
            label="Password" 
            type="password" 
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            placeholder="Min. 8 characters"
            minLength={8}
          />
          <Input 
            label="Confirm password" 
            type="password" 
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            placeholder="Repeat password"
          />
          
          <Button type="submit" variant="primary" className="w-full mt-2" disabled={loading}>
            {loading ? 'Creating account...' : 'Create account'}
          </Button>
        </form>

        <p className="mt-6 text-center text-[13px] text-[var(--color-slate-grey-300)]">
          Already have an account?{' '}
          <Link href="/auth/login" className="text-[var(--color-muted-teal-400)] hover:text-[var(--color-muted-teal-300)] transition-ui font-medium">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}