import React, { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiService } from '../services/api';
import {
  LayoutDashboard,
  User,
  Video,
  PlaySquare,
  BookOpen,
  Award,
  CreditCard,
  Users,
  UserPlus,
  Radio,
  CheckSquare,
  FilePlus,
  Home,
  ShieldCheck,
  ChevronRight,
  MessageSquare,
  ClipboardList,
  Lock
} from 'lucide-react';

export const Sidebar = ({ isOpen, onClose }) => {
  const { user, isAuthenticated } = useAuth();
  const [messageBadgeCount, setMessageBadgeCount] = useState(0);
  const [livePaymentStatus, setLivePaymentStatus] = useState(user?.paymentStatus || 'Not Paid');
  const [hasPendingPayments, setHasPendingPayments] = useState(false);

  const role = user?.role || 'student';

  useEffect(() => {
    setLivePaymentStatus(user?.paymentStatus || 'Not Paid');
  }, [user?.paymentStatus]);

  useEffect(() => {
    if (!isAuthenticated || role !== 'student') return undefined;
    let cancelled = false;
    const syncPaymentStatus = async () => {
      const res = await apiService.getStudentPaymentStatus(user?.id || user?.userId || 'me');
      if (!cancelled && res?.status) {
        setLivePaymentStatus(res.status);
      }
    };
    syncPaymentStatus();
    const onPaymentUpdated = () => syncPaymentStatus();
    window.addEventListener('plms-payment-updated', onPaymentUpdated);
    const intervalId = setInterval(syncPaymentStatus, 15000);
    return () => {
      cancelled = true;
      window.removeEventListener('plms-payment-updated', onPaymentUpdated);
      clearInterval(intervalId);
    };
  }, [isAuthenticated, role, user?.id, user?.userId]);

  useEffect(() => {
    if (!isAuthenticated || role !== 'admin') return undefined;
    let cancelled = false;
    const syncPendingPayments = async () => {
      try {
        const payments = await apiService.getAllPayments();
        if (!cancelled && Array.isArray(payments)) {
          setHasPendingPayments(payments.some(p => p.status === 'Pending'));
        }
      } catch {
        // ignore background poll errors
      }
    };
    syncPendingPayments();
    const onPaymentUpdated = () => syncPendingPayments();
    window.addEventListener('plms-payment-updated', onPaymentUpdated);
    const intervalId = setInterval(syncPendingPayments, 15000);
    return () => {
      cancelled = true;
      window.removeEventListener('plms-payment-updated', onPaymentUpdated);
      clearInterval(intervalId);
    };
  }, [isAuthenticated, role]);

  useEffect(() => {
    if (!isAuthenticated || (role !== 'student' && role !== 'admin')) {
      return undefined;
    }

    let cancelled = false;
    const fetchCount = async () => {
      const res = await apiService.getStudentMessages();
      if (cancelled || !res?.success) return;
      const count = role === 'admin' ? Number(res.pendingCount || 0) : Number(res.unreadCount || 0);
      setMessageBadgeCount(count);
    };

    fetchCount();
    const onUpdated = () => fetchCount();
    window.addEventListener('plms-messages-updated', onUpdated);
    const intervalId = setInterval(fetchCount, 30000);

    return () => {
      cancelled = true;
      window.removeEventListener('plms-messages-updated', onUpdated);
      clearInterval(intervalId);
    };
  }, [isAuthenticated, role]);

  if (!isAuthenticated) return null;

  const badgeText = messageBadgeCount > 0 ? (messageBadgeCount > 99 ? '99+' : String(messageBadgeCount)) : null;

  const isStudentLocked = role === 'student' && !/^(paid|approved|success)$/i.test(String(livePaymentStatus || '').trim());

  const studentNav = [
    { label: 'Dashboard', path: '/student', icon: LayoutDashboard },
    { label: 'Tutorials & Recordings', path: '/student/tutorials', icon: BookOpen, locked: isStudentLocked },
    { label: 'Quizzes', path: '/student/quizzes', icon: ClipboardList, locked: isStudentLocked },
    { label: 'Ask Your Teacher', path: '/student/messages', icon: MessageSquare, badge: badgeText },
    { label: 'Zoom Classes', path: '/student/zoom', icon: Video, locked: isStudentLocked },
    { label: 'Payments', path: '/student/payments', icon: CreditCard },
    { label: 'My Profile', path: '/student/profile', icon: User }
  ];

  // Parent Navigation Items
  const parentNav = [
    { label: 'Parent Dashboard', path: '/parent', icon: LayoutDashboard },
    { label: 'Child Details', path: '/parent/child-details', icon: User },
    { label: 'Academic Progress', path: '/parent/child-progress', icon: BookOpen },
    { label: 'Grades & Results', path: '/parent/child-grades', icon: Award },
    { label: 'Payments & Fee Slips', path: '/parent/child-payments', icon: CreditCard }
  ];

  // Streamlined Admin Navigation Items
  const adminNav = [
    { label: 'Admin Dashboard', path: '/admin', icon: LayoutDashboard },
    { label: 'Zoom Schedules', path: '/admin/zoom', icon: Video },
    { label: 'Student Management', path: '/admin/students', icon: Users },
    { label: 'Parent Management', path: '/admin/parents', icon: UserPlus },
    { label: 'Grade Manager', path: '/admin/grades', icon: Award },
    { label: 'Payments', path: '/admin/payments', icon: CreditCard, dot: hasPendingPayments },
    { label: 'Learning Content', path: '/admin/learning', icon: BookOpen },
    { label: 'Messages', path: '/admin/messages', icon: MessageSquare, badge: badgeText },
  ];

  const navItems = role === 'admin' ? adminNav : (role === 'parent' ? parentNav : studentNav);

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-30 bg-[#003153]/40 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* Sidebar Panel */}
      <aside
        className={`fixed top-16 bottom-0 left-0 z-30 w-64 bg-white border-r border-[#c0d9ec] transition-transform duration-300 ease-in-out lg:translate-x-0 ${isOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
          } flex flex-col justify-between overflow-y-auto`}
      >
        <div className="p-4 space-y-6">
          {/* User Role Card */}
          <div className="p-3.5 rounded-2xl bg-[#e6f0f7] border border-[#b0d1e8] flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-[#003153] text-white flex items-center justify-center font-bold shadow shrink-0 overflow-hidden">
              {user?.profilePicture ? (
                <img src={user.profilePicture} alt={user.name} className="w-full h-full object-cover" />
              ) : (
                <ShieldCheck className="w-6 h-6 text-white" />
              )}
            </div>
            <div className="overflow-hidden min-w-0">
              <p className="text-sm font-extrabold text-slate-900 truncate">{user?.name}</p>
              <p className="text-[10px] text-[#003153] font-black uppercase tracking-wider">
                {role} Portal
              </p>
            </div>
          </div>

          {/* Navigation Items */}
          <nav className="space-y-2">
            <p className="px-3 text-xs font-black text-[#003153] uppercase tracking-wider mb-2.5">
              System Menu
            </p>

            {navItems.map((item, idx) => {
              const Icon = item.icon;

              // Non-navigating option
              if (item.active === false) {
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={(e) => e.preventDefault()}
                    className="w-full flex items-center justify-between px-4 py-3 rounded-2xl text-sm font-extrabold text-slate-700 hover:text-[#003153] hover:bg-[#e6f0f7] transition-all"
                  >
                    <div className="flex items-center gap-3">
                      <Icon className="w-5 h-5 text-slate-600" />
                      <span>{item.label}</span>
                    </div>
                  </button>
                );
              }

              // Active route link with exact matching (end={true})
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={true}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex items-center justify-between px-4 py-3 rounded-2xl text-sm font-extrabold transition-all ${isActive
                      ? 'bg-[#003153] text-white shadow-md'
                      : 'text-slate-800 hover:text-[#003153] hover:bg-[#e6f0f7]'
                    }`
                  }
                >
                  <div className="flex items-center gap-3">
                    <Icon className="w-5 h-5 shrink-0" />
                    <span>{item.label}</span>
                  </div>

                  {item.badge && (
                    <span className="min-w-[22px] h-5 px-1.5 inline-flex items-center justify-center text-[11px] font-extrabold rounded-full bg-rose-500 text-white shadow-xs">
                      {item.badge}
                    </span>
                  )}
                  {!item.badge && item.dot && (
                    <span
                      className="w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-rose-200 animate-pulse shrink-0"
                      title="Pending payments awaiting review"
                    />
                  )}
                  {!item.badge && item.locked && (
                    <Lock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100">
          <NavLink
            to="/"
            onClick={onClose}
            className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-bold text-slate-700 hover:text-[#003153] hover:bg-[#e6f0f7] transition-colors"
          >
            <div className="flex items-center gap-2">
              <Home className="w-4 h-4 text-[#003153]" />
              <span>Public Landing</span>
            </div>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          </NavLink>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
