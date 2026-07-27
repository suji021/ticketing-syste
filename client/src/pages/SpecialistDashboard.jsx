import React, { useState, useEffect } from 'react';
import { getTickets, getTicketById, addTicketMessage, updateTicketStatus, reassignTicket } from '../api';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import {
  UserCheck,
  Clock,
  CheckCircle,
  MessageSquare,
  Search,
  Send,
  Upload,
  Image as ImageIcon,
  AlertTriangle,
  X,
  Inbox,
  UserPlus,
  Play,
  CheckCheck,
} from 'lucide-react';

const STATUS_BADGES = {
  'جدید': 'bg-blue-100 text-blue-800 border-blue-200',
  'در حال بررسی': 'bg-amber-100 text-amber-800 border-amber-200',
  'پاسخ داده شده': 'bg-purple-100 text-purple-800 border-purple-200',
  'حل شده': 'bg-emerald-100 text-emerald-800 border-emerald-200',
  'بسته شده': 'bg-gray-100 text-gray-800 border-gray-200',
};

const PRIORITY_BADGES = {
  'بسیار بالا': 'bg-red-100 text-red-800 border-red-200',
  'بالا': 'bg-orange-100 text-orange-800 border-orange-200',
  'متوسط': 'bg-blue-100 text-blue-800 border-blue-200',
  'پایین': 'bg-gray-100 text-gray-700 border-gray-200',
};

const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB

export default function SpecialistDashboard() {
  const { user } = useAuth();
  const { showToast } = useNotifications();
  const [activeTab, setActiveTab] = useState('MY_TICKETS'); // 'MY_TICKETS' or 'UNASSIGNED'
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [messages, setMessages] = useState([]);
  const [replyContent, setReplyContent] = useState('');
  const [replyAttachment, setReplyAttachment] = useState(null);
  const [replyFileError, setReplyFileError] = useState('');
  const [replyLoading, setReplyLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Re-confirmation modal state
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, type: null, ticket: null });

  const fetchTickets = async () => {
    setLoading(true);
    try {
      const data = await getTickets();
      setTickets(Array.isArray(data) ? data : []);
    } catch (err) {
      showToast('خطا', 'خطا در دریافت تیکت‌ها', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  const handleSelectTicket = async (ticket) => {
    const id = ticket.id || ticket.ticket_id;
    setSelectedTicket(ticket);
    setMessages([]);
    try {
      const detail = await getTicketById(id);
      setSelectedTicket(detail);
      setMessages(detail.messages || []);
    } catch (err) {
      console.error(err);
    }
  };

  const myTickets = tickets.filter(
    (t) =>
      t.assigned_specialist_id === user?.id ||
      t.specialist_id === user?.id ||
      (t.specialist_user_code && t.specialist_user_code === user?.user_code)
  );
  
  const unassignedTickets = tickets.filter(
    (t) =>
      !t.assigned_specialist_id &&
      !t.specialist_id &&
      !t.specialist_name
  );

  const displayedList = (activeTab === 'MY_TICKETS' ? myTickets : unassignedTickets).filter((t) => {
    if (!searchQuery.trim()) return true;
    return (
      (t.title && t.title.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (t.tracking_code && t.tracking_code.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (t.student_name && t.student_name.toLowerCase().includes(searchQuery.toLowerCase()))
    );
  });

  const handleClaimTicket = async (ticket) => {
    try {
      const ticketId = ticket.id || ticket.ticket_id;
      await reassignTicket(ticketId, user.id);
      showToast('قبول مسئولیت', `تیکت ${ticket.tracking_code || ticketId} به شما اختصاص یافت.`, 'success');
      await fetchTickets();
      const updated = await getTicketById(ticketId);
      setSelectedTicket(updated);
      setActiveTab('MY_TICKETS');
    } catch (err) {
      showToast('خطا', err.response?.data?.message || 'خطا در تخصیص تیکت', 'error');
    }
  };

  const handleUpdateStatus = async (newStatus) => {
    if (!selectedTicket) return;
    try {
      const ticketId = selectedTicket.id || selectedTicket.ticket_id;
      await updateTicketStatus(ticketId, newStatus);
      showToast('تغییر وضعیت', `وضعیت تیکت به "${newStatus}" تغییر یافت.`, 'info');
      const updated = await getTicketById(ticketId);
      setSelectedTicket(updated);
      fetchTickets();
    } catch (err) {
      showToast('خطا', err.response?.data?.message || 'خطا در تغییر وضعیت', 'error');
    }
  };

  const handleReplyFileChange = (file) => {
    setReplyFileError('');
    if (!file) {
      setReplyAttachment(null);
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setReplyFileError('خطا: حجم فایل پیوست نباید بیشتر از ۲ مگابایت باشد.');
      setReplyAttachment(null);
      return;
    }

    if (!file.type.startsWith('image/')) {
      setReplyFileError('خطا: فقط فایل‌های تصویری مجاز می‌باشند.');
      setReplyAttachment(null);
      return;
    }

    setReplyAttachment(file);
  };

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!replyContent.trim()) return;

    setReplyLoading(true);
    try {
      const ticketId = selectedTicket.id || selectedTicket.ticket_id;
      const formData = new FormData();
      formData.append('content', replyContent);
      if (replyAttachment) {
        formData.append('attachment', replyAttachment);
      }

      await addTicketMessage(ticketId, formData);
      // Auto transition to "پاسخ داده شده" if status was new/in_progress
      if (selectedTicket.status === 'جدید' || selectedTicket.status === 'در حال بررسی') {
        await updateTicketStatus(ticketId, 'پاسخ داده شده');
      }

      showToast('پاسخ کارشناس', 'پاسخ شما با موفقیت ارسال شد و وضعیت به پاسخ داده شده تغییر نمود.', 'success');
      setReplyContent('');
      setReplyAttachment(null);
      
      const updated = await getTicketById(ticketId);
      setSelectedTicket(updated);
      setMessages(updated.messages || []);
      fetchTickets();
    } catch (err) {
      showToast('خطا', 'خطا در ثبت پاسخ کارشناس', 'error');
    } finally {
      setReplyLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-800 via-indigo-900 to-slate-900 rounded-3xl p-6 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl font-extrabold flex items-center space-x-2 space-x-reverse">
            <UserCheck className="w-6 h-6 text-blue-400" />
            <span>میز کار کارشناس آموزش</span>
          </h2>
          <p className="text-xs text-slate-300">
            بررسی و پاسخ‌دهی به تیکت‌های دانشجویی — کارشناس: {user?.name || user?.user_code}
          </p>
        </div>

        {/* Tab Buttons */}
        <div className="flex items-center bg-slate-900/80 p-1.5 rounded-2xl border border-slate-700">
          <button
            onClick={() => setActiveTab('MY_TICKETS')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 space-x-reverse ${
              activeTab === 'MY_TICKETS'
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Inbox className="w-4 h-4" />
            <span>تیکت‌های منسوب به من ({myTickets.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('UNASSIGNED')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 space-x-reverse ${
              activeTab === 'UNASSIGNED'
                ? 'bg-amber-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <UserPlus className="w-4 h-4" />
            <span>تیکت‌های بدون کارشناس ({unassignedTickets.length})</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Ticket List & Specialist Workspace Detail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column: Tickets List */}
        <div className={`${selectedTicket ? 'lg:col-span-5' : 'lg:col-span-12'} space-y-4`}>
          
          {/* Search bar */}
          <div className="bg-white p-3.5 rounded-2xl border border-gray-100 shadow-sm relative">
            <input
              type="text"
              placeholder="جستجو بر اساس عنوان، کد پیگیری یا نام دانشجو..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-3 pr-9 py-2 text-xs bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
            <Search className="w-4 h-4 text-gray-400 absolute right-6 top-5" />
          </div>

          {loading ? (
            <div className="bg-white rounded-2xl p-12 text-center text-gray-400 text-xs font-medium">
              در حال دریافت لیست تیکت‌ها...
            </div>
          ) : displayedList.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center text-gray-400 border border-gray-100">
              <Inbox className="w-12 h-12 mx-auto mb-3 opacity-30 text-indigo-600" />
              <p className="text-sm font-bold text-gray-700">تیکتی در این بخش وجود ندارد</p>
            </div>
          ) : (
            <div className="space-y-3">
              {displayedList.map((t) => {
                const isSelected = selectedTicket && (selectedTicket.id === t.id || selectedTicket.ticket_id === t.id);
                return (
                  <div
                    key={t.id || t.tracking_code}
                    onClick={() => handleSelectTicket(t)}
                    className={`bg-white rounded-2xl p-4 border transition-all cursor-pointer hover:shadow-md ${
                      isSelected
                        ? 'border-indigo-500 ring-2 ring-indigo-500/20 bg-indigo-50/20'
                        : 'border-gray-100 hover:border-gray-200'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-mono text-xs font-bold text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-lg">
                        {t.tracking_code || `TCK-${t.id}`}
                      </span>
                      <div className="flex items-center space-x-1.5 space-x-reverse">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${PRIORITY_BADGES[t.priority] || 'bg-gray-100'}`}>
                          {t.priority || 'متوسط'}
                        </span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${STATUS_BADGES[t.status] || 'bg-gray-100'}`}>
                          {t.status}
                        </span>
                      </div>
                    </div>

                    <h4 className="font-bold text-sm text-gray-900 mb-1 leading-snug">{t.title}</h4>
                    <p className="text-xs text-gray-600 font-medium mb-2">
                      دانشجو: <span className="text-gray-900 font-bold">{t.student_name || 'نامعلوم'}</span>
                    </p>

                    <div className="flex items-center justify-between text-[11px] text-gray-400 border-t border-gray-50 pt-2">
                      <span className="bg-gray-100 text-gray-700 px-2 py-0.5 rounded-md font-medium">
                        {t.category}
                      </span>
                      <div className="flex items-center space-x-1 space-x-reverse font-mono">
                        <Clock className="w-3.5 h-3.5" />
                        <span>
                          {t.created_at
                            ? new Date(t.created_at).toLocaleDateString('fa-IR')
                            : 'امروز'}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Ticket Workspace Detail */}
        {selectedTicket && (
          <div className="lg:col-span-7 bg-white rounded-3xl border border-gray-100 shadow-xl overflow-hidden flex flex-col h-[750px] sticky top-20">
            
            {/* Ticket Header & Status Transition Actions */}
            <div className="p-4 bg-gray-50 border-b border-gray-100 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-mono text-xs font-bold text-indigo-600">
                    {selectedTicket.tracking_code || selectedTicket.id}
                  </span>
                  <h3 className="font-bold text-sm text-gray-900 mt-0.5">{selectedTicket.title}</h3>
                </div>
                <button
                  onClick={() => setSelectedTicket(null)}
                  className="p-1 text-gray-400 hover:text-gray-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Action Buttons for Specialist */}
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-gray-200">
                {(!selectedTicket.assigned_specialist_id && !selectedTicket.specialist_id) && (
                  <button
                    onClick={() => setConfirmModal({ isOpen: true, type: 'CLAIM', ticket: selectedTicket })}
                    className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center space-x-1 space-x-reverse"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>قبول مسئولیت تیکت</span>
                  </button>
                )}

                {selectedTicket.status === 'جدید' && (
                  <button
                    onClick={() => handleUpdateStatus('در حال بررسی')}
                    className="px-3 py-1.5 bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200 text-xs font-bold rounded-xl transition-colors flex items-center space-x-1 space-x-reverse"
                  >
                    <Play className="w-3.5 h-3.5 text-amber-600" />
                    <span>شروع بررسی</span>
                  </button>
                )}

                {selectedTicket.status !== 'حل شده' && selectedTicket.status !== 'بسته شده' && (
                  <button
                    disabled={selectedTicket.status === 'جدید'}
                    onClick={() => {
                      if (selectedTicket.status !== 'جدید') {
                        setConfirmModal({ isOpen: true, type: 'RESOLVE', ticket: selectedTicket });
                      }
                    }}
                    title={selectedTicket.status === 'جدید' ? 'ابتدا باید شروع بررسی را بزنید' : 'تغییر وضعیت به حل شده'}
                    className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-colors flex items-center space-x-1 space-x-reverse border ${
                      selectedTicket.status === 'جدید'
                        ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed opacity-60'
                        : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border-emerald-200 cursor-pointer'
                    }`}
                  >
                    <CheckCheck className="w-3.5 h-3.5 text-emerald-600" />
                    <span>تغییر به حل شده</span>
                    {selectedTicket.status === 'جدید' && (
                      <span className="text-[10px] text-amber-700 mr-1 font-normal">(پیش‌نیاز: شروع بررسی)</span>
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* Conversation Messages Thread */}
            <div className="flex-1 p-4 overflow-y-auto space-y-4 bg-gray-50/40">
              
              {/* Initial Student Post */}
              <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-sm space-y-2">
                <div className="flex items-center justify-between text-xs text-gray-500 pb-2 border-b border-gray-100">
                  <div className="flex items-center space-x-2 space-x-reverse">
                    <span className="font-bold text-gray-800">
                      دانشجو: {selectedTicket.student_name || 'نامعلوم'}
                    </span>
                    <span className="text-[10px] bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">
                      {selectedTicket.category}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-gray-400">
                    {selectedTicket.created_at
                      ? new Date(selectedTicket.created_at).toLocaleString('fa-IR')
                      : 'تاریخ ایجاد'}
                  </span>
                </div>
                <p className="text-xs text-gray-800 leading-relaxed font-medium">
                  {selectedTicket.description}
                </p>
                {selectedTicket.attachment_url && (
                  <div className="pt-2 border-t border-gray-100">
                    <a
                      href={selectedTicket.attachment_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center space-x-1.5 space-x-reverse text-xs text-blue-600 hover:underline font-medium"
                    >
                      <ImageIcon className="w-4 h-4" />
                      <span>مشاهده تصویر پیوست دانشجو</span>
                    </a>
                  </div>
                )}
              </div>

              {/* Message Thread */}
              {messages.map((msg, index) => {
                const isStudent = msg.sender_role === 'STUDENT' || msg.sender_type === 'STUDENT';
                return (
                  <div
                    key={msg.id || index}
                    className={`rounded-2xl p-4 border shadow-sm space-y-2 ${
                      isStudent
                        ? 'bg-white border-gray-200 mr-4'
                        : 'bg-indigo-50/60 border-indigo-200 ml-4'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs text-gray-500 pb-2 border-b border-gray-100">
                      <div className="flex items-center space-x-2 space-x-reverse">
                        <span className="font-bold text-gray-800">
                          {msg.sender_name || (isStudent ? 'دانشجو' : 'کارشناس آموزش')}
                        </span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full ${
                            isStudent
                              ? 'bg-blue-50 text-blue-700'
                              : 'bg-indigo-100 text-indigo-800 font-bold'
                          }`}
                        >
                          {isStudent ? 'دانشجو' : 'پاسخ کارشناس'}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono text-gray-400">
                        {msg.created_at
                          ? new Date(msg.created_at).toLocaleString('fa-IR')
                          : 'هم‌اکنون'}
                      </span>
                    </div>

                    <p className="text-xs text-gray-800 leading-relaxed font-medium">
                      {msg.content || msg.message}
                    </p>

                    {msg.attachment_url && (
                      <div className="pt-2 border-t border-gray-100">
                        <a
                          href={msg.attachment_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center space-x-1.5 space-x-reverse text-xs text-indigo-600 hover:underline font-medium"
                        >
                          <ImageIcon className="w-4 h-4" />
                          <span>مشاهده تصویر پیوست</span>
                        </a>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Specialist Reply Composer */}
            <form onSubmit={handleSendReply} className="p-4 bg-white border-t border-gray-100 space-y-3">
              {replyFileError && (
                <div className="p-2 bg-red-50 text-red-700 text-xs rounded-xl flex items-center space-x-1 space-x-reverse">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>{replyFileError}</span>
                </div>
              )}

              <div className="relative">
                <textarea
                  rows={2}
                  value={replyContent}
                  onChange={(e) => setReplyContent(e.target.value)}
                  placeholder="پاسخ رسمی کارشناس آموزش را بنویسید..."
                  className="w-full px-3.5 py-2.5 text-xs text-gray-900 bg-gray-50 border border-gray-200 rounded-2xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2 space-x-reverse">
                  <label
                    htmlFor="spec-reply-file"
                    className="p-2 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-xl cursor-pointer transition-colors text-xs flex items-center space-x-1 space-x-reverse"
                  >
                    <Upload className="w-4 h-4 text-indigo-600" />
                    <span className="hidden sm:inline text-[11px] font-medium">پیوست تصویر (Max 2MB)</span>
                  </label>
                  <input
                    type="file"
                    id="spec-reply-file"
                    accept="image/*"
                    onChange={(e) => handleReplyFileChange(e.target.files[0])}
                    className="hidden"
                  />
                  {replyAttachment && (
                    <span className="text-[10px] text-indigo-700 font-bold bg-indigo-50 border border-indigo-200 px-2 py-1 rounded-lg truncate max-w-[150px]">
                      {replyAttachment.name}
                    </span>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={replyLoading || !replyContent.trim() || Boolean(replyFileError)}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md shadow-indigo-500/20 transition-all flex items-center space-x-1.5 space-x-reverse disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>ارسال پاسخ کارشناس</span>
                </button>
              </div>
            </form>

          </div>
        )}
      </div>

      {/* Re-confirmation Modal for Claiming / Resolving Ticket */}
      {confirmModal.isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full border border-gray-100 overflow-hidden animate-scale-up">
            <div className={`p-5 text-white flex items-center justify-between ${
              confirmModal.type === 'CLAIM' ? 'bg-gradient-to-r from-amber-600 to-orange-600' : 'bg-gradient-to-r from-emerald-600 to-teal-700'
            }`}>
              <div className="flex items-center space-x-2.5 space-x-reverse">
                <AlertTriangle className="w-5 h-5 text-white" />
                <h3 className="font-bold text-base">
                  {confirmModal.type === 'CLAIM' ? 'تایید قبول مسئولیت تیکت' : 'تایید تغییر وضعیت به حل شده'}
                </h3>
              </div>
              <button
                onClick={() => setConfirmModal({ isOpen: false, type: null, ticket: null })}
                className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-gray-700">
                  <span>کد پیگیری:</span>
                  <span className="font-mono text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-lg">
                    {confirmModal.ticket?.tracking_code || confirmModal.ticket?.id}
                  </span>
                </div>
                <p className="text-xs text-gray-800 font-bold leading-snug">
                  {confirmModal.ticket?.title}
                </p>
                {confirmModal.ticket?.student_name && (
                  <p className="text-[11px] text-gray-500">
                    دانشجو: {confirmModal.ticket.student_name}
                  </p>
                )}
              </div>

              <p className="text-xs text-gray-600 leading-relaxed font-medium">
                {confirmModal.type === 'CLAIM'
                  ? 'آیا اطمینان دارید که می‌خواهید مسئولیت این تیکت را بر عهده بگیرید و آن را به لیست تیکت‌های خود اضافه کنید؟'
                  : 'آیا اطمینان دارید که این تیکت به طور کامل رسیدگی شده است و می‌خواهید وضعیت آن را به «حل شده» تغییر دهید؟'}
              </p>

              <div className="pt-3 flex items-center justify-end space-x-3 space-x-reverse border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setConfirmModal({ isOpen: false, type: null, ticket: null })}
                  className="px-4 py-2 text-xs font-bold text-gray-600 hover:bg-gray-100 rounded-xl transition-colors cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (confirmModal.type === 'CLAIM') {
                      handleClaimTicket(confirmModal.ticket);
                    } else if (confirmModal.type === 'RESOLVE') {
                      handleUpdateStatus('حل شده');
                    }
                    setConfirmModal({ isOpen: false, type: null, ticket: null });
                  }}
                  className={`px-5 py-2.5 text-xs font-bold text-white rounded-xl shadow-md transition-all flex items-center space-x-1.5 space-x-reverse cursor-pointer ${
                    confirmModal.type === 'CLAIM'
                      ? 'bg-amber-600 hover:bg-amber-700 shadow-amber-500/20'
                      : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/20'
                  }`}
                >
                  <CheckCheck className="w-4 h-4" />
                  <span>
                    {confirmModal.type === 'CLAIM' ? 'تایید و قبول مسئولیت' : 'تایید و تغییر به حل شده'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
