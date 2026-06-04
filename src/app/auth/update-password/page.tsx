'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/utils/supabase/client';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { AlertCircle } from 'lucide-react';

export default function UpdatePasswordPage() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const supabase = createClient();

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      return setError('Passwords do not match.');
    }

    setLoading(true);
    setError(null);

    const { error } = await supabase.auth.updateUser({ password });

    if (error) {
      setError(error.message);
      setLoading(false);
    } else {
      router.push('/');
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-12rem)] px-4">
      <div className="w-full max-w-md bg-[var(--color-dusty-lavender-900)] border border-[var(--color-vintage-grape-700)]/40 rounded-[8px] p-8">
        <h1 className="text-2xl font-bold text-[var(--color-dusty-lavender-50)] mb-6 text-center">Set New Password</h1>
        
        {error && (
          <div className="mb-6 p-3 rounded-[6px] bg-[var(--color-brown-red-900)]/50 border border-[var(--color-brown-red-700)] flex items-start gap-2 text-[var(--color-brown-red-200)] text-[13px]">
            <AlertCircle size={16} className="shrink-0 mt-0.5" />
            <p>{error}</p>
          </div>
        )}

        <form onSubmit={handleUpdate} className="flex flex-col gap-4">
          <Input 
            label="New password" type="password" 
            value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8}
          />
          <Input 
            label="Confirm new password" type="password" 
            value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required minLength={8}
          />
          <Button type="submit" variant="primary" className="w-full mt-2" disabled={loading}>
            {loading ? 'Updating...' : 'Update Password'}
          </Button>
        </form>
      </div>
    </div>
  );
}