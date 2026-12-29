import { useEffect, useRef, useState } from 'react';
import { authApi } from '@/api/endpoints';
import { ApiError } from '@/api/client';
import { useAuth } from '@/hooks/useAuth';
import { TextField } from '@/components/forms/Field';
import { Button } from '@/components/ui/Button';

type Sent = Awaited<ReturnType<typeof authApi.requestOtp>>;

const tenDigits = (v: string) =>
  v
    .replace(/\D/g, '')
    .replace(/^(91|0)(?=\d{10}$)/, '')
    .slice(0, 10);
const validMobile = (v: string) => /^[6-9]\d{9}$/.test(v);

/**
 * Mobile number → OTP sign-in. The code is sent as soon as a full 10-digit number is typed. New
 * numbers also give their name and get an account. Staff accounts are sent to the password form.
 */
export function OtpLogin({ demo, onUsePassword }: { demo: boolean; onUsePassword: (message?: string) => void }) {
  const { otpLogin } = useAuth();
  const [phone, setPhone] = useState('');
  const [sent, setSent] = useState<(Sent & { phone: string }) | null>(null);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [wait, setWait] = useState(0);
  const lastAsked = useRef<string | null>(null);
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const send = async (number: string) => {
    setSending(true);
    setError(null);
    lastAsked.current = number;
    try {
      const r = await authApi.requestOtp(number);
      setSent({ ...r, phone: number });
      setCode('');
      setWait(r.resendAfter);
      setTimeout(() => codeRef.current?.focus(), 50);
    } catch (e) {
      if (e instanceof ApiError && e.code === 'USE_PASSWORD') return onUsePassword(e.message);
      if (e instanceof ApiError && e.code === 'OTP_WAIT') setWait(Number(e.details?.retryAfter) || 30);
      setError((e as Error).message);
    } finally {
      setSending(false);
    }
  };

  // The code goes out as soon as the number is complete.
  const onPhone = (v: string) => {
    const d = tenDigits(v);
    setPhone(d);
    setError(null);
    if (validMobile(d) && d !== lastAsked.current && !sending) void send(d);
  };

  const verify = (c = code) => {
    if (!sent || c.length !== 6) return;
    if (sent.isNewUser && name.trim().length < 2) {
      setError('Enter your name to create your account');
      return;
    }
    setError(null);
    otpLogin.mutate(
      {
        phone: sent.phone,
        code: c,
        ...(sent.isNewUser ? { name: name.trim() } : {}),
      },
      { onError: (e) => setError((e as Error).message) }
    );
  };

  if (!sent) {
    return (
      <div className="space-y-4">
        <TextField
          label="Mobile number"
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          prefix="+91"
          placeholder="10-digit mobile number"
          value={phone}
          onChange={(e) => onPhone(e.target.value)}
          hint="We’ll send a 6-digit code to this number."
          autoFocus
        />
        {error && (
          <p role="alert" className="rounded-2xl bg-tomato-100 p-3 text-sm font-semibold text-error-600">
            {error}
          </p>
        )}
        <Button type="button" size="lg" block loading={sending} disabled={!validMobile(phone) || wait > 0} onClick={() => void send(phone)}>
          {wait > 0 ? `Send code again in ${wait}s` : 'Send code'}
        </Button>
        <PasswordLink onClick={() => onUsePassword()} />
      </div>
    );
  }

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        verify();
      }}
    >
      <p className="text-sm text-charcoal-700">
        Code sent to <strong className="text-charcoal-900">+91 {sent.phone}</strong>.{' '}
        <button
          type="button"
          className="font-semibold text-forest-700 underline underline-offset-2"
          onClick={() => {
            setSent(null);
            setPhone('');
            lastAsked.current = null;
            setError(null);
          }}
        >
          Change number
        </button>
      </p>
      {demo && sent.demoCode && (
        <p className="rounded-2xl border border-dashed border-turmeric-400 bg-turmeric-100 px-4 py-3 text-sm text-charcoal-800">
          <span className="font-bold">Demo mode:</span> your code is <strong className="select-all font-mono text-base tracking-[0.3em]">{sent.demoCode}</strong>
          <span className="mt-0.5 block text-xs text-charcoal-500">Until SMS is connected the code is shown here instead of a text message.</span>
        </p>
      )}
      {sent.isNewUser && <TextField label="Your name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} hint="New to Brio Cart — we’ll create your account." />}
      <TextField
        ref={codeRef}
        label="6-digit code"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        value={code}
        onChange={(e) => {
          const c = e.target.value.replace(/\D/g, '').slice(0, 6);
          setCode(c);
          setError(null);
          // Signs in on the sixth digit (new customers press the button after their name).
          if (c.length === 6 && !sent.isNewUser) verify(c);
        }}
      />
      {error && (
        <p role="alert" className="rounded-2xl bg-tomato-100 p-3 text-sm font-semibold text-error-600">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" block loading={otpLogin.isPending} disabled={code.length !== 6}>
        {sent.isNewUser ? 'Create account and sign in' : 'Sign in'}
      </Button>
      <p className="text-center text-sm text-charcoal-500">
        Didn’t get it?{' '}
        <button
          type="button"
          disabled={wait > 0 || sending}
          className="font-semibold text-forest-700 underline underline-offset-2 disabled:text-charcoal-400 disabled:no-underline"
          onClick={() => void send(sent.phone)}
        >
          {wait > 0 ? `Resend in ${wait}s` : 'Resend code'}
        </button>
      </p>
      <PasswordLink onClick={() => onUsePassword()} />
    </form>
  );
}

function PasswordLink({ onClick }: { onClick: () => void }) {
  return (
    <p className="text-center text-sm">
      <button type="button" className="font-semibold text-charcoal-500 underline underline-offset-2 hover:text-forest-700" onClick={onClick}>
        Sign in with password instead
      </button>
    </p>
  );
}
