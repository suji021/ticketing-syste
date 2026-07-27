import React, { useState, useEffect } from 'react';
import { X, UserCheck, AlertCircle } from 'lucide-react';
import { reassignTicket, getSpecialists } from '../api';
import { useNotifications } from '../context/NotificationContext';

export default function ReassignModal({ isOpen, ticket, onClose, onReassigned }) {
  const { showToast } = useNotifications();
  const [specialists, setSpecialists] = useState([]);
  const [selectedSpecialist, setSelectedSpecialist] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      getSpecialists()
        .then((data) => {
          setSpecialists(data || []);
          if (data && data.length > 0) {
            setSelectedSpecialist(data[0].id || data[0].user_code);
          }
        })
        .catch(() => {
          // Fallback static list
          const fallback = [
            { id: 2, name: 'کارشناس آموزش', user_code: 'exp2001' },
            { id: 3, name: 'کارشناس ثانی', user_code: 'exp2002' },
          ];
          setSpecialists(fallback);
          setSelectedSpecialist(fallback[0].id);
        });
    }
  }, [isOpen]);

  if (!isOpen || !ticket) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedSpecialist) return;

    setLoading(true);
    setError('');

    try {
      await reassignTicket(ticket.id || ticket.ticket_id, selectedSpecialist);
      const specObj = specialists.find((s) => String(s.id) === String(selectedSpecialist) || s.user_code === selectedSpecialist);
      const specName = specObj ? specObj.name : selectedSpecialist;

      showToast('انتقال تیکت', `تیکت ${ticket.tracking_code || ticket.id} به ${specName} واگذار گردید.`, 'success');
      if (onReassigned) onReassigned();
      onClose();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'خطا در ارجاع تیکت';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full border border-gray-100 overflow-hidden animate-scale-up">
        
        {/* Modal Header */}
        <div className="p-5 bg-gradient-to-r from-purple-600 to-indigo-700 text-white flex items-center justify-between">
          <div className="flex items-center space-x-2.5 space-x-reverse">
            <UserCheck className="w-5 h-5 text-purple-200" />
            <h3 className="font-bold text-base">ارجاع تیکت به کارشناس جدید</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-purple-200 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 text-red-700 text-xs rounded-xl border border-red-200 flex items-center space-x-2 space-x-reverse">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="bg-gray-50 p-3.5 rounded-2xl border border-gray-100 space-y-1">
            <p className="text-xs font-bold text-gray-800">
              کد پیگیری: <span className="font-mono text-blue-600">{ticket.tracking_code || ticket.id}</span>
            </p>
            <p className="text-xs text-gray-600 truncate">عنوان: {ticket.title}</p>
            <p className="text-[11px] text-gray-500">
              کارشناس فعلی: {ticket.specialist_name || 'بدون کارشناس'}
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1.5">
              انتخاب کارشناس جدید <span className="text-red-500">*</span>
            </label>
            <select
              value={selectedSpecialist}
              onChange={(e) => setSelectedSpecialist(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs text-gray-900 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 cursor-pointer"
            >
              {specialists.map((spec) => (
                <option key={spec.id || spec.user_code} value={spec.id || spec.user_code}>
                  {spec.name} ({spec.user_code})
                </option>
              ))}
            </select>
          </div>

          <div className="pt-4 flex items-center justify-end space-x-3 space-x-reverse border-t border-gray-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
            >
              انصراف
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 disabled:opacity-50 rounded-xl shadow-md shadow-purple-500/20 transition-all flex items-center space-x-2 space-x-reverse"
            >
              {loading ? (
                <span>در حال انتقال...</span>
              ) : (
                <>
                  <UserCheck className="w-4 h-4" />
                  <span>تایید و ارجاع</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
