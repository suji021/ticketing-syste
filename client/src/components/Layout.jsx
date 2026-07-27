import React from 'react';
import Navbar from './Navbar';

export default function Layout({ children }) {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-vazir text-gray-900" dir="rtl">
      <Navbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {children}
      </main>
      <footer className="bg-white border-t border-gray-200 py-4 text-center text-xs text-gray-500">
        سامانه تیکتینگ تحت وب دانشگاههای متوسط &copy; {new Date().getFullYear()} — تمامی حقوق محفوظ است.
      </footer>
    </div>
  );
}
