import React, { useState } from 'react';
import { useAuth, DEMO_USERS } from '../context/AuthContext';
import { GraduationCap, KeyRound, UserCheck, Shield, Settings, ArrowLeft, AlertCircle, Sparkles } from 'lucide-react';

export default function Login() {
  const { login, quickLogin, loading, error } = useAuth();
  const [userCode, setUserCode] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!userCode.trim() || !password.trim()) {
      setFormError('لطفا شناسه کاربری و کلمه عبور را وارد نمایید.');
      return;
    }
    setFormError('');
    try {
      await login(userCode, password);
    } catch (err) {
      // Error handled by AuthContext
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col justify-center items-center p-4 font-vazir relative overflow-hidden" dir="rtl">
      
      {/* Background Graphic Accents */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none"></div>

      <div className="max-w-md w-full space-y-6 relative z-10">
        
        {/* Header Branding */}
        <div className="text-center space-y-2">
          <div className="inline-flex p-3.5 bg-gradient-to-tr from-blue-600 to-indigo-600 rounded-2xl text-white shadow-xl shadow-blue-500/30 mb-2">
            <GraduationCap className="w-9 h-9" />
          </div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight">
            سامانه یکپارچه تیکتینگ دانشگاه
          </h2>
          <p className="text-xs text-slate-400 font-medium">
            ورود به درگاه خدمات الکترونیک آموزشی (درگاه SSO)
          </p>
        </div>

        {/* Login Form Card */}
        <div className="bg-slate-800/90 border border-slate-700/80 rounded-3xl shadow-2xl p-6 sm:p-8 backdrop-blur-xl space-y-6">
          
          {(error || formError) && (
            <div className="p-3.5 bg-red-500/10 border border-red-500/30 rounded-2xl text-red-400 text-xs flex items-center space-x-2.5 space-x-reverse">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{formError || error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                شناسه دانشجویی / کارمندی
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={userCode}
                  onChange={(e) => setUserCode(e.target.value)}
                  placeholder="مثلا: std1001 یا exp2001"
                  className="w-full px-4 py-3 bg-slate-900/80 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                کلمه عبور
              </label>
              <div className="relative">
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="کلمه عبور خود را وارد کنید"
                  className="w-full px-4 py-3 bg-slate-900/80 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-500/25 transition-all flex items-center justify-center space-x-2 space-x-reverse disabled:opacity-50"
            >
              {loading ? (
                <span>در حال تایید و ورود...</span>
              ) : (
                <>
                  <span>ورود به سامانه</span>
                  <ArrowLeft className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="relative flex items-center justify-center">
            <div className="border-t border-slate-700/80 w-full"></div>
            <span className="bg-slate-800 px-3 text-[11px] font-bold text-slate-400 flex items-center space-x-1 space-x-reverse">
              <Sparkles className="w-3 h-3 text-amber-400" />
              <span>ورود سریع آزمایشی (Demo Quick Login)</span>
            </span>
          </div>

          {/* Quick Login Buttons for Demo across 4 Roles */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => quickLogin('student')}
              className="p-3 bg-slate-900/60 hover:bg-emerald-950/40 border border-slate-700/70 hover:border-emerald-500/40 rounded-2xl text-right transition-all group"
            >
              <div className="flex items-center space-x-2 space-x-reverse">
                <div className="p-1.5 bg-emerald-500/10 rounded-lg text-emerald-400 group-hover:bg-emerald-500/20">
                  <GraduationCap className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-200">دانشجو</div>
                  <div className="text-[10px] text-slate-500 font-mono">std1001</div>
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => quickLogin('specialist')}
              className="p-3 bg-slate-900/60 hover:bg-blue-950/40 border border-slate-700/70 hover:border-blue-500/40 rounded-2xl text-right transition-all group"
            >
              <div className="flex items-center space-x-2 space-x-reverse">
                <div className="p-1.5 bg-blue-500/10 rounded-lg text-blue-400 group-hover:bg-blue-500/20">
                  <UserCheck className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-200">کارشناس آموزش</div>
                  <div className="text-[10px] text-slate-500 font-mono">exp2001</div>
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => quickLogin('supervisor')}
              className="p-3 bg-slate-900/60 hover:bg-purple-950/40 border border-slate-700/70 hover:border-purple-500/40 rounded-2xl text-right transition-all group"
            >
              <div className="flex items-center space-x-2 space-x-reverse">
                <div className="p-1.5 bg-purple-500/10 rounded-lg text-purple-400 group-hover:bg-purple-500/20">
                  <Shield className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-200">سرپرست آموزش</div>
                  <div className="text-[10px] text-slate-500 font-mono">sup3001</div>
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => quickLogin('admin')}
              className="p-3 bg-slate-900/60 hover:bg-amber-950/40 border border-slate-700/70 hover:border-amber-500/40 rounded-2xl text-right transition-all group"
            >
              <div className="flex items-center space-x-2 space-x-reverse">
                <div className="p-1.5 bg-amber-500/10 rounded-lg text-amber-400 group-hover:bg-amber-500/20">
                  <Settings className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-200">ادمین سیستم</div>
                  <div className="text-[10px] text-slate-500 font-mono">adm4001</div>
                </div>
              </div>
            </button>
          </div>

        </div>

        {/* Footer info */}
        <p className="text-center text-[11px] text-slate-500">
          رمز عبور تمامی اکانت‌های نمونه: <span className="font-mono text-slate-300">password123</span>
        </p>

      </div>
    </div>
  );
}
