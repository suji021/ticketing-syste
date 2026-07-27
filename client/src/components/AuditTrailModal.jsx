import React, { useState, useEffect } from 'react';
import { X, ShieldAlert, Lock, Clock, User, FileText, Image as ImageIcon } from 'lucide-react';
import { getTicketMessages, getTicketById } from '../api';

export default function AuditTrailModal({ isOpen, ticket, onClose }) {
  const [messages, setMessages] = useState([]);
  const [fullTicket, setFullTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen && ticket) {
      setLoading(true);
      setError('');
      const ticketId = ticket.id || ticket.ticket_id;

      Promise.all([
        getTicketById(ticketId).catch(() => ticket),
        getTicketMessages(ticketId).catch(() => []),
      ])
        .then(([tData, mData]) => {
          setFullTicket(tData || ticket);
          // If mData is empty, extract messages embedded in ticket if any
          const msgList = Array.isArray(mData)
            ? mData
            : tData?.messages || ticket?.messages || [];
          setMessages(msgList);
        })
        .catch((err) => {
          setError('خطا در دریافت سابقه مکالمات تیکت');
          console.error(err);
        })
        .finally(() => setLoading(false));
    }
  }, [isOpen, ticket]);

  if (!isOpen || !ticket) return null;

  const currentTicket = fullTicket || ticket;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl max-w-3xl w-full border border-gray-100 overflow-hidden animate-scale-up flex flex-col max-h-[90vh]">
        
        {/* Modal Header */}
        <div className="p-5 bg-gradient-to-r from-slate-800 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3 space-x-reverse">
            <div className="p-2 bg-purple-500/20 border border-purple-500/30 rounded-xl text-purple-300">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base flex items-center space-x-2 space-x-reverse">
                <span>تاریحچه غیرقابل تغییر (Immutable Audit Trail)</span>
              </h3>
              <p className="text-[11px] text-gray-400 font-mono mt-0.5">
                کد پیگیری: {currentTicket.tracking_code || currentTicket.id} | عنوان: {currentTicket.title}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Audit Compliance Banner */}
        <div className="bg-amber-50 border-b border-amber-200/60 p-3 px-6 flex items-center justify-between text-xs text-amber-900">
          <div className="flex items-center space-x-2 space-x-reverse">
            <ShieldAlert className="w-4 h-4 text-amber-600 flex-shrink-0" />
            <span className="font-medium">
              تضمین اصالت داده: تمامی پیام‌ها و تغییرات وضعیت با زمان‌سنج دقیق ثبت گردیده و غیرقابل حذف یا ویرایش می‌باشند.
            </span>
          </div>
          <span className="text-[10px] font-mono bg-amber-200/70 text-amber-900 px-2 py-0.5 rounded-full font-bold">
            Audit-Grade Log
          </span>
        </div>

        {/* Modal Body - Timeline of Messages */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4 bg-slate-50/50">
          {loading ? (
            <div className="py-12 text-center text-gray-400 font-medium text-xs">
              در حال دریافت سابقه کامل مکالمات...
            </div>
          ) : error ? (
            <div className="p-4 bg-red-50 text-red-700 text-xs rounded-2xl text-center font-medium">
              {error}
            </div>
          ) : (
            <div className="space-y-4">
              
              {/* Initial Ticket Request Card */}
              <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-sm relative pr-10">
                <div className="absolute right-3 top-4 w-5 h-5 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-[10px] font-bold">
                  1
                </div>
                <div className="flex items-center justify-between text-xs text-gray-500 mb-2 border-b border-gray-100 pb-2">
                  <div className="flex items-center space-x-2 space-x-reverse">
                    <User className="w-3.5 h-3.5 text-blue-600" />
                    <span className="font-bold text-gray-800">
                      ایجاد تیکت توسط: {currentTicket.student_name || 'دانشجو'}
                    </span>
                    <span className="text-[10px] bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">
                      {currentTicket.category}
                    </span>
                  </div>
                  <div className="flex items-center space-x-1 space-x-reverse text-[11px] font-mono text-gray-400">
                    <Clock className="w-3.5 h-3.5" />
                    <span>
                      {currentTicket.created_at
                        ? new Date(currentTicket.created_at).toLocaleString('fa-IR')
                        : 'زمان ایجاد ثبت نشده'}
                    </span>
                  </div>
                </div>
                <p className="text-xs text-gray-800 font-medium leading-relaxed mb-2">
                  {currentTicket.description}
                </p>
                {currentTicket.attachment_url && (
                  <div className="mt-2 pt-2 border-t border-gray-100 flex items-center space-x-2 space-x-reverse text-xs text-blue-600">
                    <ImageIcon className="w-4 h-4" />
                    <a
                      href={currentTicket.attachment_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:underline font-medium"
                    >
                      مشاهده تصویر پیوست تیکت
                    </a>
                  </div>
                )}
              </div>

              {/* Subsequent Conversation History */}
              {messages.map((msg, index) => {
                const isStudent = msg.sender_role === 'STUDENT' || msg.sender_type === 'STUDENT';
                return (
                  <div
                    key={msg.id || index}
                    className={`bg-white rounded-2xl p-4 border shadow-sm relative pr-10 ${
                      isStudent ? 'border-gray-200' : 'border-purple-200 bg-purple-50/20'
                    }`}
                  >
                    <div
                      className={`absolute right-3 top-4 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                        isStudent
                          ? 'bg-gray-100 text-gray-700'
                          : 'bg-purple-100 text-purple-700'
                      }`}
                    >
                      {index + 2}
                    </div>

                    <div className="flex items-center justify-between text-xs text-gray-500 mb-2 border-b border-gray-100 pb-2">
                      <div className="flex items-center space-x-2 space-x-reverse">
                        <User className={`w-3.5 h-3.5 ${isStudent ? 'text-blue-600' : 'text-purple-600'}`} />
                        <span className="font-bold text-gray-800">
                          {msg.sender_name || (isStudent ? 'دانشجو' : 'کارشناس آموزش')}
                        </span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full ${
                            isStudent
                              ? 'bg-blue-50 text-blue-700'
                              : 'bg-purple-100 text-purple-800'
                          }`}
                        >
                          {msg.sender_role || msg.sender_type || (isStudent ? 'دانشجو' : 'کارشناس')}
                        </span>
                      </div>
                      <div className="flex items-center space-x-1 space-x-reverse text-[11px] font-mono text-gray-400">
                        <Clock className="w-3.5 h-3.5" />
                        <span>
                          {msg.created_at
                            ? new Date(msg.created_at).toLocaleString('fa-IR')
                            : 'هم‌اکنون'}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-gray-800 font-medium leading-relaxed">
                      {msg.content || msg.message}
                    </p>

                    {msg.attachment_url && (
                      <div className="mt-2 pt-2 border-t border-gray-100 flex items-center space-x-2 space-x-reverse text-xs text-blue-600">
                        <ImageIcon className="w-4 h-4" />
                        <a
                          href={msg.attachment_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:underline font-medium"
                        >
                          مشاهده تصویر پیوست
                        </a>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-gray-50 border-t border-gray-200 flex items-center justify-between">
          <div className="text-[11px] text-gray-500 font-medium flex items-center space-x-1 space-x-reverse">
            <Lock className="w-3.5 h-3.5 text-slate-400" />
            <span>ردیابی امن شناسه پیام‌ها: {messages.length + 1} رکورد ثبت شده</span>
          </div>
          <button
            onClick={onClose}
            className="px-5 py-2 text-xs font-bold text-white bg-slate-800 hover:bg-slate-900 rounded-xl transition-colors"
          >
            بستن پنجره
          </button>
        </div>

      </div>
    </div>
  );
}
