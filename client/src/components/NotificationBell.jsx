import React, { useState, useRef, useEffect } from 'react';
import { Bell, CheckCheck, AlertCircle } from 'lucide-react';
import { useNotifications } from '../context/NotificationContext';

export default function NotificationBell() {
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 text-gray-600 hover:text-blue-600 hover:bg-gray-100 rounded-full transition-colors focus:outline-none"
        title="اعلان‌ها"
        aria-label="Notifications"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 flex items-center justify-center min-w-[18px] h-4 text-[10px] font-bold text-white bg-red-500 rounded-full px-1 shadow">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute left-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-gray-100 z-50 overflow-hidden">
          <div className="p-4 bg-gray-50 border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center space-x-2 space-x-reverse">
              <Bell className="w-4 h-4 text-blue-600" />
              <span className="font-bold text-gray-800 text-sm">اعلان‌های سیستم</span>
              {unreadCount > 0 && (
                <span className="text-xs bg-blue-100 text-blue-800 font-semibold px-2 py-0.5 rounded-full">
                  {unreadCount} خوانده‌نشده
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                onClick={markAllAsRead}
                className="text-xs text-blue-600 hover:text-blue-800 flex items-center space-x-1 space-x-reverse font-medium"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>علامت‌گذاری همه به‌عنوان خوانده‌شده</span>
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-gray-50">
            {notifications.length === 0 ? (
              <div className="p-8 text-center text-gray-400">
                <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">هیچ اعلانی یافت نشد</p>
              </div>
            ) : (
              notifications.map((item) => (
                <div
                  key={item.id}
                  onClick={() => !item.is_read && markAsRead(item.id)}
                  className={`p-3.5 hover:bg-gray-50 cursor-pointer transition-colors ${
                    !item.is_read ? 'bg-blue-50/40 border-r-4 border-blue-500' : ''
                  }`}
                >
                  <p className="text-xs text-gray-800 font-medium leading-relaxed">
                    {item.message || item.content}
                  </p>
                  <span className="text-[10px] text-gray-400 mt-1 block">
                    {item.created_at
                      ? new Date(item.created_at).toLocaleTimeString('fa-IR', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : 'چند لحظه پیش'}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
