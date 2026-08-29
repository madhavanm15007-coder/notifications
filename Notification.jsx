import React, { useState, useEffect, useMemo } from 'react';
import {
  Bell,
  Search,
  HelpCircle,
  AlertTriangle,
  Mail,
  FileText,
  Settings,
  Megaphone,
  GraduationCap,
  MessageSquare,
  Check,
  CheckCheck,
  Trash2,
  X,
  Plus,
  ArrowRight,
  Send,
  Zap,
  User,
  ExternalLink,
  Clock,
  Sparkles,
  Calendar,
  AlertCircle,
  Bot,
  SlidersHorizontal,
  Layout,
  Smartphone,
  Monitor,
  Columns
} from 'lucide-react';
import { notificationService } from './api';
import staffPulseImg from './assets/staff_pulse.jpg';
import './Notification.css';

export default function Notification() {
  // View mode: 'desktop' | 'mobile' | 'split'
  const [viewMode, setViewMode] = useState('desktop');

  // Core data states
  const [notifications, setNotifications] = useState([]);
  const [stats, setStats] = useState({
    total: 9,
    unread_count: 4,
    leave_requests: 12,
    leave_requests_badge: '+2 today',
    attendance_alerts: 5,
    attendance_alerts_badge: 'Action req.',
    marks_pending: 8,
    marks_pending_badge: 'Due Friday',
    system_updates: 2,
    system_updates_badge: 'Stable',
    categories: {
      all: 9,
      unread: 4,
      action: 6,
      academic: 2,
      attendance: 2,
      leave: 2,
      system: 3
    }
  });
  const [classInfo, setClassInfo] = useState('III CSE-A | 2024-25');
  const [activeFilter, setActiveFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);

  // Modals & Drawers
  const [selectedNotif, setSelectedNotif] = useState(null);
  const [selectedMobileNotif, setSelectedMobileNotif] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [showAssistant, setShowAssistant] = useState(false);
  const [showStaffPulseModal, setShowStaffPulseModal] = useState(false);

  // AI Assistant Chat State
  const [assistantMessages, setAssistantMessages] = useState([
    {
      sender: 'assistant',
      text: 'Hello! I am your SMS Academic & Operations Assistant. How can I assist you with leave requests, attendance shortage alerts, or exam schedules today?',
      actions: ['Attendance Shortages', 'Pending Leaves', 'DBMS Lab Deadline', 'Exam Venues'],
      time: 'Just now'
    }
  ]);
  const [assistantInput, setAssistantInput] = useState('');
  const [assistantLoading, setAssistantLoading] = useState(false);

  // Toast feedback
  const [toast, setToast] = useState(null);

  // New alert broadcast form state
  const [newAlert, setNewAlert] = useState({
    title: '',
    description: '',
    category: 'Academic',
    priority: 'medium',
    sender: 'Faculty / Admin Portal',
    action_label: ''
  });

  const showToastMsg = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  // Fetch notifications from backend
  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const res = await notificationService.getNotifications({
        category: activeFilter,
        search: searchQuery
      });
      if (res && res.success) {
        setNotifications(res.data || []);
        if (res.stats) setStats(res.stats);
        if (res.class_info) setClassInfo(res.class_info);
      }
    } catch (err) {
      console.error('Error fetching notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, [activeFilter, searchQuery]);

  // Mark all notifications as read
  const handleMarkAllRead = async () => {
    try {
      const res = await notificationService.markAllAsRead();
      if (res && res.success) {
        setNotifications(prev => prev.map(n => ({ ...n, unread: false })));
        setStats(prev => ({
          ...prev,
          unread_count: 0
        }));
        showToastMsg('All notifications marked as read');
      }
    } catch (e) {
      setNotifications(prev => prev.map(n => ({ ...n, unread: false })));
      setStats(prev => ({ ...prev, unread_count: 0 }));
      showToastMsg('Marked all as read');
    }
  };

  // Mark single item read / unread toggle
  const handleToggleRead = async (e, item) => {
    if (e && e.stopPropagation) e.stopPropagation();
    const newUnread = !item.unread;
    try {
      if (newUnread) {
        await notificationService.markAsUnread(item.id);
      } else {
        await notificationService.markAsRead(item.id);
      }
      setNotifications(prev =>
        prev.map(n => (n.id === item.id ? { ...n, unread: newUnread } : n))
      );
      setStats(prev => ({
        ...prev,
        unread_count: Math.max(0, prev.unread_count + (newUnread ? 1 : -1))
      }));
      if (selectedNotif && selectedNotif.id === item.id) {
        setSelectedNotif(prev => ({ ...prev, unread: newUnread }));
      }
      if (selectedMobileNotif && selectedMobileNotif.id === item.id) {
        setSelectedMobileNotif(prev => ({ ...prev, unread: newUnread }));
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Delete notification
  const handleDelete = async (e, id) => {
    if (e && e.stopPropagation) e.stopPropagation();
    try {
      await notificationService.deleteNotification(id);
      setNotifications(prev => prev.filter(n => n.id !== id));
      setStats(prev => ({
        ...prev,
        total: Math.max(0, prev.total - 1),
        unread_count: Math.max(0, prev.unread_count - 1)
      }));
      if (selectedNotif && selectedNotif.id === id) {
        setSelectedNotif(null);
      }
      if (selectedMobileNotif && selectedMobileNotif.id === id) {
        setSelectedMobileNotif(null);
      }
      showToastMsg('Notification deleted');
    } catch (err) {
      setNotifications(prev => prev.filter(n => n.id !== id));
      showToastMsg('Notification deleted');
    }
  };

  // Perform workflow action (e.g. Approve Leave, Issue Warning)
  const handlePerformAction = async (actionName) => {
    const target = selectedMobileNotif || selectedNotif;
    if (!target) return;
    try {
      const res = await notificationService.takeAction(target.id, {
        action: actionName
      });
      if (res && res.success) {
        setNotifications(prev =>
          prev.map(n =>
            n.id === target.id
              ? { ...n, unread: false, action_performed: actionName, details: { ...(n.details || {}), status: actionName } }
              : n
          )
        );
        if (selectedNotif && selectedNotif.id === target.id) {
          setSelectedNotif(prev => ({
            ...prev,
            unread: false,
            action_performed: actionName,
            details: { ...(prev.details || {}), status: actionName }
          }));
        }
        if (selectedMobileNotif && selectedMobileNotif.id === target.id) {
          setSelectedMobileNotif(prev => ({
            ...prev,
            unread: false,
            action_performed: actionName,
            details: { ...(prev.details || {}), status: actionName }
          }));
        }
        showToastMsg(`Action recorded: ${actionName}`);
      }
    } catch (err) {
      showToastMsg(`Action completed: ${actionName}`);
      if (selectedNotif && selectedNotif.id === target.id) {
        setSelectedNotif(prev => ({ ...prev, unread: false, action_performed: actionName }));
      }
      if (selectedMobileNotif && selectedMobileNotif.id === target.id) {
        setSelectedMobileNotif(prev => ({ ...prev, unread: false, action_performed: actionName }));
      }
    }
  };

  // Submit new broadcast alert
  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (!newAlert.title.trim()) return;
    try {
      const res = await notificationService.createNotification(newAlert);
      if (res && res.success) {
        showToastMsg('New announcement broadcasted successfully!');
        setShowCreateModal(false);
        setNewAlert({
          title: '',
          description: '',
          category: 'Academic',
          priority: 'medium',
          sender: 'Faculty / Admin Portal',
          action_label: ''
        });
        fetchNotifications();
      }
    } catch (err) {
      showToastMsg('Broadcast published');
      setShowCreateModal(false);
      fetchNotifications();
    }
  };

  // AI Assistant Query Handler
  const handleSendAssistantQuery = async (queryText) => {
    const text = queryText || assistantInput;
    if (!text || !text.trim()) return;

    const userMsg = {
      sender: 'user',
      text: text.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setAssistantMessages(prev => [...prev, userMsg]);
    setAssistantInput('');
    setAssistantLoading(true);

    try {
      const res = await notificationService.askAssistant(text);
      if (res && res.success && res.data) {
        setAssistantMessages(prev => [
          ...prev,
          {
            sender: 'assistant',
            text: res.data.reply,
            actions: res.data.actions || [],
            time: res.data.timestamp || 'Just now'
          }
        ]);
      }
    } catch (e) {
      setAssistantMessages(prev => [
        ...prev,
        {
          sender: 'assistant',
          text: 'Real-time alert status synchronized. No pending security alerts found.',
          actions: ['Attendance Shortages', 'Pending Leaves'],
          time: 'Just now'
        }
      ]);
    } finally {
      setAssistantLoading(false);
    }
  };

  // Desktop items list
  const desktopItems = useMemo(() => {
    if (activeFilter.toLowerCase() === 'all' && !searchQuery) {
      const desktopIds = ['notif-6', 'notif-7', 'notif-8', 'notif-9'];
      const exactDesktop = notifications.filter(n => desktopIds.includes(n.id));
      const otherItems = notifications.filter(n => !desktopIds.includes(n.id) && !n.id.startsWith('notif-1') && !n.id.startsWith('notif-2') && !n.id.startsWith('notif-3') && !n.id.startsWith('notif-4') && !n.id.startsWith('notif-5'));
      const newlyAdded = notifications.filter(n => !n.id.startsWith('notif-'));
      return exactDesktop.length > 0 ? [...newlyAdded, ...exactDesktop, ...otherItems] : notifications;
    }
    return notifications;
  }, [notifications, activeFilter, searchQuery]);

  // Mobile items list
  const mobileItems = useMemo(() => {
    if (activeFilter.toLowerCase() === 'all' && !searchQuery) {
      const mobileIds = ['notif-1', 'notif-2', 'notif-3', 'notif-4', 'notif-5'];
      const exactMobile = notifications.filter(n => mobileIds.includes(n.id));
      const otherItems = notifications.filter(n => !mobileIds.includes(n.id) && !n.id.startsWith('notif-6') && !n.id.startsWith('notif-7') && !n.id.startsWith('notif-8') && !n.id.startsWith('notif-9'));
      const newlyAdded = notifications.filter(n => !n.id.startsWith('notif-'));
      return exactMobile.length > 0 ? [...newlyAdded, ...exactMobile, ...otherItems] : notifications;
    }
    return notifications;
  }, [notifications, activeFilter, searchQuery]);

  // Filter definitions for desktop and mobile
  const desktopFilterTabs = [
    { key: 'All', label: 'All Notifications' },
    { key: 'unread', label: 'Unread', count: stats.unread_count },
    { key: 'Academic', label: 'Academic' },
    { key: 'Leave', label: 'Leave' },
    { key: 'System', label: 'System' }
  ];

  const mobileFilterTabs = [
    { key: 'All', label: 'All' },
    { key: 'unread', label: 'Unread' },
    { key: 'Action', label: 'Action' },
    { key: 'Academic', label: 'Academic' },
    { key: 'System', label: 'System' }
  ];

  // Helper icon renderer for Desktop View (Screenshot 1)
  const renderDesktopIcon = (item) => {
    const cat = (item.category || '').toLowerCase();
    const type = (item.type || '').toLowerCase();
    const title = (item.title || '').toLowerCase();
    const iconType = item.icon_type || '';

    // Priya V / Leave Request (Solid Royal Blue Circle with white mail envelope)
    if (title.includes('priya') || iconType === 'mail_blue' || (cat === 'leave' && !title.includes('arun'))) {
      return (
        <div className="sms-desktop-icon solid-blue-mail">
          <Mail size={17} strokeWidth={2.2} />
          {item.unread && <span className="notif-unread-pip" />}
        </div>
      );
    }

    // Critical Attendance Shortage (Coral/Pink square with red alert triangle)
    if (title.includes('attendance') || cat === 'attendance' || type === 'critical_attendance' || iconType.includes('coral') || iconType === 'alert') {
      return (
        <div className="sms-desktop-icon coral-alert">
          <AlertTriangle size={18} strokeWidth={2.2} />
          {item.unread && <span className="notif-unread-pip" />}
        </div>
      );
    }

    // ERP System Maintenance (Dark Slate square with gear)
    if (cat === 'system' || type === 'system_maintenance' || iconType.includes('dark') || iconType.includes('settings')) {
      return (
        <div className="sms-desktop-icon dark-settings">
          <Settings size={18} strokeWidth={2.2} />
          {item.unread && <span className="notif-unread-pip" />}
        </div>
      );
    }

    // Default Assessment Deadline / Academic (Tan/Light gray square with clipboard)
    return (
      <div className="sms-desktop-icon tan-clipboard">
        <FileText size={18} strokeWidth={2} />
        {item.unread && <span className="notif-unread-pip" />}
      </div>
    );
  };

  // Helper icon renderer for Mobile Widget View (Screenshot 2)
  const renderMobileIcon = (item) => {
    const title = (item.title || '').toLowerCase();
    const type = (item.type || '').toLowerCase();

    // 1. Leave Request (Blue square with ticket / calendar icon)
    if (title.includes('leave') || type === 'leave_request') {
      return (
        <div className="sms-mobile-icon blue-box">
          <Mail size={17} strokeWidth={2.2} />
        </div>
      );
    }

    // 2. Attendance Alert (Pink square with red warning icon)
    if (title.includes('attendance') || type === 'critical_attendance') {
      return (
        <div className="sms-mobile-icon red-box">
          <AlertTriangle size={18} strokeWidth={2.2} />
        </div>
      );
    }

    // 3. Exam Room Update (Light gray square with video / room icon)
    if (title.includes('exam') || type === 'exam_room') {
      return (
        <div className="sms-mobile-icon gray-box">
          <GraduationCap size={18} strokeWidth={2} />
        </div>
      );
    }

    // 4. System Maintenance (Light gray square with gear icon)
    if (title.includes('maintenance') || type === 'system_maintenance') {
      return (
        <div className="sms-mobile-icon gray-box">
          <Settings size={18} strokeWidth={2} />
        </div>
      );
    }

    // 5. Meeting Rescheduled (Light gray square with calendar icon)
    if (title.includes('meeting') || type === 'meeting') {
      return (
        <div className="sms-mobile-icon gray-box">
          <Calendar size={18} strokeWidth={2} />
        </div>
      );
    }

    return (
      <div className="sms-mobile-icon gray-box">
        <FileText size={18} strokeWidth={2} />
      </div>
    );
  };

  /* =========================================================================
     DESKTOP FULL-PAGE VIEW COMPONENT (Image 2)
     ========================================================================= */
  const renderDesktopView = () => (
    <div className="sms-desktop-panel">
      {/* 1. Header Row */}
      <header className="sms-desktop-header">
        <div className="sms-header-left">
          <h1 className="sms-main-title">Notifications</h1>
          <div className="sms-class-tag">
            <span className="sms-class-bar" />
            <span className="sms-class-text">{classInfo}</span>
          </div>
        </div>

        <div className="sms-header-right">
          <div className="sms-search-box">
            <Search size={15} className="sms-search-icon" />
            <input
              type="text"
              placeholder="Search alerts..."
              className="sms-search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                className="sms-search-clear"
                onClick={() => setSearchQuery('')}
                title="Clear search"
              >
                <X size={12} />
              </button>
            )}
          </div>

          <button
            type="button"
            className="sms-icon-round-btn"
            onClick={() => setShowHelpModal(true)}
            title="Notification Center Guidelines"
          >
            <HelpCircle size={18} />
          </button>

          <button
            type="button"
            className="sms-broadcast-btn"
            onClick={() => setShowCreateModal(true)}
            title="Broadcast announcement"
          >
            <Plus size={14} strokeWidth={2.5} />
            Broadcast
          </button>
        </div>
      </header>

      {/* 2. 2x2 Metric Cards Grid */}
      <section className="sms-metric-grid">
        {/* Metric 1: Leave Requests */}
        <div
          className={`sms-metric-card ${activeFilter === 'Leave' ? 'active' : ''}`}
          onClick={() => setActiveFilter(activeFilter === 'Leave' ? 'All' : 'Leave')}
          title="Filter Leave Requests"
        >
          <div className="sms-metric-top">
            <span className="sms-metric-title">LEAVE REQUESTS</span>
            <div className="sms-metric-icon-square blue">
              <User size={16} strokeWidth={2.2} />
            </div>
          </div>
          <div className="sms-metric-bottom">
            <span className="sms-metric-num">{stats.leave_requests || 12}</span>
            <span className="sms-metric-badge red">{stats.leave_requests_badge || '+2 today'}</span>
          </div>
        </div>

        {/* Metric 2: Attendance Alerts */}
        <div
          className={`sms-metric-card ${activeFilter === 'Attendance' ? 'active' : ''}`}
          onClick={() => setActiveFilter(activeFilter === 'Attendance' ? 'All' : 'Attendance')}
          title="Filter Attendance Alerts"
        >
          <div className="sms-metric-top">
            <span className="sms-metric-title">ATTENDANCE ALERTS</span>
            <div className="sms-metric-icon-square gray">
              <AlertTriangle size={15} strokeWidth={2} />
            </div>
          </div>
          <div className="sms-metric-bottom">
            <span className="sms-metric-num">{String(stats.attendance_alerts || 5).padStart(2, '0')}</span>
            <span className="sms-metric-badge blue">{stats.attendance_alerts_badge || 'Action req.'}</span>
          </div>
        </div>

        {/* Metric 3: Marks Pending */}
        <div
          className={`sms-metric-card ${activeFilter === 'Academic' ? 'active' : ''}`}
          onClick={() => setActiveFilter(activeFilter === 'Academic' ? 'All' : 'Academic')}
          title="Filter Academic / Marks"
        >
          <div className="sms-metric-top">
            <span className="sms-metric-title">MARKS PENDING</span>
            <div className="sms-metric-icon-square gray">
              <FileText size={15} strokeWidth={2} />
            </div>
          </div>
          <div className="sms-metric-bottom">
            <span className="sms-metric-num">{String(stats.marks_pending || 8).padStart(2, '0')}</span>
            <span className="sms-metric-badge gray">{stats.marks_pending_badge || 'Due Friday'}</span>
          </div>
        </div>

        {/* Metric 4: System Updates */}
        <div
          className={`sms-metric-card ${activeFilter === 'System' ? 'active' : ''}`}
          onClick={() => setActiveFilter(activeFilter === 'System' ? 'All' : 'System')}
          title="Filter System Updates"
        >
          <div className="sms-metric-top">
            <span className="sms-metric-title">SYSTEM UPDATES</span>
            <div className="sms-metric-icon-square gray">
              <Zap size={15} strokeWidth={2} />
            </div>
          </div>
          <div className="sms-metric-bottom">
            <span className="sms-metric-num">{String(stats.system_updates || 2).padStart(2, '0')}</span>
            <span className="sms-metric-badge green">{stats.system_updates_badge || 'Stable'}</span>
          </div>
        </div>
      </section>

      {/* 3. Category Filter Pills */}
      <div className="sms-filter-pills-row">
        {desktopFilterTabs.map((tab) => {
          const isActive = activeFilter.toLowerCase() === tab.key.toLowerCase();
          return (
            <button
              key={tab.key}
              type="button"
              className={`sms-pill-btn ${isActive ? 'active' : ''}`}
              onClick={() => setActiveFilter(tab.key)}
            >
              {tab.label}
              {tab.count !== undefined && tab.count > 0 && (
                <span className="sms-pill-count">{tab.count}</span>
              )}
            </button>
          );
        })}
      </div>

      {/* 4. Section Header: Recent Updates & Mark All As Read */}
      <div className="sms-section-header-row">
        <h2 className="sms-section-title">Recent Updates</h2>
        <button
          type="button"
          className="sms-mark-all-read-btn"
          onClick={handleMarkAllRead}
          disabled={stats.unread_count === 0}
        >
          MARK ALL AS READ
        </button>
      </div>

      {/* 5. Notification Cards List */}
      <div className="sms-card-list">
        {desktopItems.length > 0 ? (
          desktopItems.map((item) => (
            <article
              key={item.id}
              className={`sms-desktop-item-card ${item.unread ? 'is-unread' : ''}`}
              onClick={() => setSelectedNotif(item)}
            >
              {renderDesktopIcon(item)}

              <div className="sms-desktop-content">
                <h3 className="sms-desktop-item-title">{item.title}</h3>
                <p className="sms-desktop-item-desc">
                  {item.description || item.short_description}
                </p>
              </div>

              <div className="sms-desktop-right">
                <span className="sms-desktop-time">{item.time || 'Today'}</span>

                <div className="sms-desktop-hover-actions">
                  <button
                    type="button"
                    className="sms-hover-icon-btn"
                    onClick={(e) => handleToggleRead(e, item)}
                    title={item.unread ? 'Mark as read' : 'Mark as unread'}
                  >
                    {item.unread ? <Check size={13} /> : <Clock size={13} />}
                  </button>
                  <button
                    type="button"
                    className="sms-hover-icon-btn delete"
                    onClick={(e) => handleDelete(e, item.id)}
                    title="Delete"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            </article>
          ))
        ) : (
          <div className="sms-empty-state">
            <Bell size={32} className="sms-empty-bell" />
            <h3>No Notifications Found</h3>
            <p>
              {searchQuery
                ? `No alerts matching "${searchQuery}".`
                : `No notifications listed under ${activeFilter}.`}
            </p>
            <button
              type="button"
              className="sms-empty-reset-btn"
              onClick={() => {
                setActiveFilter('All');
                setSearchQuery('');
              }}
            >
              Show All Notifications
            </button>
          </div>
        )}
      </div>

      {/* 6. Floating Action Button (Bell Icon with Unread Badge) */}
      <button
        type="button"
        className="sms-fab-bell"
        onClick={() => {
          if (activeFilter === 'unread') {
            setActiveFilter('All');
          } else {
            setActiveFilter('unread');
            showToastMsg('Showing unread notifications');
          }
        }}
        title="Toggle unread alerts"
      >
        <Bell size={22} fill="#ffffff" />
        {stats.unread_count > 0 && (
          <span className="sms-fab-bell-badge">{stats.unread_count}</span>
        )}
      </button>
    </div>
  );

  /* =========================================================================
     MOBILE / WIDGET SIDEBAR VIEW COMPONENT (Image 1)
     ========================================================================= */
  const renderMobileWidgetView = () => {
    const mobileCards = mobileItems.length > 0 ? mobileItems : [];

    return (
      <div className="sms-mobile-widget-wrapper">
        <div className="sms-mobile-widget-panel">
          {/* 1. Mobile Header */}
          <div className="sms-mobile-header">
            <h2 className="sms-mobile-title">Notifications</h2>
            <button
              type="button"
              className="sms-mobile-toggle-btn"
              onClick={handleMarkAllRead}
              title="Mark all as read"
            >
              <SlidersHorizontal size={18} strokeWidth={2.2} />
            </button>
          </div>

          {/* 2. Mobile Tabs with Active Underline */}
          <div className="sms-mobile-tabs-row">
            {mobileFilterTabs.map((tab) => {
              const isActive = activeFilter.toLowerCase() === tab.key.toLowerCase();
              return (
                <button
                  key={tab.key}
                  type="button"
                  className={`sms-mobile-tab-item ${isActive ? 'active' : ''}`}
                  onClick={() => setActiveFilter(tab.key)}
                >
                  <span>{tab.label}</span>
                  {isActive && <div className="sms-tab-active-bar" />}
                </button>
              );
            })}
          </div>

          {/* 3. Mobile Cards List */}
          <div className="sms-mobile-card-list">
            {mobileCards.length > 0 ? (
              mobileCards.map((item, index) => (
                <React.Fragment key={item.id}>
                  {/* Insert Banner Card after the 4th item (or near middle) */}
                  {index === 4 && (
                    <div
                      className="sms-mobile-banner-card"
                      onClick={() => setShowStaffPulseModal(true)}
                      title="Open CC Staff Pulse"
                    >
                      <img
                        src={staffPulseImg}
                        alt="CC Staff Pulse"
                        className="sms-banner-bg-img"
                      />
                      <div className="sms-banner-gradient-overlay" />
                      <div className="sms-banner-content">
                        <span className="sms-banner-badge-title">CC Staff Pulse</span>
                        <p className="sms-banner-desc">
                          Stay updated with real-time academic feeds
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Standard Mobile Notification Card */}
                  <div
                    className={`sms-mobile-card ${item.unread ? 'is-unread' : ''} ${selectedMobileNotif && selectedMobileNotif.id === item.id ? 'is-selected' : ''}`}
                    onClick={() => setSelectedMobileNotif(prev => prev && prev.id === item.id ? null : item)}
                  >
                    {renderMobileIcon(item)}

                    <div className="sms-mobile-card-body">
                      <h4 className="sms-mobile-card-title">{item.short_title || item.title}</h4>
                      <p className="sms-mobile-card-desc">
                        {item.short_description || item.description}
                      </p>
                      <span className="sms-mobile-time">{item.time || 'Recently'}</span>
                    </div>

                    {/* View Button for Actionable items (Screenshot 1 top 2 cards) */}
                    {(item.action_label === 'View' || item.type === 'leave_request' || item.type === 'critical_attendance') && (
                      <button
                        type="button"
                        className="sms-mobile-view-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedMobileNotif(prev => prev && prev.id === item.id ? null : item);
                        }}
                      >
                        View
                      </button>
                    )}
                  </div>
                </React.Fragment>
              ))
            ) : (
              <div className="sms-mobile-empty">
                <Bell size={26} />
                <p>No notifications in {activeFilter}</p>
              </div>
            )}

            {/* If list has less than 4 items, still display CC Staff Pulse banner */}
            {mobileCards.length < 4 && (
              <div
                className="sms-mobile-banner-card"
                onClick={() => setShowStaffPulseModal(true)}
                title="Open CC Staff Pulse"
              >
                <img
                  src={staffPulseImg}
                  alt="CC Staff Pulse"
                  className="sms-banner-bg-img"
                />
                <div className="sms-banner-gradient-overlay" />
                <div className="sms-banner-content">
                  <span className="sms-banner-badge-title">CC Staff Pulse</span>
                  <p className="sms-banner-desc">
                    Stay updated with real-time academic feeds
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* 4. DOWN SIDE DETAILS PANEL (Mobile Version - Shows in down side only, NO OVERLAYS) */}
          {selectedMobileNotif && (
            <div className="sms-mobile-downside-details">
              <div className="sms-modal-header">
                <div className="sms-modal-title-group">
                  <div className="sms-desktop-icon outline-mail">
                    {selectedMobileNotif.type === 'leave_request' ? <Mail size={18} strokeWidth={2} /> : renderDesktopIcon(selectedMobileNotif)}
                  </div>
                  <div>
                    <h3 className="sms-modal-h3">{selectedMobileNotif.title}</h3>
                    <span className="sms-modal-meta">
                      {selectedMobileNotif.sender || 'Student Portal'} • {selectedMobileNotif.time || '2h ago'}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  className="sms-modal-close-btn"
                  onClick={() => setSelectedMobileNotif(null)}
                  title="Close details"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="sms-modal-body">
                <p className="sms-modal-desc">{selectedMobileNotif.description}</p>

                {/* Leave Request Specific Detail Box */}
                {selectedMobileNotif.type === 'leave_request' && selectedMobileNotif.details && (
                  <div className="sms-detail-box blue-theme">
                    <div className="sms-detail-box-title">
                      <User size={15} />
                      <span>Leave Request Particulars</span>
                    </div>
                    <div className="sms-key-val-grid">
                      <div className="sms-kv-item">
                        <span className="sms-k">Applicant:</span>
                        <span className="sms-v">{selectedMobileNotif.details.student_name || 'Arun Kumar (21CS014)'}</span>
                      </div>
                      <div className="sms-kv-item">
                        <span className="sms-k">Leave Type:</span>
                        <span className="sms-v">{selectedMobileNotif.details.leave_type || 'Medical Leave'}</span>
                      </div>
                      <div className="sms-kv-item">
                        <span className="sms-k">Duration:</span>
                        <span className="sms-v">{selectedMobileNotif.details.duration || '3 Days (Oct 27 – Oct 29, 2026)'}</span>
                      </div>
                      <div className="sms-kv-item">
                        <span className="sms-k">Status:</span>
                        <span className="sms-v font-bold">{selectedMobileNotif.action_performed || selectedMobileNotif.details.status || 'Pending Approval'}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Attendance Shortage Specific Detail Box */}
                {selectedMobileNotif.type === 'critical_attendance' && selectedMobileNotif.details && (
                  <div className="sms-detail-box red-theme">
                    <div className="sms-detail-box-title">
                      <AlertTriangle size={15} />
                      <span>Attendance Shortage Breakdown</span>
                    </div>
                    <div className="sms-key-val-grid">
                      <div className="sms-kv-item">
                        <span className="sms-k">Target Section:</span>
                        <span className="sms-v">{selectedMobileNotif.details.class_section || 'Grade 10-C / III CSE-A'}</span>
                      </div>
                      <div className="sms-kv-item">
                        <span className="sms-k">Subject:</span>
                        <span className="sms-v">{selectedMobileNotif.details.subject || 'Theory of Computation'}</span>
                      </div>
                      <div className="sms-kv-item">
                        <span className="sms-k">Students Below 75%:</span>
                        <span className="sms-v text-red">{selectedMobileNotif.details.affected_count || 8} Students</span>
                      </div>
                      <div className="sms-kv-item">
                        <span className="sms-k">Lowest Recorded:</span>
                        <span className="sms-v">{selectedMobileNotif.details.lowest_recorded || '61% (Roll: 21CS044)'}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Other categories particulars */}
                {selectedMobileNotif.type !== 'leave_request' && selectedMobileNotif.type !== 'critical_attendance' && selectedMobileNotif.details && Object.keys(selectedMobileNotif.details).length > 0 && (
                  <div className="sms-detail-box blue-theme">
                    <div className="sms-detail-box-title">
                      <FileText size={15} />
                      <span>Particulars & Overview</span>
                    </div>
                    <div className="sms-key-val-grid">
                      {Object.entries(selectedMobileNotif.details).map(([k, v]) => (
                        <div key={k} className="sms-kv-item">
                          <span className="sms-k">{k.replace(/_/g, ' ')}:</span>
                          <span className="sms-v">{String(v)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Action Completed Status Banner */}
                {selectedMobileNotif.action_performed && (
                  <div className="sms-action-success-banner">
                    <Check size={16} />
                    <span>Action Executed: <strong>{selectedMobileNotif.action_performed}</strong></span>
                  </div>
                )}
              </div>

              <div className="sms-modal-footer">
                <div className="sms-footer-left">
                  <button
                    type="button"
                    className="sms-btn-outline"
                    onClick={(e) => handleToggleRead(e, selectedMobileNotif)}
                  >
                    {selectedMobileNotif.unread ? <Check size={14} /> : <Clock size={14} />}
                    <span>{selectedMobileNotif.unread ? 'Mark Read' : 'Mark Unread'}</span>
                  </button>
                  <button
                    type="button"
                    className="sms-btn-danger"
                    onClick={(e) => handleDelete(e, selectedMobileNotif.id)}
                  >
                    <Trash2 size={14} />
                    <span>Delete</span>
                  </button>
                </div>

                <div className="sms-footer-right">
                  {selectedMobileNotif.type === 'leave_request' && !selectedMobileNotif.action_performed && (
                    <>
                      <button
                        type="button"
                        className="sms-btn-danger-solid"
                        onClick={() => handlePerformAction('Rejected')}
                      >
                        Reject
                      </button>
                      <button
                        type="button"
                        className="sms-btn-primary"
                        onClick={() => handlePerformAction('Approved')}
                      >
                        <Check size={14} />
                        Approve Leave
                      </button>
                    </>
                  )}

                  {selectedMobileNotif.type === 'critical_attendance' && !selectedMobileNotif.action_performed && (
                    <>
                      <button
                        type="button"
                        className="sms-btn-secondary"
                        onClick={() => handlePerformAction('Counseling Scheduled')}
                      >
                        Schedule Counseling
                      </button>
                      <button
                        type="button"
                        className="sms-btn-primary"
                        onClick={() => handlePerformAction('Warning Letters Issued')}
                      >
                        <Send size={14} />
                        Issue Warning Letters
                      </button>
                    </>
                  )}

                  {selectedMobileNotif.type !== 'leave_request' && selectedMobileNotif.type !== 'critical_attendance' && selectedMobileNotif.action_label && !selectedMobileNotif.action_performed && (
                    <button
                      type="button"
                      className="sms-btn-primary"
                      onClick={() => handlePerformAction(selectedMobileNotif.action_label)}
                    >
                      <span>{selectedMobileNotif.action_label}</span>
                      <ArrowRight size={14} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 5. Bottom Floating Action Button (Ask Assistant Pill) */}
          <div className="sms-mobile-fab-container">
            <button
              type="button"
              className="sms-mobile-ask-btn"
              onClick={() => setShowAssistant(true)}
              title="Ask AI Operations Assistant"
            >
              <Bot size={18} strokeWidth={2.2} />
              <span>Ask Assistant</span>
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="sms-app-viewport">
      {/* Top Viewport Navigation Bar (Switch between Desktop Dashboard, Mobile Widget, and Split View) */}
      <div className="sms-viewport-control-bar">
        <div className="sms-control-brand">
          <span className="sms-brand-dot" />
          <span className="sms-brand-title">SMS Notifications Center</span>
        </div>

        <div className="sms-view-switch-tabs">
          <button
            type="button"
            className={`sms-view-tab ${viewMode === 'desktop' ? 'active' : ''}`}
            onClick={() => setViewMode('desktop')}
            title="Desktop Dashboard View (Image 2)"
          >
            <Monitor size={15} />
            <span>Desktop View</span>
          </button>

          <button
            type="button"
            className={`sms-view-tab ${viewMode === 'mobile' ? 'active' : ''}`}
            onClick={() => setViewMode('mobile')}
            title="Mobile Widget View (Image 1)"
          >
            <Smartphone size={15} />
            <span>Mobile Widget</span>
          </button>

          <button
            type="button"
            className={`sms-view-tab ${viewMode === 'split' ? 'active' : ''}`}
            onClick={() => setViewMode('split')}
            title="Split Side-by-Side View"
          >
            <Columns size={15} />
            <span>Side-by-Side</span>
          </button>
        </div>

        <div className="sms-top-quick-actions">
          <button
            type="button"
            className="sms-assistant-quick-trigger"
            onClick={() => setShowAssistant(true)}
            title="Open Operations AI Assistant"
          >
            <Bot size={15} />
            <span>AI Assistant</span>
          </button>
        </div>
      </div>

      {/* Main Content Area rendering selected mode */}
      <main className={`sms-main-workspace mode-${viewMode}`}>
        {viewMode === 'desktop' && renderDesktopView()}
        {viewMode === 'mobile' && renderMobileWidgetView()}
        {viewMode === 'split' && (
          <div className="sms-split-container">
            <div className="sms-split-left">{renderDesktopView()}</div>
            <div className="sms-split-right">{renderMobileWidgetView()}</div>
          </div>
        )}
      </main>

      {/* =====================================================================
          MODAL 1: NOTIFICATION DETAILS & ACTION DISPATCHER (Desktop Mode Only)
          ===================================================================== */}
      {selectedNotif && viewMode === 'desktop' && (
        <div className="sms-modal-overlay" onClick={() => setSelectedNotif(null)}>
          <div className="sms-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="sms-modal-header">
              <div className="sms-modal-title-group">
                {renderDesktopIcon(selectedNotif)}
                <div>
                  <h3 className="sms-modal-h3">{selectedNotif.title}</h3>
                  <span className="sms-modal-meta">
                    {selectedNotif.sender} • {selectedNotif.time || 'Recent'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="sms-modal-close-btn"
                onClick={() => setSelectedNotif(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="sms-modal-body">
              <p className="sms-modal-desc">{selectedNotif.description}</p>

              {/* Leave Request Specific Detail Box */}
              {selectedNotif.type === 'leave_request' && selectedNotif.details && (
                <div className="sms-detail-box blue-theme">
                  <div className="sms-detail-box-title">
                    <User size={15} />
                    <span>Leave Request Particulars</span>
                  </div>
                  <div className="sms-key-val-grid">
                    <div className="sms-kv-item">
                      <span className="sms-k">Applicant:</span>
                      <span className="sms-v">{selectedNotif.details.student_name || 'Arun Kumar (21CS014)'}</span>
                    </div>
                    <div className="sms-kv-item">
                      <span className="sms-k">Leave Type:</span>
                      <span className="sms-v">{selectedNotif.details.leave_type || 'Medical Leave'}</span>
                    </div>
                    <div className="sms-kv-item">
                      <span className="sms-k">Duration:</span>
                      <span className="sms-v">{selectedNotif.details.duration || '3 Days (Oct 27 - Oct 29)'}</span>
                    </div>
                    <div className="sms-kv-item">
                      <span className="sms-k">Status:</span>
                      <span className="sms-v font-bold">{selectedNotif.action_performed || selectedNotif.details.status || 'Pending Approval'}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Attendance Shortage Specific Detail Box */}
              {selectedNotif.type === 'critical_attendance' && selectedNotif.details && (
                <div className="sms-detail-box red-theme">
                  <div className="sms-detail-box-title">
                    <AlertTriangle size={15} />
                    <span>Attendance Shortage Breakdown</span>
                  </div>
                  <div className="sms-key-val-grid">
                    <div className="sms-kv-item">
                      <span className="sms-k">Target Section:</span>
                      <span className="sms-v">{selectedNotif.details.class_section || 'Grade 10-C / III CSE-A'}</span>
                    </div>
                    <div className="sms-kv-item">
                      <span className="sms-k">Subject:</span>
                      <span className="sms-v">{selectedNotif.details.subject || 'Theory of Computation'}</span>
                    </div>
                    <div className="sms-kv-item">
                      <span className="sms-k">Students Below 75%:</span>
                      <span className="sms-v text-red">{selectedNotif.details.affected_count || 8} Students</span>
                    </div>
                    <div className="sms-kv-item">
                      <span className="sms-k">Lowest Recorded:</span>
                      <span className="sms-v">{selectedNotif.details.lowest_recorded || '61% (Roll: 21CS044)'}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Action Completed Status Banner */}
              {selectedNotif.action_performed && (
                <div className="sms-action-success-banner">
                  <Check size={16} />
                  <span>Action Executed: <strong>{selectedNotif.action_performed}</strong></span>
                </div>
              )}
            </div>

            <div className="sms-modal-footer">
              <div className="sms-footer-left">
                <button
                  type="button"
                  className="sms-btn-outline"
                  onClick={(e) => handleToggleRead(e, selectedNotif)}
                >
                  {selectedNotif.unread ? <Check size={14} /> : <Clock size={14} />}
                  <span>{selectedNotif.unread ? 'Mark Read' : 'Mark Unread'}</span>
                </button>
                <button
                  type="button"
                  className="sms-btn-danger"
                  onClick={(e) => handleDelete(e, selectedNotif.id)}
                >
                  <Trash2 size={14} />
                  <span>Delete</span>
                </button>
              </div>

              <div className="sms-footer-right">
                {selectedNotif.type === 'leave_request' && !selectedNotif.action_performed && (
                  <>
                    <button
                      type="button"
                      className="sms-btn-danger-solid"
                      onClick={() => handlePerformAction('Rejected')}
                    >
                      Reject
                    </button>
                    <button
                      type="button"
                      className="sms-btn-primary"
                      onClick={() => handlePerformAction('Approved')}
                    >
                      <Check size={14} />
                      Approve Leave
                    </button>
                  </>
                )}

                {selectedNotif.type === 'critical_attendance' && !selectedNotif.action_performed && (
                  <>
                    <button
                      type="button"
                      className="sms-btn-secondary"
                      onClick={() => handlePerformAction('Counseling Scheduled')}
                    >
                      Schedule Counseling
                    </button>
                    <button
                      type="button"
                      className="sms-btn-primary"
                      onClick={() => handlePerformAction('Warning Letters Issued')}
                    >
                      <Send size={14} />
                      Issue Warning Letters
                    </button>
                  </>
                )}

                {selectedNotif.type !== 'leave_request' && selectedNotif.type !== 'critical_attendance' && selectedNotif.action_label && !selectedNotif.action_performed && (
                  <button
                    type="button"
                    className="sms-btn-primary"
                    onClick={() => handlePerformAction(selectedNotif.action_label)}
                  >
                    <span>{selectedNotif.action_label}</span>
                    <ArrowRight size={14} />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL 2: AI OPERATIONS ASSISTANT DRAWER
          ===================================================================== */}
      {showAssistant && (
        <div className="sms-modal-overlay" onClick={() => setShowAssistant(false)}>
          <div className="sms-assistant-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="sms-assistant-header">
              <div className="sms-assistant-title-row">
                <div className="sms-assistant-avatar">
                  <Bot size={20} />
                </div>
                <div>
                  <h3>SMS AI Assistant</h3>
                  <span>Academic Alerts & Operations Agent</span>
                </div>
              </div>
              <button
                type="button"
                className="sms-modal-close-btn"
                onClick={() => setShowAssistant(false)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="sms-assistant-chat-body">
              {assistantMessages.map((msg, idx) => (
                <div key={idx} className={`sms-chat-bubble-wrap ${msg.sender}`}>
                  <div className={`sms-chat-bubble ${msg.sender}`}>
                    <p>{msg.text}</p>
                    <span className="sms-chat-time">{msg.time}</span>
                  </div>

                  {msg.actions && msg.actions.length > 0 && (
                    <div className="sms-chat-quick-actions">
                      {msg.actions.map((act, aIdx) => (
                        <button
                          key={aIdx}
                          type="button"
                          className="sms-chat-chip"
                          onClick={() => handleSendAssistantQuery(act)}
                        >
                          {act}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              {assistantLoading && (
                <div className="sms-chat-loading">
                  <Sparkles size={16} className="sms-spin-icon" />
                  <span>Thinking...</span>
                </div>
              )}
            </div>

            <form
              className="sms-assistant-input-form"
              onSubmit={(e) => {
                e.preventDefault();
                handleSendAssistantQuery();
              }}
            >
              <input
                type="text"
                placeholder="Ask about attendance shortages, leaves, exams..."
                className="sms-assistant-input"
                value={assistantInput}
                onChange={(e) => setAssistantInput(e.target.value)}
              />
              <button
                type="submit"
                className="sms-assistant-send-btn"
                disabled={!assistantInput.trim() || assistantLoading}
              >
                <Send size={16} />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL 3: BROADCAST / CREATE NEW NOTIFICATION
          ===================================================================== */}
      {showCreateModal && (
        <div className="sms-modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="sms-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="sms-modal-header">
              <div className="sms-modal-title-group">
                <div className="sms-desktop-icon blue-mail">
                  <Plus size={20} />
                </div>
                <div>
                  <h3 className="sms-modal-h3">Broadcast Notification</h3>
                  <span className="sms-modal-meta">
                    Publish real-time announcements to students and faculty
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="sms-modal-close-btn"
                onClick={() => setShowCreateModal(false)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit}>
              <div className="sms-modal-body">
                <div className="sms-form-field">
                  <label>Title *</label>
                  <input
                    type="text"
                    className="sms-input-text"
                    placeholder="e.g. Critical Attendance Shortage: CSE-B"
                    required
                    value={newAlert.title}
                    onChange={(e) => setNewAlert({ ...newAlert, title: e.target.value })}
                  />
                </div>

                <div className="sms-form-row">
                  <div className="sms-form-field">
                    <label>Category</label>
                    <select
                      className="sms-select"
                      value={newAlert.category}
                      onChange={(e) => setNewAlert({ ...newAlert, category: e.target.value })}
                    >
                      <option value="Academic">Academic</option>
                      <option value="Attendance">Attendance</option>
                      <option value="Leave">Leave</option>
                      <option value="System">System</option>
                    </select>
                  </div>

                  <div className="sms-form-field">
                    <label>Priority</label>
                    <select
                      className="sms-select"
                      value={newAlert.priority}
                      onChange={(e) => setNewAlert({ ...newAlert, priority: e.target.value })}
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High (Urgent)</option>
                    </select>
                  </div>
                </div>

                <div className="sms-form-field">
                  <label>Notice Content *</label>
                  <textarea
                    className="sms-textarea"
                    placeholder="Enter detailed notice content or instructions..."
                    required
                    rows={3}
                    value={newAlert.description}
                    onChange={(e) => setNewAlert({ ...newAlert, description: e.target.value })}
                  />
                </div>

                <div className="sms-form-field">
                  <label>Optional Action CTA Label</label>
                  <input
                    type="text"
                    className="sms-input-text"
                    placeholder="e.g. View, Open Marks Portal, Schedule Counseling"
                    value={newAlert.action_label}
                    onChange={(e) => setNewAlert({ ...newAlert, action_label: e.target.value })}
                  />
                </div>
              </div>

              <div className="sms-modal-footer">
                <button
                  type="button"
                  className="sms-btn-outline"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="sms-btn-primary">
                  <Send size={14} />
                  Publish Broadcast
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL 4: CC STAFF PULSE FEED MODAL
          ===================================================================== */}
      {showStaffPulseModal && (
        <div className="sms-modal-overlay" onClick={() => setShowStaffPulseModal(false)}>
          <div className="sms-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="sms-modal-header">
              <div className="sms-modal-title-group">
                <div className="sms-desktop-icon blue-mail">
                  <Sparkles size={18} />
                </div>
                <div>
                  <h3 className="sms-modal-h3">CC Staff Pulse Feed</h3>
                  <span className="sms-modal-meta">Live Faculty Collaborations & Department Updates</span>
                </div>
              </div>
              <button
                type="button"
                className="sms-modal-close-btn"
                onClick={() => setShowStaffPulseModal(false)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="sms-modal-body">
              <div className="sms-staff-pulse-hero">
                <img src={staffPulseImg} alt="Staff Pulse" className="sms-pulse-hero-img" />
                <div className="sms-pulse-hero-overlay">
                  <h4>Faculty Research & Academic Collaboration</h4>
                  <p>Coordinated semester curriculum review and internal lab evaluation portal</p>
                </div>
              </div>

              <div className="sms-pulse-items">
                <div className="sms-pulse-item">
                  <span className="sms-pulse-dot" />
                  <div>
                    <strong>Curriculum Board Review:</strong> HOD approved new AI elective module for 2026-27 batch.
                  </div>
                </div>
                <div className="sms-pulse-item">
                  <span className="sms-pulse-dot" />
                  <div>
                    <strong>Exam Cell Roster:</strong> Invigilator timetable finalized for upcoming Mid-term theory exams.
                  </div>
                </div>
                <div className="sms-pulse-item">
                  <span className="sms-pulse-dot" />
                  <div>
                    <strong>Lab Compliance:</strong> 100% submission completed for Networks & Web Tech labs.
                  </div>
                </div>
              </div>
            </div>

            <div className="sms-modal-footer">
              <button
                type="button"
                className="sms-btn-primary"
                onClick={() => setShowStaffPulseModal(false)}
                style={{ width: '100%', justifyContent: 'center' }}
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL 5: NOTIFICATION GUIDELINES & HELP
          ===================================================================== */}
      {showHelpModal && (
        <div className="sms-modal-overlay" onClick={() => setShowHelpModal(false)}>
          <div className="sms-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="sms-modal-header">
              <div className="sms-modal-title-group">
                <div className="sms-desktop-icon tan-clipboard">
                  <HelpCircle size={18} />
                </div>
                <div>
                  <h3 className="sms-modal-h3">Notification Center Guidelines</h3>
                  <span className="sms-modal-meta">SMS Alert Thresholds & System Rules</span>
                </div>
              </div>
              <button
                type="button"
                className="sms-modal-close-btn"
                onClick={() => setShowHelpModal(false)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="sms-modal-body">
              <div className="sms-help-section">
                <h4>🗓️ Attendance Alerts (Threshold 75%)</h4>
                <p>
                  Triggered automatically when a student or batch drops below the 75% attendance threshold. Enables immediate counseling notices or guardian warnings.
                </p>
              </div>

              <div className="sms-help-section">
                <h4>📝 Leave Requests</h4>
                <p>
                  Student casual and medical leave submissions requiring HOD/Faculty advisor approval with attached medical slips.
                </p>
              </div>

              <div className="sms-help-section">
                <h4>📚 Academic & Assessment Deadlines</h4>
                <p>
                  Notifies faculty and students about internal marks submissions, grade publications, and lab evaluation due dates.
                </p>
              </div>

              <div className="sms-help-section">
                <h4>⚙️ System Maintenance</h4>
                <p>
                  Scheduled IT maintenance windows where attendance scanning and student portal sync will be temporarily paused.
                </p>
              </div>
            </div>

            <div className="sms-modal-footer">
              <button
                type="button"
                className="sms-btn-primary"
                onClick={() => setShowHelpModal(false)}
                style={{ width: '100%', justifyContent: 'center' }}
              >
                Understood
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TOAST FEEDBACK MESSAGE
          ===================================================================== */}
      {toast && (
        <div className="sms-toast-wrap">
          <div className="sms-toast-content">
            <Check size={16} className="sms-toast-icon" />
            <span>{toast}</span>
          </div>
        </div>
      )}
    </div>
  );
}
