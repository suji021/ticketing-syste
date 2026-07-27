import React, { useState, useEffect } from 'react';
import { getTickets, getTicketById, addTicketMessage, updateTicketStatus } from '../api';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import NewTicketModal from '../components/NewTicketModal';
import {
  Plus,
  Ticket,
  Clock,
  CheckCircle,
  MessageSquare,
  Search,
  Filter,
  Send,
  Upload,
  Image as ImageIcon,
  AlertTriangle,
  ChevronLeft,
  X,
  FileText,
  User,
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

export default function StudentDashboard() {
  const { user } = useAuth();
  const { showToast } = useNotifications();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [messages, setMessages] = useState([]);
  const [replyContent, setReplyContent] = useState('');
  const [replyAttachment, setReplyAttachment] = useState(null);
  const [replyFileError, setReplyFileError] = useState('');
  const [replyLoading, setReplyLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const fetchStudentTickets = async () => {
    setLoading(true);
    try {
      const data = await getTickets();
      setTickets(Array.isArray(data) ? data : []);
    } catch (err) {
      setError('خطا در دریافت لیست تیکت‌ها');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudentTickets();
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
      showToast('ارسال پاسخ', 'پاسخ شما با موفقیت ثبت گردید.', 'success');
      setReplyContent('');
      setReplyAttachment(null);
      
      // Refresh ticket details
      const updatedDetail = await getTicketById(ticketId);
      setSelectedTicket(updatedDetail);
      setMessages(updatedDetail.messages || []);
      fetchStudentTickets();
    } catch (err) {
      showToast('خطا', 'خطا در ثبت پاسخ', 'error');
    } finally {
      setReplyLoading(false);
    }
  };

  const handleCloseTicket = async () => {
    if (!selectedTicket) return;
    try {
      const ticketId = selectedTicket.id || selectedTicket.ticket_id;
      await updateTicketStatus(ticketId, 'حل شده');
      showToast('بروزرسانی وضعیت', 'تیکت به وضعیت "حل شده" تغییر یافت.', 'success');
      const updated = await getTicketById(ticketId);
      setSelectedTicket(updated);
      fetchStudentTickets();
    } catch (err) {
      showToast('خطا', 'خطا در بستن تیکت', 'error');
    }
  };

  // Filtering
  const filteredTickets = tickets.filter((t) => {
    const matchesSearch =
      (t.title && t.title.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (t.tracking_code && t.tracking_code.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCat = categoryFilter === 'ALL' || t.category === categoryFilter;
    const matchesStatus = statusFilter === 'ALL' || t.status === statusFilter;
    return matchesSearch && matchesCat && matchesStatus;
  });

  const stats = {
    total: tickets.length,
    newCount: tickets.filter((t) => t.status === 'جدید').length,
    answered: tickets.filter((t) => t.status === 'پاسخ داده شده').length,
    resolved: tickets.filter((t) => t.status === 'حل شده' || t.status === 'بسته شده').length,
  };

  return (
    <div className="space-y-6">
      
      {/* Top Banner & Action */}
      <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-800 rounded-3xl p-6 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl font-extrabold flex items-center space-x-2 space-x-reverse">
            <span>خوش آمدید، {user?.name || 'دانشجوی گرامی'}</span>
          </h2>
          <p className="text-xs text-blue-100 leading-relaxed">
            از طریق این پنل می‌توانید درخواست‌ها و مشکلات آموزشی خود را ثبت و پیگیری نمایید.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="px-5 py-3 bg-white text-blue-700 hover:bg-blue-50 font-bold text-xs rounded-2xl shadow-lg transition-all flex items-center justify-center space-x-2 space-x-reverse cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>ثبت تیکت جدید</span>
        </button>
      </div>

      {/* Metrics Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex items-center space-x-3 space-x-reverse">
          <div className="p-3 bg-blue-50 rounded-xl text-blue-600">
            <Ticket className="w-5 h-5" />
          </div>
          <div>
            <div className="text-lg font-extrabold text-gray-900">{stats.total}</div>
            <div className="text-xs text-gray-500 font-medium">کل تیکت‌ها</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex items-center space-x-3 space-x-reverse">
          <div className="p-3 bg-amber-50 rounded-xl text-amber-600">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className="text-lg font-extrabold text-gray-900">{stats.newCount}</div>
            <div className="text-xs text-gray-500 font-medium">در انتظار بررسی</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex items-center space-x-3 space-x-reverse">
          <div className="p-3 bg-purple-50 rounded-xl text-purple-600">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div>
            <div className="text-lg font-extrabold text-gray-900">{stats.answered}</div>
            <div className="text-xs text-gray-500 font-medium">پاسخ داده شده</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex items-center space-x-3 space-x-reverse">
          <div className="p-3 bg-emerald-50 rounded-xl text-emerald-600">
            <CheckCircle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-lg font-extrabold text-gray-900">{stats.resolved}</div>
            <div className="text-xs text-gray-500 font-medium">حل شده</div>
          </div>
        </div>
      </div>

      {/* Main Content Layout: Ticket List & Ticket Drawer Detail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left / Main Column: Ticket List */}
        <div className={`${selectedTicket ? 'lg:col-span-6 xl:col-span-5' : 'lg:col-span-12'} transition-all duration-300 space-y-4`}>
          
          {/* Search & Filter Bar */}
          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex flex-col sm:flex-row gap-3 items-center justify-between">
            <div className="relative w-full sm:w-64">
              <input
                type="text"
                placeholder="جستجو با عنوان یا کد پیگیری..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-3 pr-9 py-2 text-xs bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
              <Search className="w-4 h-4 text-gray-400 absolute right-3 top-2.5" />
            </div>

            <div className="flex items-center space-x-2 space-x-reverse w-full sm:w-auto">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="text-xs bg-gray-50 border border-gray-200 rounded-xl px-2.5 py-2 font-medium focus:outline-none cursor-pointer"
              >
                <option value="ALL">همه دسته‌بندی‌ها</option>
                <option value="امور تحصیلی">امور تحصیلی</option>
                <option value="امتحانات">امتحانات</option>
                <option value="برنامه و زمانبندی تحصیلی">برنامه و زمانبندی</option>
                <option value="شکایات و پیشنهادات">شکایات و پیشنهادات</option>
                <option value="سایر">سایر</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="text-xs bg-gray-50 border border-gray-200 rounded-xl px-2.5 py-2 font-medium focus:outline-none cursor-pointer"
              >
                <option value="ALL">همه وضعیت‌ها</option>
                <option value="جدید">جدید</option>
                <option value="در حال بررسی">در حال بررسی</option>
                <option value="پاسخ داده شده">پاسخ داده شده</option>
                <option value="حل شده">حل شده</option>
              </select>
            </div>
          </div>

          {/* Tickets Cards */}
          {loading ? (
            <div className="bg-white rounded-2xl p-12 text-center text-gray-400 text-xs font-medium">
              در حال دریافت لیست تیکت‌ها...
            </div>
          ) : filteredTickets.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center text-gray-400 border border-gray-100">
              <Ticket className="w-12 h-12 mx-auto mb-3 opacity-30 text-blue-600" />
              <p className="text-sm font-bold text-gray-700">تیکتی یافت نشد</p>
              <p className="text-xs text-gray-400 mt-1">شما هنوز هیچ تیکتی ثبت نکرده‌اید یا فیلتر صادق نیست.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredTickets.map((t) => {
                const isSelected = selectedTicket && (selectedTicket.id === t.id || selectedTicket.ticket_id === t.id);
                return (
                  <div
                    key={t.id || t.tracking_code}
                    onClick={() => handleSelectTicket(t)}
                    className={`bg-white rounded-2xl p-4 border transition-all cursor-pointer hover:shadow-md ${
                      isSelected
                        ? 'border-blue-500 ring-2 ring-blue-500/20 bg-blue-50/20'
                        : 'border-gray-100 hover:border-gray-200'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-mono text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-lg">
                        {t.tracking_code || `TCK-${t.id}`}
                      </span>
                      <div className="flex items-center space-x-2 space-x-reverse">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${PRIORITY_BADGES[t.priority] || 'bg-gray-100'}`}>
                          {t.priority || 'متوسط'}
                        </span>
                        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${STATUS_BADGES[t.status] || 'bg-gray-100'}`}>
                          {t.status}
                        </span>
                      </div>
                    </div>

                    <h4 className="font-bold text-sm text-gray-900 mb-1 leading-snug">{t.title}</h4>
                    <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed mb-3">
                      {t.description}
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

        {/* Right / Detail Column: Ticket Message Thread */}
        {selectedTicket && (
          <div className="lg:col-span-6 xl:col-span-7 bg-white rounded-3xl border border-gray-100 shadow-xl overflow-hidden flex flex-col h-[750px] sticky top-20">
            
            {/* Thread Header */}
            <div className="p-4 bg-gray-50 border-b border-gray-100 flex items-center justify-between">
              <div className="space-y-0.5">
                <div className="flex items-center space-x-2 space-x-reverse">
                  <span className="font-mono text-xs font-bold text-blue-600">
                    {selectedTicket.tracking_code || selectedTicket.id}
                  </span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${STATUS_BADGES[selectedTicket.status]}`}>
                    {selectedTicket.status}
                  </span>
                </div>
                <h3 className="font-bold text-sm text-gray-900">{selectedTicket.title}</h3>
              </div>

              <div className="flex items-center space-x-2 space-x-reverse">
                {selectedTicket.status !== 'حل شده' && selectedTicket.status !== 'بسته شده' && (
                  <button
                    onClick={handleCloseTicket}
                    className="px-3 py-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 text-xs font-bold rounded-xl transition-colors flex items-center space-x-1 space-x-reverse"
                  >
                    <CheckCircle className="w-3.5 h-3.5" />
                    <span>علامت به‌عنوان حل شده</span>
                  </button>
                )}
                <button
                  onClick={() => setSelectedTicket(null)}
                  className="p-1 text-gray-400 hover:text-gray-600 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Messages Scroll Area */}
            <div className="flex-1 p-4 overflow-y-auto space-y-4 bg-gray-50/40">
              
              {/* First Ticket Message */}
              <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-sm space-y-2">
                <div className="flex items-center justify-between text-xs text-gray-500 pb-2 border-b border-gray-100">
                  <div className="flex items-center space-x-2 space-x-reverse">
                    <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-[10px]">
                      {user?.name?.[0] || 'د'}
                    </div>
                    <span className="font-bold text-gray-800">{selectedTicket.student_name || user?.name}</span>
                    <span className="text-[10px] bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">نویسنده</span>
                  </div>
                  <span className="text-[10px] font-mono text-gray-400">
                    {selectedTicket.created_at
                      ? new Date(selectedTicket.created_at).toLocaleString('fa-IR')
                      : 'ثبت اول'}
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
                      <span>مشاهده تصویر پیوست</span>
                    </a>
                  </div>
                )}
              </div>

              {/* Reply Thread Messages */}
              {messages.map((msg, index) => {
                const isStudent = msg.sender_role === 'STUDENT' || msg.sender_type === 'STUDENT';
                return (
                  <div
                    key={msg.id || index}
                    className={`rounded-2xl p-4 border shadow-sm space-y-2 ${
                      isStudent
                        ? 'bg-white border-gray-200 mr-4'
                        : 'bg-purple-50/50 border-purple-200 ml-4'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs text-gray-500 pb-2 border-b border-gray-100">
                      <div className="flex items-center space-x-2 space-x-reverse">
                        <div
                          className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[10px] ${
                            isStudent
                              ? 'bg-blue-100 text-blue-600'
                              : 'bg-purple-100 text-purple-700'
                          }`}
                        >
                          {isStudent ? 'د' : 'ک'}
                        </div>
                        <span className="font-bold text-gray-800">
                          {msg.sender_name || (isStudent ? 'دانشجو' : 'کارشناس آموزش')}
                        </span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full ${
                            isStudent
                              ? 'bg-blue-50 text-blue-700'
                              : 'bg-purple-100 text-purple-800 font-bold'
                          }`}
                        >
                          {isStudent ? 'دانشجو' : 'کارشناس آموزش'}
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
                          className="inline-flex items-center space-x-1.5 space-x-reverse text-xs text-blue-600 hover:underline font-medium"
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

            {/* Student Reply Composer Box */}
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
                  placeholder="پاسخ خود را اینجا بنویسید..."
                  className="w-full px-3.5 py-2.5 text-xs text-gray-900 bg-gray-50 border border-gray-200 rounded-2xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2 space-x-reverse">
                  <label
                    htmlFor="reply-file"
                    className="p-2 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-xl cursor-pointer transition-colors text-xs flex items-center space-x-1 space-x-reverse"
                    title="پیوست تصویر"
                  >
                    <Upload className="w-4 h-4 text-blue-600" />
                    <span className="hidden sm:inline text-[11px] font-medium">پیوست تصویر (Max 2MB)</span>
                  </label>
                  <input
                    type="file"
                    id="reply-file"
                    accept="image/*"
                    onChange={(e) => handleReplyFileChange(e.target.files[0])}
                    className="hidden"
                  />
                  {replyAttachment && (
                    <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 border border-emerald-200 px-2 py-1 rounded-lg truncate max-w-[150px]">
                      {replyAttachment.name}
                    </span>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={replyLoading || !replyContent.trim() || Boolean(replyFileError)}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-md shadow-blue-500/20 transition-all flex items-center space-x-1.5 space-x-reverse disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>ارسال پاسخ</span>
                </button>
              </div>
            </form>

          </div>
        )}
      </div>

      {/* New Ticket Modal */}
      <NewTicketModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onTicketCreated={() => {
          fetchStudentTickets();
        }}
      />
    </div>
  );
}
