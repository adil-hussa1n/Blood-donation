import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { HelpCircle, MessageSquare, AlertTriangle, CheckCircle2, User, Phone, Clipboard, Send, X, ChevronDown, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { dbService } from '../services/db';

export default function Support() {
  const { language, t, currentDonor } = useApp();
  const [activeTab, setActiveTab] = useState('support'); // 'support' or 'problem'

  // Form fields
  const [name, setName] = useState(currentDonor?.name || '');
  const [phone, setPhone] = useState(currentDonor?.phone || '');
  const [message, setMessage] = useState('');
  const [issueType, setIssueType] = useState('bug_report');
  const [myTickets, setMyTickets] = useState([]);
  const [ticketsLoading, setTicketsLoading] = useState(false);
  const [expandedTicketId, setExpandedTicketId] = useState(null);
  const [ticketPage, setTicketPage] = useState(1);
  const [ticketMessages, setTicketMessages] = useState({});
  const [chatInput, setChatInput] = useState('');
  const [sendingChat, setSendingChat] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);

  const loadTicketMessages = async (ticketId) => {
    if (!ticketId) return;
    const res = await dbService.getTicketMessages(ticketId);
    setTicketMessages((prev) => ({ ...prev, [ticketId]: res.data || [] }));
  };

  const loadMyTickets = async (targetPhone, autoExpandFirst = false, silent = false) => {
    const cleanPhone = (targetPhone || '').trim();
    if (!cleanPhone) return;
    if (!silent) setTicketsLoading(true);
    const res = await dbService.getMySupportRequests(cleanPhone);
    const list = res.data || [];
    setMyTickets(list);
    if (autoExpandFirst && list.length > 0) {
      setExpandedTicketId(list[0].id);
      loadTicketMessages(list[0].id);
    }
    if (!silent) setTicketsLoading(false);
  };

  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.hash === '#my-support-messages') {
      setTimeout(() => {
        document.getElementById('my-support-messages')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 150);
    }
  }, []);

  useEffect(() => {
    const targetPhone = currentDonor?.phone || localStorage.getItem('bb_support_phone') || '';
    if (targetPhone) {
      setPhone((prev) => prev || targetPhone);
      if (currentDonor?.name) setName((prev) => prev || currentDonor.name);
      loadMyTickets(targetPhone, false);
    }
    return () => setExpandedTicketId(null);
  }, [currentDonor?.phone]);

  const handleDeleteTicket = (e, ticketId) => {
    e.stopPropagation();
    setDeleteConfirmId(ticketId);
  };

  const confirmDeleteTicket = async () => {
    if (!deleteConfirmId) return;
    const ticketId = deleteConfirmId;
    setDeleteConfirmId(null);
    const res = await dbService.deleteSupportRequest(ticketId);
    if (res.success) {
      setMyTickets((prev) => prev.filter((t) => t.id !== ticketId));
      if (expandedTicketId === ticketId) setExpandedTicketId(null);
    }
  };

  // Instant polling for tickets & active chat thread every 5 seconds
  useEffect(() => {
    const targetPhone = currentDonor?.phone || phone;
    if (!targetPhone) return;
    const interval = setInterval(() => {
      loadMyTickets(targetPhone, false, true);
      if (expandedTicketId) {
        loadTicketMessages(expandedTicketId);
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [currentDonor?.phone, phone, expandedTicketId]);

  const handleSendChat = async (ticketId) => {
    const text = chatInput.trim();
    if (!text) return;
    setSendingChat(true);
    const res = await dbService.sendUserTicketMessage(ticketId, text, currentDonor?.name || name || 'User');
    setSendingChat(false);
    if (res.success) {
      setChatInput('');
      loadTicketMessages(ticketId);
    }
  };

  const [formLoading, setFormLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Auto-dismiss notifications
  useEffect(() => {
    if (successMsg) {
      const timer = setTimeout(() => {
        setSuccessMsg('');
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [successMsg]);

  useEffect(() => {
    if (errorMsg) {
      const timer = setTimeout(() => {
        setErrorMsg('');
      }, 7000);
      return () => clearTimeout(timer);
    }
  }, [errorMsg]);

  // Reset notifications on tab switch
  useEffect(() => {
    setSuccessMsg('');
    setErrorMsg('');
  }, [activeTab]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSuccessMsg('');
    setErrorMsg('');

    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();
    const trimmedMessage = message.trim();

    if (!trimmedName || !trimmedPhone || !trimmedMessage) {
      setErrorMsg(t('fillAllFieldsError'));
      return;
    }

    // Strict phone number check matching BD format
    const phoneRegex = /^01[3-9]\d{8}$/;
    if (!phoneRegex.test(trimmedPhone)) {
      setErrorMsg("Invalid phone number. Must be a valid 11-digit Bangladeshi number starting with 013-019.");
      return;
    }

    setFormLoading(true);

    const requestData = {
      type: activeTab, // 'support' or 'problem'
      name: trimmedName,
      phone: trimmedPhone,
      message: trimmedMessage,
      issue_type: activeTab === 'problem' ? issueType : null
    };

    try {
      const res = await dbService.submitSupportRequest(requestData);
      if (res.success) {
        try {
          localStorage.setItem('bb_support_phone', phone.trim());
        } catch {}
        loadMyTickets(phone.trim(), true);
        setSuccessMsg(t('supportSuccessMsg'));
        setName('');
        setPhone('');
        setMessage('');
      } else {
        setErrorMsg(res.error?.message || t('supportErrorMsg'));
      }
    } catch (err) {
      setErrorMsg(t('unexpectedError'));
    } finally {
      setFormLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-8 animate-fade-in text-left">
      <div className="text-center space-y-3">
        <div className="inline-flex p-3 rounded-2xl bg-red-500/10 text-red-500 dark:bg-red-500/20">
          <HelpCircle className="w-8 h-8" />
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          {t('supportTitle')}
        </h1>
        <p className="text-sm text-slate-500 dark:text-zinc-400 font-medium max-w-md mx-auto">
          {t('supportDesc')}
        </p>
      </div>

      {/* Tabs */}
      <div className="flex p-1 bg-slate-100 dark:bg-zinc-900/60 rounded-xl border border-slate-200/50 dark:border-zinc-800/40">
        <button
          onClick={() => setActiveTab('support')}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-bold transition-all ${activeTab === 'support'
              ? 'bg-white dark:bg-zinc-800 text-red-500 shadow-sm'
              : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
            }`}
        >
          <MessageSquare className="w-4 h-4" />
          {t('contactSupportTab')}
        </button>
        <button
          onClick={() => setActiveTab('problem')}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-bold transition-all ${activeTab === 'problem'
              ? 'bg-white dark:bg-zinc-800 text-red-500 shadow-sm'
              : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
            }`}
        >
          <AlertTriangle className="w-4 h-4" />
          {t('reportProblemTab')}
        </button>
      </div>

      {/* Form Card */}
      <div className="glass-panel rounded-3xl p-5 sm:p-8 space-y-6 relative overflow-hidden">
        {/* Status Alerts */}
        {successMsg && (
          <div className="p-4 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/20 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs sm:text-sm font-bold flex items-center justify-between gap-2.5 animate-scale-up">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
              <span>{successMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setSuccessMsg('')}
              className="p-1 rounded-lg text-emerald-600 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-200 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="p-4 rounded-xl bg-rose-500/10 dark:bg-rose-500/20 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs sm:text-sm font-bold flex items-center justify-between gap-2.5 animate-scale-up">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-5 h-5 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorMsg('')}
              className="p-1 rounded-lg text-rose-600 hover:text-rose-800 dark:text-rose-400 dark:hover:text-rose-200 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Name Field */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider block">
              {t('supportName')}
            </label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Adil Hussain"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-900/50 focus:border-red-500 focus:ring-1 focus:ring-red-500 outline-none text-sm transition-all"
                required
              />
            </div>
          </div>

          {/* Phone Field */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider block">
              {t('supportPhone')}
            </label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 01712345678"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-900/50 focus:border-red-500 focus:ring-1 focus:ring-red-500 outline-none text-sm transition-all"
                required
              />
            </div>
          </div>

          {/* Issue Type (Only for Problem tab) */}
          {activeTab === 'problem' && (
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider block">
                {t('supportIssueType')}
              </label>
              <div className="relative">
                <Clipboard className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <select
                  value={issueType}
                  onChange={(e) => setIssueType(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-900/50 focus:border-red-500 focus:ring-1 focus:ring-red-500 outline-none text-sm transition-all appearance-none cursor-pointer"
                >
                  <option value="blocked_account">{t('blockedAccount')}</option>
                  <option value="bug_report">{t('bugReport')}</option>
                  <option value="fake_donor">{t('fakeDonor')}</option>
                  <option value="incorrect_details">{t('incorrectDonorDetails')}</option>
                  <option value="other">{t('otherIssue')}</option>
                </select>
              </div>
            </div>
          )}

          {/* Message Field */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider block">
              {t('supportMessage')}
            </label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={activeTab === 'support' ? "Describe your question or request..." : "Describe the problem in detail..."}
              rows={4}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-900/50 focus:border-red-500 focus:ring-1 focus:ring-red-500 outline-none text-sm transition-all resize-none"
              required
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={formLoading}
            className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-red-500 to-rose-600 hover:from-red-600 hover:to-rose-700 disabled:from-slate-400 disabled:to-slate-500 text-white font-extrabold text-sm py-3.5 px-6 rounded-xl transition-all shadow-sm hover:shadow-md cursor-pointer"
          >
            <Send className="w-4 h-4" />
            {formLoading ? t('processingButton') : t('supportSubmit')}
          </button>
        </form>
      </div>

      {/* User's Submitted Support Messages & Admin Replies */}
      {(currentDonor?.phone || localStorage.getItem('bb_support_phone') || myTickets.length > 0) && (
        <div id="my-support-messages" className="glass-panel rounded-3xl p-5 sm:p-8 shadow-sm space-y-4 scroll-mt-20">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2 min-w-0">
              <MessageSquare className="w-5 h-5 text-blue-500 shrink-0" />
              <span className="truncate">{language === 'bn' ? 'আমার সাপোর্ট মেসেজ' : 'My Support Messages'}</span>
            </h2>
            <button
              type="button"
              onClick={() => loadMyTickets(currentDonor?.phone || phone)}
              className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer shrink-0"
            >
              {ticketsLoading ? '...' : (language === 'bn' ? 'রিফ্রেশ' : 'Refresh')}
            </button>
          </div>

          {myTickets.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-zinc-400 py-4 text-center">
              {language === 'bn' ? 'আপনার কোনো সাপোর্ট মেসেজ পাওয়া যায়নি।' : 'No support messages found for your account yet.'}
            </p>
          ) : (
            <div className="space-y-2.5">
              {myTickets.slice((ticketPage - 1) * 5, ticketPage * 5).map((ticket) => {
                const isExpanded = expandedTicketId === ticket.id;
                const thread = ticketMessages[ticket.id] || [];
                return (
                  <div key={ticket.id} className="rounded-2xl bg-slate-50/80 dark:bg-zinc-900/60 border border-slate-200/70 dark:border-zinc-800 overflow-hidden transition-all">
                    <button
                      type="button"
                      onClick={() => {
                        const nextId = isExpanded ? null : ticket.id;
                        setExpandedTicketId(nextId);
                        if (nextId) loadTicketMessages(nextId);
                      }}
                      className="w-full p-3.5 sm:p-4 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-slate-100/60 dark:hover:bg-zinc-800/40 transition-colors"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase shrink-0 ${ticket.type === 'problem'
                            ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                            : 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
                          }`}>
                          {ticket.type === 'problem' ? 'Problem' : 'Support'}
                        </span>
                        <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300 truncate">
                          {ticket.message}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${ticket.admin_reply
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                            : 'bg-slate-200/70 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400'
                          }`}>
                          {ticket.admin_reply ? (language === 'bn' ? 'উত্তর দেওয়া হয়েছে' : 'Replied') : (language === 'bn' ? 'অপেক্ষমাণ' : 'Pending')}
                        </span>
                        <span
                          role="button"
                          tabIndex={0}
                          onClick={(e) => handleDeleteTicket(e, ticket.id)}
                          title={language === 'bn' ? 'মুছে ফেলুন' : 'Delete'}
                          className="p-1 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </span>
                        <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} />
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="px-3.5 pb-3.5 sm:px-4 sm:pb-4 pt-2 border-t border-slate-200/50 dark:border-zinc-800/70 space-y-2.5 animate-fade-in">
                        <div className="max-h-72 overflow-y-auto pr-1 space-y-2.5 py-1">
                          {/* Initial Ticket Message (Right side - User) */}
                          <div className="flex justify-end items-end gap-2">
                            <div className="max-w-[78%] px-3.5 py-2.5 rounded-2xl rounded-br-sm bg-blue-600 text-white text-xs sm:text-sm shadow-xs">
                              <div className="flex items-center justify-between gap-3 text-[10px] font-bold text-blue-100 mb-0.5">
                                <span>{currentDonor?.name || ticket.name || (language === 'bn' ? 'আপনি' : 'You')}</span>
                                {ticket.created_at && (
                                  <span className="opacity-80">{new Date(ticket.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                )}
                              </div>
                              <p className="leading-relaxed">{ticket.message}</p>
                            </div>
                            {currentDonor?.avatar_url ? (
                              <img
                                src={currentDonor.avatar_url}
                                alt={currentDonor.name || 'User'}
                                referrerPolicy="no-referrer"
                                className="w-7 h-7 rounded-full object-cover border border-blue-500/30 shrink-0"
                              />
                            ) : (
                              <div className="w-7 h-7 rounded-full bg-blue-600 text-white text-[11px] font-black flex items-center justify-center shrink-0">
                                {(currentDonor?.name || ticket.name || 'U').charAt(0).toUpperCase()}
                              </div>
                            )}
                          </div>

                          {/* Legacy single admin_reply if no thread messages yet (Left side - Darun Tech) */}
                          {thread.length === 0 && ticket.admin_reply && (
                            <div className="flex justify-start items-end gap-2">
                              <img
                                src="/daruntech-icon.png"
                                alt="Darun Tech"
                                className="w-7 h-7 rounded-full object-contain bg-white p-0.5 border border-emerald-500/30 shrink-0"
                              />
                              <div className="max-w-[78%] px-3.5 py-2.5 rounded-2xl rounded-bl-sm bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-800/40 text-xs sm:text-sm text-emerald-900 dark:text-emerald-200 shadow-xs">
                                <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 block mb-0.5">
                                  Darun Tech
                                </span>
                                <p className="leading-relaxed">{ticket.admin_reply}</p>
                              </div>
                            </div>
                          )}

                          {/* Multi-turn Chat Thread (WhatsApp style) */}
                          {thread.map((m) => {
                            if (m.sender_role === 'admin') {
                              return (
                                <div key={m.id} className="flex justify-start items-end gap-2">
                                  <img
                                    src="/daruntech-icon.png"
                                    alt="Darun Tech"
                                    className="w-7 h-7 rounded-full object-contain bg-white p-0.5 border border-emerald-500/30 shrink-0"
                                  />
                                  <div className="max-w-[78%] px-3.5 py-2.5 rounded-2xl rounded-bl-sm bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-800/40 text-xs sm:text-sm text-emerald-900 dark:text-emerald-200 shadow-xs">
                                    <div className="flex items-center justify-between gap-3 text-[10px] font-bold text-emerald-700 dark:text-emerald-400 mb-0.5">
                                      <span>Darun Tech</span>
                                      <span className="opacity-75">{new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                    </div>
                                    <p className="leading-relaxed">{m.message}</p>
                                  </div>
                                </div>
                              );
                            }
                            return (
                              <div key={m.id} className="flex justify-end items-end gap-2">
                                <div className="max-w-[78%] px-3.5 py-2.5 rounded-2xl rounded-br-sm bg-blue-600 text-white text-xs sm:text-sm shadow-xs">
                                  <div className="flex items-center justify-between gap-3 text-[10px] font-bold text-blue-100 mb-0.5">
                                    <span>{currentDonor?.name || ticket.name || m.sender_name || (language === 'bn' ? 'আপনি' : 'You')}</span>
                                    <span className="opacity-80">{new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                  </div>
                                  <p className="leading-relaxed">{m.message}</p>
                                </div>
                                {currentDonor?.avatar_url ? (
                                  <img
                                    src={currentDonor.avatar_url}
                                    alt={currentDonor.name || 'User'}
                                    referrerPolicy="no-referrer"
                                    className="w-7 h-7 rounded-full object-cover border border-blue-500/30 shrink-0"
                                  />
                                ) : (
                                  <div className="w-7 h-7 rounded-full bg-blue-600 text-white text-[11px] font-black flex items-center justify-center shrink-0">
                                    {(currentDonor?.name || ticket.name || 'U').charAt(0).toUpperCase()}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        {/* User Follow-up Chat Input */}
                        <div className="flex items-center gap-2 pt-1">
                          <input
                            type="text"
                            value={chatInput}
                            onChange={(e) => setChatInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleSendChat(ticket.id);
                              }
                            }}
                            placeholder={language === 'bn' ? 'আরও কিছু লিখুন...' : 'Write a follow-up message...'}
                            className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs outline-none focus:border-blue-500"
                          />
                          <button
                            type="button"
                            disabled={sendingChat || !chatInput.trim()}
                            onClick={() => handleSendChat(ticket.id)}
                            className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-bold cursor-pointer shrink-0 flex items-center gap-1"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>{sendingChat ? '...' : (language === 'bn' ? 'পাঠান' : 'Send')}</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Pagination (Max 5 per page) */}
              {myTickets.length > 5 && (
                <div className="flex items-center justify-between pt-3 border-t border-slate-200/60 dark:border-zinc-800/60 text-xs">
                  <button
                    type="button"
                    disabled={ticketPage === 1}
                    onClick={() => setTicketPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 font-bold disabled:opacity-40 cursor-pointer"
                  >
                    {language === 'bn' ? 'পূর্ববর্তী' : 'Previous'}
                  </button>
                  <span className="text-slate-500 dark:text-zinc-400 font-bold">
                    {ticketPage} / {Math.ceil(myTickets.length / 5)}
                  </span>
                  <button
                    type="button"
                    disabled={ticketPage >= Math.ceil(myTickets.length / 5)}
                    onClick={() => setTicketPage((p) => Math.min(Math.ceil(myTickets.length / 5), p + 1))}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 font-bold disabled:opacity-40 cursor-pointer"
                  >
                    {language === 'bn' ? 'পরবর্তী' : 'Next'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Custom Delete Confirmation Modal */}
      {deleteConfirmId && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fade-in"
          onClick={() => setDeleteConfirmId(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 shadow-2xl p-6 space-y-5 animate-scale-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-col items-center text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-red-500/10 dark:bg-red-500/15 border border-red-500/20 flex items-center justify-center text-red-600 dark:text-red-400">
                <Trash2 className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-black text-slate-900 dark:text-white tracking-tight">
                  {language === 'bn' ? 'মেসেজ মুছে ফেলুন' : 'Delete Support Message'}
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 leading-relaxed">
                  {language === 'bn'
                    ? 'আপনি কি নিশ্চিত যে আপনি এই সাপোর্ট মেসেজটি মুছে ফেলতে চান?'
                    : 'Are you sure you want to delete this support message?'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setDeleteConfirmId(null)}
                className="py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 font-bold text-xs sm:text-sm transition-colors cursor-pointer"
              >
                {language === 'bn' ? 'বাতিল করুন' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={confirmDeleteTicket}
                className="py-2.5 px-4 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-extrabold text-xs sm:text-sm shadow-md shadow-red-500/20 transition-all active:scale-[0.98] cursor-pointer"
              >
                {language === 'bn' ? 'মুছে ফেলুন' : 'Delete'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
