import React, { useState } from 'react';
import { X, Upload, FileText, AlertTriangle, Image as ImageIcon, Trash2 } from 'lucide-react';
import { createTicket } from '../api';
import { useNotifications } from '../context/NotificationContext';

const CATEGORY_PRIORITY_MAP = {
  'امتحانات': { priority: 'بسیار بالا', bg: 'bg-red-100 text-red-800 border-red-200' },
  'برنامه و زمانبندی تحصیلی': { priority: 'بالا', bg: 'bg-orange-100 text-orange-800 border-orange-200' },
  'امور تحصیلی': { priority: 'متوسط', bg: 'bg-blue-100 text-blue-800 border-blue-200' },
  'سایر': { priority: 'متوسط', bg: 'bg-gray-100 text-gray-800 border-gray-200' },
  'شکایات و پیشنهادات': { priority: 'پایین', bg: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
};

const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB in bytes

export default function NewTicketModal({ isOpen, onClose, onTicketCreated }) {
  const { showToast } = useNotifications();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('امور تحصیلی');
  const [description, setDescription] = useState('');
  const [attachment, setAttachment] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [fileError, setFileError] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState('');

  if (!isOpen) return null;

  const currentPriorityInfo = CATEGORY_PRIORITY_MAP[category] || CATEGORY_PRIORITY_MAP['امور تحصیلی'];

  const handleFileChange = (file) => {
    setFileError('');
    if (!file) {
      setAttachment(null);
      setPreviewUrl(null);
      return;
    }

    // Client-side file size validation (Max 2MB)
    if (file.size > MAX_FILE_SIZE) {
      setFileError('خطا: حجم فایل پیوست نباید بیشتر از ۲ مگابایت باشد.');
      setAttachment(null);
      setPreviewUrl(null);
      return;
    }

    // File type validation (Images only)
    if (!file.type.startsWith('image/')) {
      setFileError('خطا: فقط فایل‌های تصویری (JPG, PNG, WebP) مجاز می‌باشند.');
      setAttachment(null);
      setPreviewUrl(null);
      return;
    }

    setAttachment(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setPreviewUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      setSubmitError('لطفا عنوان و متن درخواست را وارد نمایید.');
      return;
    }

    setLoading(true);
    setSubmitError('');

    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('category', category);
      formData.append('description', description);
      if (attachment) {
        formData.append('attachment', attachment);
      }

      const res = await createTicket(formData);
      showToast('ثبت موفق تیکت', `تیکت با کد پیگیری ${res.tracking_code || res.id} ثبت گردید.`, 'success');
      
      if (onTicketCreated) {
        onTicketCreated(res);
      }
      onClose();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'خطا در ثبت تیکت';
      setSubmitError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl max-w-xl w-full border border-gray-100 overflow-hidden animate-scale-up">
        
        {/* Modal Header */}
        <div className="p-5 bg-gradient-to-r from-blue-600 to-indigo-700 text-white flex items-center justify-between">
          <div className="flex items-center space-x-2.5 space-x-reverse">
            <FileText className="w-5 h-5 text-blue-200" />
            <h3 className="font-bold text-base">ثبت تیکت جدید</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-blue-200 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body / Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {submitError && (
            <div className="p-3.5 bg-red-50 text-red-700 text-xs rounded-xl border border-red-200 flex items-center space-x-2 space-x-reverse">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          {/* Title input */}
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              عنوان تیکت / موضوع درخواست <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثلا: درخواست گواهی اشتغال به تحصیل یا اعتراض به نمره..."
              className="w-full px-3.5 py-2.5 text-xs text-gray-900 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              required
            />
          </div>

          {/* Category Dropdown & Auto Priority */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                دسته‌بندی <span className="text-red-500">*</span>
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs text-gray-900 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer"
              >
                {Object.keys(CATEGORY_PRIORITY_MAP).map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                اولویت سیستم (خودکار)
              </label>
              <div className="h-10 flex items-center">
                <span
                  className={`inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-bold border ${currentPriorityInfo.bg}`}
                >
                  اولویت: {currentPriorityInfo.priority}
                </span>
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              شرح دقیق درخواست / مشکل <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="توضیحات کامل و دقیق خود را اینجا بنویسید..."
              className="w-full px-3.5 py-2.5 text-xs text-gray-900 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              required
            />
          </div>

          {/* Image Attachment Dropzone with 2MB Validation */}
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              پیوست تصویر (اختیاری - حداکثر ۲ مگابایت)
            </label>

            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-2xl p-4 text-center cursor-pointer transition-colors ${
                fileError
                  ? 'border-red-300 bg-red-50/50'
                  : attachment
                  ? 'border-emerald-300 bg-emerald-50/30'
                  : 'border-gray-200 bg-gray-50/50 hover:bg-gray-100/50 hover:border-blue-300'
              }`}
            >
              <input
                type="file"
                id="ticket-file-input"
                accept="image/*"
                onChange={(e) => handleFileChange(e.target.files[0])}
                className="hidden"
              />

              {!attachment ? (
                <label htmlFor="ticket-file-input" className="cursor-pointer block">
                  <Upload className="w-6 h-6 text-gray-400 mx-auto mb-1" />
                  <p className="text-xs font-medium text-gray-700">
                    برای انتخاب یا رها کردن تصویر اینجا کلیک کنید
                  </p>
                  <p className="text-[10px] text-gray-400 mt-1">فرمت‌های مجاز: PNG, JPG, JPEG (حداکثر 2MB)</p>
                </label>
              ) : (
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3 space-x-reverse">
                    {previewUrl ? (
                      <img
                        src={previewUrl}
                        alt="Preview"
                        className="w-12 h-12 object-cover rounded-lg border border-gray-200"
                      />
                    ) : (
                      <ImageIcon className="w-8 h-8 text-blue-500" />
                    )}
                    <div className="text-right">
                      <p className="text-xs font-bold text-gray-800 truncate max-w-[200px]">
                        {attachment.name}
                      </p>
                      <p className="text-[10px] text-gray-500">
                        {(attachment.size / (1024 * 1024)).toFixed(2)} مگابایت
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setAttachment(null);
                      setPreviewUrl(null);
                      setFileError('');
                    }}
                    className="p-1.5 text-red-500 hover:bg-red-100 rounded-lg transition-colors"
                    title="حذف فایل"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            {/* Validation Error Message */}
            {fileError && (
              <p className="text-xs text-red-600 font-bold mt-1.5 flex items-center space-x-1 space-x-reverse">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>{fileError}</span>
              </p>
            )}
          </div>

          {/* Modal Footer Buttons */}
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
              disabled={loading || Boolean(fileError)}
              className="px-6 py-2.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-xl shadow-md shadow-blue-500/20 transition-all flex items-center space-x-2 space-x-reverse"
            >
              {loading ? (
                <span>در حال ثبت...</span>
              ) : (
                <>
                  <FileText className="w-4 h-4" />
                  <span>ثبت تیکت</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
