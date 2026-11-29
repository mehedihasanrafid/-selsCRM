import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { useCRM } from '../../../state/crm/useCRM';
import { Button, Badge } from '../../../shared/ui';
import { UserRole } from '../../../types';

export const LoginPage: React.FC = () => {
  const { login, mode, sessionError } = useCRM();
  const navigate = useNavigate();

  const [submitting,setSubmitting] = useState(false);
  const [email, setEmail] = useState('farhad@salesdesk.com');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes('@')) {
      setError('Please enter a valid corporate email address.');
      return;
    }
    if (password.length < 4) {
      setError('Password must be at least 4 characters.');
      return;
    }
    if(submitting)return;
    setSubmitting(true);setError('');
    const ok = await login(email, password);
    setSubmitting(false);
    if (!ok) {
      setError(sessionError || 'Sign-in failed. Check your email and password.');
      return;
    }
    navigate('/dashboard');
  };

  const handleQuickDemo = async (demoEmail: string, role: UserRole) => {
    if (mode === 'api') return;
    await login(demoEmail, role);
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-[#172348] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-[8px] shadow-2xl border border-[#DCE1EE] overflow-hidden">
        <div className="p-6 pb-5 border-b border-[#DCE1EE] text-center bg-[#F6F7FC]">
          <div className="inline-flex items-end gap-1 h-8 mb-2">
            <span className="w-2 h-4 bg-[#6558DC] rounded-xs" />
            <span className="w-2 h-6 bg-[#818CF8] rounded-xs" />
            <span className="w-2 h-8 bg-[#38BDF8] rounded-xs" />
          </div>
          <h1 className="text-xl font-bold text-[#18213D]">SalesDesk CRM</h1>
          <p className="text-xs text-[#667085] mt-1">
            Sign in to access your role-scoped leads, deals, and activities
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-[5px] bg-[#FFF5F5] border border-[#DB5867]/40 text-xs text-[#DB5867] font-medium">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#18213D] mb-1.5">
              Work Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError('');
                }}
                className="w-full pl-9 pr-3 py-2 text-sm border border-[#DCE1EE] rounded-[5px] text-[#18213D] focus:outline-none focus:border-[#6558DC]"
                placeholder="name@salesdesk.com"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#18213D] mb-1.5">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError('');
                }}
                className="w-full pl-9 pr-9 py-2 text-sm border border-[#DCE1EE] rounded-[5px] text-[#18213D] focus:outline-none focus:border-[#6558DC]"
                required
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#667085] hover:text-[#18213D] cursor-pointer"
                aria-label="Toggle password visibility"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <Button type="submit" size="lg" className="w-full" disabled={submitting}>
            {submitting ? 'Signing in…' : 'Sign In to SalesDesk'}
          </Button>

          {mode !== 'api' && <div className="pt-4 border-t border-[#DCE1EE]">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#667085] mb-2 text-center">
              Quick Demo Role Sign-In
            </div>
            <div className="space-y-1.5 text-xs">
              <button
                type="button"
                onClick={() => handleQuickDemo('farhad@salesdesk.com', 'manager')}
                className="w-full p-2.5 rounded-[5px] border border-[#DCE1EE] hover:border-[#6558DC] hover:bg-[#F6F7FC] flex items-center justify-between text-left transition-colors cursor-pointer"
              >
                <div>
                  <div className="font-bold text-[#18213D]">Farhad Islam — Sales Manager</div>
                  <div className="text-[11px] text-[#667085]">farhad@salesdesk.com · Team Alpha</div>
                </div>
                <Badge variant="primary">Manager</Badge>
              </button>

              <button
                type="button"
                onClick={() => handleQuickDemo('mitu@salesdesk.com', 'executive')}
                className="w-full p-2.5 rounded-[5px] border border-[#DCE1EE] hover:border-[#6558DC] hover:bg-[#F6F7FC] flex items-center justify-between text-left transition-colors cursor-pointer"
              >
                <div>
                  <div className="font-bold text-[#18213D]">Mitu Ahmed — Sales Executive</div>
                  <div className="text-[11px] text-[#667085]">
                    mitu@salesdesk.com · Own Records Only
                  </div>
                </div>
                <Badge variant="info">Executive</Badge>
              </button>

              <button
                type="button"
                onClick={() => handleQuickDemo('admin@salesdesk.com', 'admin')}
                className="w-full p-2.5 rounded-[5px] border border-[#DCE1EE] hover:border-[#6558DC] hover:bg-[#F6F7FC] flex items-center justify-between text-left transition-colors cursor-pointer"
              >
                <div>
                  <div className="font-bold text-[#18213D]">Zahir Ahmed — Administrator</div>
                  <div className="text-[11px] text-[#667085]">
                    admin@salesdesk.com · Full Company Scope
                  </div>
                </div>
                <Badge variant="success">Admin</Badge>
              </button>
            </div>
          </div>}
        </form>
      </div>
    </div>
  );
};
