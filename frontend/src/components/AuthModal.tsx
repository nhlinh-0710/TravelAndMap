import React, { useState } from 'react';
import { CheckCircle2, KeyRound, Phone, ShieldCheck, Sparkles, UserPlus, X } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { UserProfile } from '../types';

const COUNTRY_CODES = [
  { label: 'VN +84', value: '+84' },
  { label: 'US +1', value: '+1' },
  { label: 'JP +81', value: '+81' },
  { label: 'TH +66', value: '+66' },
  { label: 'LA +856', value: '+856' },
  { label: 'UK +44', value: '+44' },
  { label: 'FR +33', value: '+33' },
];

export function AuthModal() {
  const { isAuthModalOpen, closeAuthModal, setUser, showToast } = useAuth();
  const [step, setStep] = useState<'phone' | 'otp' | 'register'>('phone');
  const [countryCode, setCountryCode] = useState('+84');
  const [phoneNumber, setPhoneNumber] = useState('0384012896');
  const [otp, setOtp] = useState('');
  const [devOtpPreview, setDevOtpPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // New user registration fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('Đà Nẵng');

  if (!isAuthModalOpen) return null;

  const resetAndClose = () => {
    setStep('phone');
    setOtp('');
    setDevOtpPreview(null);
    setError('');
    closeAuthModal();
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch<{
        message: string;
        phoneNumber: string;
        deliveredViaTelegram: boolean;
        devOtpPreview?: string;
      }>('/auth/request-otp', {
        method: 'POST',
        body: JSON.stringify({ countryCode, phoneNumber }),
      });
      setPhoneNumber(res.phoneNumber);
      setDevOtpPreview(res.devOtpPreview || null);
      setStep('otp');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể gửi OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch<{
        status: 'authenticated' | 'needs_registration';
        user?: UserProfile;
        phoneNumber?: string;
      }>('/auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ phoneNumber, otp }),
      });

      if (res.status === 'authenticated' && res.user) {
        setUser(res.user);
        showToast(`Chào mừng trở lại, ${res.user.name}!`, 'success');
        resetAndClose();
      } else {
        setStep('register');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xác thực OTP thất bại');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch<{ status: 'authenticated'; user: UserProfile }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ phoneNumber, name, email, address }),
      });
      setUser(res.user);
      showToast(`Tạo tài khoản thành công! Xin chào ${res.user.name}`, 'success');
      resetAndClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng ký thất bại');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-md rounded-3xl bg-white shadow-2xl border border-slate-100 overflow-hidden">
        <div className="bg-gradient-to-r from-teal-600 to-emerald-600 px-6 py-5 text-white">
          <button
            onClick={resetAndClose}
            className="absolute right-4 top-4 rounded-full bg-white/15 p-1.5 text-white hover:bg-white/25 transition"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-6 h-6" />
            <h2 className="text-lg font-bold">
              {step === 'phone' && 'Đăng nhập với OTP'}
              {step === 'otp' && 'Xác thực mã OTP 6 số'}
              {step === 'register' && 'Hoàn tất hồ sơ thành viên'}
            </h2>
          </div>
          <p className="text-xs text-teal-50 mt-1">
            {step === 'phone' && 'Nhập số điện thoại để nhận mã xác thực qua Telegram hoặc chế độ Demo Local.'}
            {step === 'otp' && `Mã xác thực đã được tạo cho số ${phoneNumber}.`}
            {step === 'register' && 'Số điện thoại mới! Hãy điền thông tin để bắt đầu hành trình.'}
          </p>
        </div>

        <div className="p-6">
          {error && (
            <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          {step === 'phone' && (
            <form onSubmit={handleRequestOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Số điện thoại của bạn</label>
                <div className="flex gap-2">
                  <select
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-700 focus:border-teal-500 focus:outline-none"
                  >
                    {COUNTRY_CODES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <div className="relative flex-1">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="tel"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="0384012896"
                      className="w-full rounded-xl border border-slate-200 pl-10 pr-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
                      required
                    />
                  </div>
                </div>
                <p className="text-[11px] text-slate-400 mt-1.5">
                  Mẹo: Số <span className="font-semibold text-slate-600">0384012896</span> đã có sẵn hồ sơ mẫu Minh Huy, hoặc nhập số mới bất kỳ để thử luồng đăng ký!
                </p>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-teal-600 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 transition disabled:opacity-50"
              >
                {loading ? 'Đang tạo mã OTP...' : 'Tiếp tục nhận mã OTP'}
              </button>
            </form>
          )}

          {step === 'otp' && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              {devOtpPreview && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs text-amber-900">
                    <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      Mã OTP Demo: <strong className="font-mono text-sm tracking-wider">{devOtpPreview}</strong>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOtp(devOtpPreview)}
                    className="rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-700 transition"
                  >
                    Điền nhanh
                  </button>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Nhập mã OTP 6 chữ số</label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    placeholder="••••••"
                    className="w-full rounded-xl border border-slate-200 pl-10 pr-3.5 py-2.5 text-center font-mono text-lg tracking-[0.4em] focus:border-teal-500 focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep('phone')}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Đổi SĐT
                </button>
                <button
                  type="submit"
                  disabled={loading || otp.length !== 6}
                  className="flex-1 rounded-xl bg-teal-600 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 transition disabled:opacity-50 flex items-center justify-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {loading ? 'Đang kiểm tra...' : 'Xác nhận đăng nhập'}
                </button>
              </div>
            </form>
          )}

          {step === 'register' && (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Họ và tên</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nguyễn Văn A"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-teal-500 focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ban@example.com"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-teal-500 focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Thành phố sinh sống</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Đà Nẵng"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-teal-500 focus:outline-none"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-teal-600 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 transition flex items-center justify-center gap-1.5"
              >
                <UserPlus className="w-4 h-4" />
                {loading ? 'Đang lưu hồ sơ...' : 'Hoàn tất đăng ký'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
