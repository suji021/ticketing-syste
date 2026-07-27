import React from 'react';
import { useAuth, DEMO_USERS } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import NotificationBell from './NotificationBell';
import { LogOut, User, Bell, Radio, Shield, GraduationCap, UserCheck, Settings } from 'lucide-react';

const ROLE_BADGES = {
  STUDENT: { label: 'دانشجو', bg: 'bg-emerald-100 text-emerald-800 border-emerald-200', icon: GraduationCap },
  SPECIALIST: { label: 'کارشناس آموزش', bg: 'bg-blue-100 text-blue-800 border-blue-200', icon: UserCheck },
  SUPERVISOR: { label: 'سرپرست آموزش', bg: 'bg-purple-100 text-purple-800 border-purple-200', icon: Shield },
  ADMIN: { label: 'ادمین سیستم', bg: 'bg-amber-100 text-amber-800 border-amber-200', icon: Settings },
};

export default function Navbar() {
  const { user, role, logout, quickLogin } = useAuth();
  const { pushEnabled, togglePushNotifications } = useNotifications();

  const currentRoleInfo = ROLE_BADGES[role] || {
    label: role,
    bg: 'bg-gray-100 text-gray-800',
    icon: User,
  };
  const RoleIcon = currentRoleInfo.icon;

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-40 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        
        {/* Brand & Logo */}
        <div className="flex items-center space-x-3 space-x-reverse">
          <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-bold text-gray-900 text-base leading-tight">
              سامانه تیکتینگ دانشگاه
            </h1>
            <p className="text-[11px] text-gray-500 font-medium">پشتیبانی و درخواست‌های آموزشی</p>
          </div>
        </div>

        {/* User Info & Actions */}
        <div className="flex items-center space-x-4 space-x-reverse">
          
          {/* Quick Role Switcher Dropdown for Testing */}
          <div className="hidden md:flex items-center bg-gray-100/80 p-1 rounded-xl border border-gray-200">
            <span className="text-[11px] font-semibold text-gray-500 px-2">سوئیچ سریع:</span>
            <select
              value={
                role === 'STUDENT'
                  ? 'student'
                  : role === 'SPECIALIST'
                  ? 'specialist'
                  : role === 'SUPERVISOR'
                  ? 'supervisor'
                  : role === 'ADMIN'
                  ? 'admin'
                  : ''
              }
              onChange={(e) => quickLogin(e.target.value)}
              className="bg-white text-xs font-semibold text-gray-700 rounded-lg px-2 py-1 border border-gray-200 shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
            >
              <option value="student">دانشجو (std1001)</option>
              <option value="specialist">کارشناس (exp2001)</option>
              <option value="supervisor">سرپرست (sup3001)</option>
              <option value="admin">ادمین (adm4001)</option>
            </select>
          </div>

          {/* Browser Push Notification Toggle */}
          <button
            onClick={togglePushNotifications}
            className={`flex items-center space-x-1.5 space-x-reverse text-xs px-2.5 py-1.5 rounded-lg border transition-all ${
              pushEnabled
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 font-semibold'
                : 'bg-gray-50 text-gray-500 border-gray-200 hover:bg-gray-100'
            }`}
            title="اعلان‌های پوش مرورگر"
          >
            <Radio className={`w-3.5 h-3.5 ${pushEnabled ? 'animate-pulse text-emerald-600' : ''}`} />
            <span className="hidden sm:inline">
              پوش: {pushEnabled ? 'فعال' : 'غیرفعال'}
            </span>
          </button>

          {/* Notification Bell */}
          <NotificationBell />

          {/* User Badge */}
          {user && (
            <div className="flex items-center space-x-2.5 space-x-reverse pr-2 border-r border-gray-200">
              <div className="text-right hidden sm:block">
                <div className="font-bold text-xs text-gray-900">{user.name || user.user_code}</div>
                <div className="text-[10px] text-gray-500">{user.user_code}</div>
              </div>
              <span
                className={`inline-flex items-center space-x-1 space-x-reverse text-xs font-bold px-2.5 py-1 rounded-lg border ${currentRoleInfo.bg}`}
              >
                <RoleIcon className="w-3.5 h-3.5" />
                <span>{currentRoleInfo.label}</span>
              </span>
            </div>
          )}

          {/* Logout Button */}
          <button
            onClick={logout}
            className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
            title="خروج از سامانه"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </div>
    </header>
  );
}
