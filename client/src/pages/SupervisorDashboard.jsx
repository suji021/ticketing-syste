import React, { useState, useEffect } from 'react';
import { getTickets, getSpecialists } from '../api';
import { useNotifications } from '../context/NotificationContext';
import AuditTrailModal from '../components/AuditTrailModal';
import ReassignModal from '../components/ReassignModal';
import {
  Shield,
  Search,
  Filter,
  UserCheck,
  Lock,
  Clock,
  Eye,
  RefreshCw,
  FileSpreadsheet,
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

export default function SupervisorDashboard() {
  const { showToast } = useNotifications();
  const [tickets, setTickets] = useState([]);
  const [specialists, setSpecialists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [specialistFilter, setSpecialistFilter] = useState('ALL');

  // Modals state
  const [auditTicket, setAuditTicket] = useState(null);
  const [reassignTicketTarget, setReassignTicketTarget] = useState(null);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const [tData, sData] = await Promise.all([
        getTickets().catch(() => []),
        getSpecialists().catch(() => []),
      ]);
      setTickets(Array.isArray(tData) ? tData : []);
      setSpecialists(Array.isArray(sData) ? sData : []);
    } catch (err) {
      showToast('خطا', 'خطا در دریافت اطلاعات نظارتی سرپرستی', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const filteredTickets = tickets.filter((t) => {
    const matchesSearch =
      !searchQuery ||
      (t.title && t.title.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (t.tracking_code && t.tracking_code.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (t.student_name && t.student_name.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesCat = categoryFilter === 'ALL' || t.category === categoryFilter;
    const matchesStatus = statusFilter === 'ALL' || t.status === statusFilter;
    const matchesSpec =
      specialistFilter === 'ALL' ||
      String(t.specialist_id) === String(specialistFilter) ||
      t.specialist_user_code === specialistFilter;

    return matchesSearch && matchesCat && matchesStatus && matchesSpec;
  });

  return (
    <div className="space-y-6">
      
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-purple-800 via-indigo-900 to-slate-900 rounded-3xl p-6 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl font-extrabold flex items-center space-x-2 space-x-reverse">
            <Shield className="w-6 h-6 text-purple-300" />
            <span>داشبورد نظارت و مدیریت سرپرست آموزش</span>
          </h2>
          <p className="text-xs text-purple-200">
            نظارت بر عملکرد کارشناسان، مدیریت ارجاعات و مشاهده سوابق مکالمات (Immutable Audit Trail)
          </p>
        </div>

        <button
          onClick={fetchDashboardData}
          className="px-4 py-2.5 bg-white/10 hover:bg-white/20 border border-white/20 text-white rounded-2xl text-xs font-bold transition-all flex items-center justify-center space-x-2 space-x-reverse"
        >
          <RefreshCw className="w-4 h-4" />
          <span>بروزرسانی داده‌ها</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          
          {/* Search */}
          <div className="relative">
            <input
              type="text"
              placeholder="جستجو کد پیگیری، عنوان یا دانشجو..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-3 pr-9 py-2.5 text-xs bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20"
            />
            <Search className="w-4 h-4 text-gray-400 absolute right-3 top-3" />
          </div>

          {/* Category Filter */}
          <div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full text-xs bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 font-medium focus:outline-none cursor-pointer"
            >
              <option value="ALL">همه دسته‌بندی‌ها</option>
              <option value="امور تحصیلی">امور تحصیلی</option>
              <option value="امتحانات">امتحانات</option>
              <option value="برنامه و زمانبندی تحصیلی">برنامه و زمانبندی</option>
              <option value="شکایات و پیشنهادات">شکایات و پیشنهادات</option>
              <option value="سایر">سایر</option>
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full text-xs bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 font-medium focus:outline-none cursor-pointer"
            >
              <option value="ALL">همه وضعیت‌ها</option>
              <option value="جدید">جدید</option>
              <option value="در حال بررسی">در حال بررسی</option>
              <option value="پاسخ داده شده">پاسخ داده شده</option>
              <option value="حل شده">حل شده</option>
              <option value="بسته شده">بسته شده</option>
            </select>
          </div>

          {/* Specialist Filter */}
          <div>
            <select
              value={specialistFilter}
              onChange={(e) => setSpecialistFilter(e.target.value)}
              className="w-full text-xs bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 font-medium focus:outline-none cursor-pointer"
            >
              <option value="ALL">همه کارشناسان</option>
              {specialists.map((s) => (
                <option key={s.id || s.user_code} value={s.id || s.user_code}>
                  {s.name} ({s.user_code})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Ticket Table */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-gray-100 flex items-center justify-between">
          <h3 className="font-bold text-sm text-gray-900 flex items-center space-x-2 space-x-reverse">
            <span>فهرست کامل تیکت‌های دانشگاه</span>
            <span className="bg-purple-100 text-purple-800 text-xs font-mono px-2 py-0.5 rounded-full font-bold">
              {filteredTickets.length} مورد
            </span>
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-gray-50 text-gray-500 font-bold border-b border-gray-100">
              <tr>
                <th className="p-4">کد پیگیری</th>
                <th className="p-4">عنوان تیکت</th>
                <th className="p-4">دانشجو</th>
                <th className="p-4">دسته‌بندی</th>
                <th className="p-4">اولویت</th>
                <th className="p-4">کارشناس مسئول</th>
                <th className="p-4">وضعیت</th>
                <th className="p-4 text-center">عملیات مدیریت</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-gray-700">
              {loading ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-gray-400 font-medium">
                    در حال دریافت داده‌های نظارتی...
                  </td>
                </tr>
              ) : filteredTickets.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-gray-400 font-medium">
                    هیچ تیکتی با مشخصات انتخابی یافت نشد.
                  </td>
                </tr>
              ) : (
                filteredTickets.map((ticket) => (
                  <tr key={ticket.id || ticket.tracking_code} className="hover:bg-gray-50/80 transition-colors">
                    
                    <td className="p-4 font-mono font-bold text-purple-700">
                      {ticket.tracking_code || `TCK-${ticket.id}`}
                    </td>

                    <td className="p-4 font-bold text-gray-900 max-w-xs truncate">
                      {ticket.title}
                    </td>

                    <td className="p-4 font-medium text-gray-800">
                      {ticket.student_name || 'دانشجو'}
                    </td>

                    <td className="p-4">
                      <span className="bg-gray-100 text-gray-700 px-2.5 py-1 rounded-lg font-medium">
                        {ticket.category}
                      </span>
                    </td>

                    <td className="p-4">
                      <span className={`px-2.5 py-0.5 rounded-md font-bold border text-[10px] ${PRIORITY_BADGES[ticket.priority] || 'bg-gray-100'}`}>
                        {ticket.priority || 'متوسط'}
                      </span>
                    </td>

                    <td className="p-4 font-medium">
                      {ticket.specialist_name ? (
                        <span className="text-gray-900 font-semibold">{ticket.specialist_name}</span>
                      ) : (
                        <span className="text-amber-600 bg-amber-50 px-2 py-0.5 rounded-md text-[11px] font-bold">
                          بدون کارشناس
                        </span>
                      )}
                    </td>

                    <td className="p-4">
                      <span className={`px-2.5 py-1 rounded-full font-bold border text-[10px] ${STATUS_BADGES[ticket.status] || 'bg-gray-100'}`}>
                        {ticket.status}
                      </span>
                    </td>

                    {/* Action Buttons */}
                    <td className="p-4">
                      <div className="flex items-center justify-center space-x-2 space-x-reverse">
                        
                        {/* Audit Trail Button */}
                        <button
                          onClick={() => setAuditTicket(ticket)}
                          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-bold transition-colors flex items-center space-x-1 space-x-reverse"
                          title="مشاهده تاریخچه کامل مکالمات"
                        >
                          <Lock className="w-3.5 h-3.5 text-purple-600" />
                          <span>Audit Log</span>
                        </button>

                        {/* Reassign Button */}
                        <button
                          onClick={() => setReassignTicketTarget(ticket)}
                          className="px-3 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200 rounded-xl font-bold transition-colors flex items-center space-x-1 space-x-reverse"
                          title="انتقال تیکت به کارشناس دیگر"
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>تغییر کارشناس</span>
                        </button>
                      </div>
                    </td>

                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Audit Trail Modal */}
      <AuditTrailModal
        isOpen={Boolean(auditTicket)}
        ticket={auditTicket}
        onClose={() => setAuditTicket(null)}
      />

      {/* Specialist Reassign Modal */}
      <ReassignModal
        isOpen={Boolean(reassignTicketTarget)}
        ticket={reassignTicketTarget}
        onClose={() => setReassignTicketTarget(null)}
        onReassigned={() => {
          fetchDashboardData();
        }}
      />
    </div>
  );
}
