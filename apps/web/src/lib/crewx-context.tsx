'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { UserRole, VerificationStatus } from '@crewx/shared-types';
import { calculateQuotation } from '@crewx/business-logic';
import {
  createInitialDemoDatabase,
  type DemoAd,
  type DemoApplication,
  type DemoBooking,
  type DemoClient,
  type DemoCommissionRule,
  type DemoDatabase,
  type DemoEvent,
  type DemoFreelancer,
  type DemoPayout,
  type DemoRequirement,
  type DemoTicket,
} from './demo-data';

const STORAGE_KEY = 'crewx_demo_db_v1';
const ROLE_KEY = 'crewx_active_demo_role';

interface CrewxContextValue {
  db: DemoDatabase;
  hydrated: boolean;
  isDemoMode: boolean;
  activeRole: UserRole;
  activeClientId: string;
  activeFreelancerId: string;
  setActiveRole: (role: UserRole) => void;
  resetDemoData: () => void;

  // Client & Event actions
  createEvent: (
    event: Omit<DemoEvent, 'id' | 'isDemo' | 'status'>,
    requirements: Array<Omit<DemoRequirement, 'id' | 'eventId' | 'quantitySelected' | 'status'>>
  ) => DemoEvent;
  updateEvent: (id: string, patch: Partial<DemoEvent>) => void;
  approveQuotation: (snapshotId: string) => void;
  updateClientProfile: (clientId: string, patch: Partial<DemoClient>) => void;

  // Manpower & Recruitment actions
  updateFreelancerProfile: (freelancerId: string, patch: Partial<DemoFreelancer>) => void;
  setFreelancerVerification: (freelancerId: string, status: VerificationStatus, notes?: string) => void;
  setClientVerification: (clientId: string, status: VerificationStatus) => void;
  applyToRequirement: (requirementId: string, freelancerId?: string, coverNote?: string) => { ok: boolean; message: string };
  updateApplicationStatus: (appId: string, status: DemoApplication['status']) => void;
  toggleAvailability: (freelancerId: string, date: string, available: boolean) => void;

  // Booking & Attendance actions
  respondBookingOffer: (bookingId: string, accept: boolean) => void;
  checkInBooking: (bookingId: string, otp: string) => { ok: boolean; message: string };
  checkOutBooking: (bookingId: string) => void;
  verifyAttendance: (bookingId: string, status: DemoBooking['attendanceStatus']) => void;
  requestReplacement: (bookingId: string) => void;

  // Commission (STRICT 10%-40%!)
  saveCommissionRule: (rule: Omit<DemoCommissionRule, 'id' | 'updatedAt' | 'updatedBy'>) => { ok: boolean; message: string };
  updatePayoutStatus: (payoutId: string, status: DemoPayout['status'], reason?: string) => void;

  // Platform actions
  createTicket: (ticket: Omit<DemoTicket, 'id' | 'ticketNumber' | 'createdAt' | 'status' | 'assignedTo' | 'resolutionNotes'>) => void;
  updateTicket: (ticketId: string, patch: Partial<DemoTicket>) => void;
  toggleAd: (adId: string) => void;
  createAd: (ad: Omit<DemoAd, 'id' | 'impressions' | 'clicks'>) => void;
  toggleUserSuspend: (userId: string) => void;
  assignUserRole: (userId: string, role: UserRole) => void;
  markNotificationsRead: () => void;
  updateSettings: (patch: Partial<DemoDatabase['settings']>) => void;
}

const CrewxContext = createContext<CrewxContextValue | null>(null);

export function CrewxProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<DemoDatabase>(() => createInitialDemoDatabase());
  const [activeRole, setActiveRoleState] = useState<UserRole>('client');
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        setDb(JSON.parse(raw) as DemoDatabase);
      }
      const savedRole = localStorage.getItem(ROLE_KEY) as UserRole | null;
      if (savedRole) setActiveRoleState(savedRole);
    } catch {
      // Fallback to fresh demo seed
    }
    setHydrated(true);
  }, []);

  const persist = useCallback((updater: (prev: DemoDatabase) => DemoDatabase) => {
    setDb((prev) => {
      const next = updater(prev);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota errors
      }
      return next;
    });
  }, []);

  const setActiveRole = useCallback((role: UserRole) => {
    setActiveRoleState(role);
    try {
      localStorage.setItem(ROLE_KEY, role);
    } catch {
      // Ignore
    }
  }, []);

  const resetDemoData = useCallback(() => {
    const fresh = createInitialDemoDatabase();
    setDb(fresh);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // Ignore
    }
  }, []);

  const createEvent: CrewxContextValue['createEvent'] = (eventInput, reqInputs) => {
    const eventId = `e-${Date.now()}`;
    const newEvent: DemoEvent = {
      ...eventInput,
      id: eventId,
      status: 'quotation_sent',
      isDemo: true,
    };

    const newReqs: DemoRequirement[] = reqInputs.map((r, i) => ({
      ...r,
      id: `r-${Date.now()}-${i}`,
      eventId,
      quantitySelected: 0,
      status: 'open',
    }));

    const totalWorkers = newReqs.reduce((s, r) => s + r.quantityRequired, 0);
    const matchingRule =
      (newEvent.isUrgent ? db.commissionRules.find((r) => r.category === 'urgent') : null) ||
      (totalWorkers >= 25 ? db.commissionRules.find((r) => r.category === 'bulk') : null) ||
      db.commissionRules.find((r) => r.category === 'default');
    const pct = matchingRule?.commissionPercent ?? db.settings.defaultCommissionPercent;

    const calc = calculateQuotation({
      items: newReqs.map((r) => ({ jobRole: r.jobRole, quantity: r.quantityRequired, workerPayoutPerPerson: r.workerPayout })),
      commissionPercent: pct,
      taxPercent: db.settings.taxPercent,
      advancePercent: db.settings.advancePercent,
    });

    const newSnapshot = {
      id: `cs-${Date.now()}`,
      quotationNumber: `QT-2026-${String(Math.floor(1000 + Math.random() * 9000))}`,
      eventId,
      commissionPercent: pct,
      workerPayoutTotal: calc.workerPayoutTotal,
      crewxCommission: calc.crewxCommissionAmount,
      clientSubtotal: calc.clientSubtotal,
      taxAmount: calc.taxAmount,
      grandTotal: calc.clientGrandTotal,
      advanceAmount: calc.advanceAmount,
      balanceAmount: calc.remainingBalance,
      status: 'sent' as const,
      lockedAt: new Date().toISOString(),
    };

    persist((prev) => ({
      ...prev,
      events: [newEvent, ...prev.events],
      requirements: [...newReqs, ...prev.requirements],
      commissionSnapshots: [newSnapshot, ...prev.commissionSnapshots],
      notifications: [
        {
          id: `n-${Date.now()}`,
          role: 'client',
          title: 'Quotation Ready',
          body: `${newSnapshot.quotationNumber} created for "${newEvent.title}" (₹${newSnapshot.grandTotal.toLocaleString('en-IN')}).`,
          createdAt: new Date().toISOString(),
          isRead: false,
        },
        ...prev.notifications,
      ],
    }));

    return newEvent;
  };

  const updateEvent = (id: string, patch: Partial<DemoEvent>) => {
    persist((prev) => ({
      ...prev,
      events: prev.events.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    }));
  };

  const approveQuotation = (snapshotId: string) => {
    persist((prev) => {
      const snap = prev.commissionSnapshots.find((s) => s.id === snapshotId);
      if (!snap) return prev;
      const ev = prev.events.find((e) => e.id === snap.eventId);
      const paymentExists = prev.payments.some((p) => p.quotationNumber === snap.quotationNumber);
      return {
        ...prev,
        commissionSnapshots: prev.commissionSnapshots.map((s) =>
          s.id === snapshotId ? { ...s, status: 'approved' } : s
        ),
        events: prev.events.map((e) => (e.id === snap.eventId ? { ...e, status: 'recruiting' } : e)),
        payments: paymentExists || !ev
          ? prev.payments
          : [
              {
                id: `pay-${Date.now()}`,
                eventId: ev.id,
                clientId: ev.clientId,
                quotationNumber: snap.quotationNumber,
                type: 'advance',
                amountDue: snap.grandTotal,
                amountPaid: 0,
                status: 'pending',
                mode: 'DEMO_TEST',
                createdAt: new Date().toISOString(),
              },
              ...prev.payments,
            ],
      };
    });
  };

  const updateClientProfile = (clientId: string, patch: Partial<DemoClient>) => {
    persist((prev) => ({
      ...prev,
      clients: prev.clients.map((c) => (c.id === clientId ? { ...c, ...patch } : c)),
    }));
  };

  const updateFreelancerProfile = (freelancerId: string, patch: Partial<DemoFreelancer>) => {
    persist((prev) => ({
      ...prev,
      freelancers: prev.freelancers.map((f) => (f.id === freelancerId ? { ...f, ...patch } : f)),
    }));
  };

  const setFreelancerVerification = (freelancerId: string, status: VerificationStatus, notes?: string) => {
    persist((prev) => ({
      ...prev,
      freelancers: prev.freelancers.map((f) =>
        f.id === freelancerId
          ? { ...f, verificationStatus: status, internalNotes: notes ?? f.internalNotes }
          : f
      ),
      auditLogs: [
        {
          id: `al-${Date.now()}`,
          actor: activeRole,
          role: activeRole,
          action: 'VERIFY_FREELANCER',
          entity: freelancerId,
          newValue: status,
          reason: notes ?? 'Updated verification status',
          timestamp: new Date().toISOString(),
        },
        ...prev.auditLogs,
      ],
    }));
  };

  const setClientVerification = (clientId: string, status: VerificationStatus) => {
    persist((prev) => ({
      ...prev,
      clients: prev.clients.map((c) =>
        c.id === clientId ? { ...c, verificationStatus: status } : c
      ),
    }));
  };

  const applyToRequirement = (requirementId: string, freelancerId = 'f-1', coverNote = '') => {
    const req = db.requirements.find((r) => r.id === requirementId);
    if (!req) return { ok: false, message: 'Job requirement not found.' };
    const dup = db.applications.some(
      (a) => a.requirementId === requirementId && a.freelancerId === freelancerId && a.status !== 'withdrawn'
    );
    if (dup) return { ok: false, message: 'You have already applied to this role.' };
    const app: DemoApplication = {
      id: `a-${Date.now()}`,
      eventId: req.eventId,
      requirementId,
      freelancerId,
      status: 'applied',
      coverNote: coverNote || 'Available and ready for shift.',
      appliedAt: new Date().toISOString(),
    };
    persist((prev) => ({
      ...prev,
      applications: [app, ...prev.applications],
    }));
    return { ok: true, message: 'Application submitted successfully!' };
  };

  const updateApplicationStatus = (appId: string, status: DemoApplication['status']) => {
    persist((prev) => {
      const app = prev.applications.find((a) => a.id === appId);
      if (!app) return prev;
      const ev = prev.events.find((e) => e.id === app.eventId);
      const req = prev.requirements.find((r) => r.id === app.requirementId);
      const wasSelected = app.status === 'selected';

      let nextBookings = prev.bookings;
      let nextPayouts = prev.payouts;
      let nextReqs = prev.requirements;

      if (status === 'selected' && !wasSelected && ev && req) {
        const bookingId = `b-${Date.now()}`;
        const newBooking: DemoBooking = {
          id: bookingId,
          bookingCode: `CRX-2026-${Math.floor(2000 + Math.random() * 7999)}`,
          eventId: ev.id,
          clientId: ev.clientId,
          freelancerId: app.freelancerId,
          requirementId: req.id,
          agreedPayout: req.workerPayout,
          status: 'offered',
          attendanceStatus: 'scheduled',
          checkInOtp: String(Math.floor(100000 + Math.random() * 900000)),
          checkInAt: null,
          checkOutAt: null,
          reportingLocation: `${ev.venue} Main Gate`,
          reportingTime: ev.startTime,
          coordinatorName: 'Jagan Ops',
          coordinatorPhone: '+919840000003',
          createdAt: new Date().toISOString(),
        };
        nextBookings = [newBooking, ...prev.bookings];
        nextPayouts = [
          {
            id: `po-${Date.now()}`,
            bookingId,
            eventId: ev.id,
            freelancerId: app.freelancerId,
            amount: req.workerPayout,
            deductions: 0,
            status: 'pending_verification',
            reference: 'PENDING-ATTENDANCE',
            expectedDate: ev.eventDate,
            paidAt: null,
          },
          ...prev.payouts,
        ];
        nextReqs = prev.requirements.map((r) =>
          r.id === req.id
            ? {
                ...r,
                quantitySelected: Math.min(r.quantityRequired, r.quantitySelected + 1),
                status: r.quantitySelected + 1 >= r.quantityRequired ? 'filled' : r.status,
              }
            : r
        );
      }

      return {
        ...prev,
        applications: prev.applications.map((a) => (a.id === appId ? { ...a, status } : a)),
        bookings: nextBookings,
        payouts: nextPayouts,
        requirements: nextReqs,
      };
    });
  };

  const toggleAvailability = (freelancerId: string, date: string, available: boolean) => {
    persist((prev) => ({
      ...prev,
      freelancers: prev.freelancers.map((f) => {
        if (f.id !== freelancerId) return f;
        const avail = available
          ? Array.from(new Set([...f.availableDates, date]))
          : f.availableDates.filter((d) => d !== date);
        const unavail = !available
          ? Array.from(new Set([...f.unavailableDates, date]))
          : f.unavailableDates.filter((d) => d !== date);
        return { ...f, availableDates: avail, unavailableDates: unavail };
      }),
    }));
  };

  const respondBookingOffer = (bookingId: string, accept: boolean) => {
    persist((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) =>
        b.id === bookingId ? { ...b, status: accept ? 'confirmed' : 'cancelled' } : b
      ),
    }));
  };

  const checkInBooking = (bookingId: string, otp: string) => {
    const b = db.bookings.find((x) => x.id === bookingId);
    if (!b) return { ok: false, message: 'Booking not found.' };
    if (b.checkInOtp !== otp.trim()) return { ok: false, message: 'Invalid 6-digit check-in OTP.' };
    persist((prev) => ({
      ...prev,
      bookings: prev.bookings.map((x) =>
        x.id === bookingId
          ? { ...x, status: 'checked_in', attendanceStatus: 'checked_in', checkInAt: new Date().toISOString() }
          : x
      ),
    }));
    return { ok: true, message: 'Checked in successfully! (Demo Mode)' };
  };

  const checkOutBooking = (bookingId: string) => {
    persist((prev) => ({
      ...prev,
      bookings: prev.bookings.map((x) =>
        x.id === bookingId
          ? { ...x, status: 'checked_out', attendanceStatus: 'checked_out', checkOutAt: new Date().toISOString() }
          : x
      ),
    }));
  };

  const verifyAttendance = (bookingId: string, status: DemoBooking['attendanceStatus']) => {
    persist((prev) => ({
      ...prev,
      bookings: prev.bookings.map((x) =>
        x.id === bookingId
          ? {
              ...x,
              attendanceStatus: status,
              status: status === 'verified' ? 'completed' : x.status,
              checkInAt: x.checkInAt ?? (status === 'verified' ? new Date().toISOString() : null),
              checkOutAt: x.checkOutAt ?? (status === 'verified' ? new Date().toISOString() : null),
            }
          : x
      ),
      payouts:
        status === 'verified'
          ? prev.payouts.map((po) => (po.bookingId === bookingId && po.status === 'pending_verification' ? { ...po, status: 'approved' } : po))
          : prev.payouts,
    }));
  };

  const requestReplacement = (bookingId: string) => {
    persist((prev) => ({
      ...prev,
      bookings: prev.bookings.map((x) =>
        x.id === bookingId ? { ...x, status: 'replacement_requested' } : x
      ),
    }));
  };

  const saveCommissionRule: CrewxContextValue['saveCommissionRule'] = (input) => {
    if (!['super_admin', 'admin', 'finance_admin'].includes(activeRole)) {
      return { ok: false, message: 'Permission denied: only Admin / Finance Admin may update commission rules.' };
    }
    if (!Number.isFinite(input.commissionPercent) || input.commissionPercent < 10 || input.commissionPercent > 40) {
      return { ok: false, message: 'Commission must be strictly between 10% and 40%.' };
    }
    if (!input.reason || input.reason.trim().length < 5) {
      return { ok: false, message: 'Provide a clear audit reason (min 5 characters).' };
    }

    const newRule: DemoCommissionRule = {
      ...input,
      id: `cr-${Date.now()}`,
      updatedBy: activeRole === 'finance_admin' ? 'finance@crewx.in' : 'jagan.admin@crewx.in',
      updatedAt: new Date().toISOString(),
    };

    persist((prev) => ({
      ...prev,
      commissionRules: [newRule, ...prev.commissionRules],
      settings:
        input.category === 'default'
          ? { ...prev.settings, defaultCommissionPercent: input.commissionPercent }
          : prev.settings,
      auditLogs: [
        {
          id: `al-${Date.now()}`,
          actor: newRule.updatedBy,
          role: activeRole,
          action: 'CREATE_COMMISSION_RULE',
          entity: `${newRule.category} (${newRule.name})`,
          previousValue: `${prev.settings.defaultCommissionPercent}%`,
          newValue: `${newRule.commissionPercent}%`,
          reason: newRule.reason,
          timestamp: new Date().toISOString(),
        },
        ...prev.auditLogs,
      ],
    }));

    return { ok: true, message: `Saved "${newRule.name}" at ${newRule.commissionPercent}%. Existing confirmed snapshots remain immutable.` };
  };

  const updatePayoutStatus = (payoutId: string, status: DemoPayout['status'], reason?: string) => {
    persist((prev) => ({
      ...prev,
      payouts: prev.payouts.map((po) =>
        po.id === payoutId
          ? {
              ...po,
              status,
              reason,
              reference: status === 'paid' ? `DEMO-SETTLED-${Date.now().toString().slice(-6)}` : po.reference,
              paidAt: status === 'paid' ? new Date().toISOString() : po.paidAt,
            }
          : po
      ),
      auditLogs: [
        {
          id: `al-${Date.now()}`,
          actor: activeRole,
          role: activeRole,
          action: 'UPDATE_PAYOUT_STATUS',
          entity: payoutId,
          newValue: status,
          reason: reason ?? 'Authorised payout workflow update (Demo Mode)',
          timestamp: new Date().toISOString(),
        },
        ...prev.auditLogs,
      ],
    }));
  };

  const createTicket: CrewxContextValue['createTicket'] = (t) => {
    const newTicket: DemoTicket = {
      ...t,
      id: `t-${Date.now()}`,
      ticketNumber: `TKT-${Date.now().toString().slice(-5)}`,
      status: 'open',
      assignedTo: 'Jagan Ops',
      resolutionNotes: '',
      createdAt: new Date().toISOString(),
    };
    persist((prev) => ({ ...prev, tickets: [newTicket, ...prev.tickets] }));
  };

  const updateTicket = (ticketId: string, patch: Partial<DemoTicket>) => {
    persist((prev) => ({
      ...prev,
      tickets: prev.tickets.map((t) => (t.id === ticketId ? { ...t, ...patch } : t)),
    }));
  };

  const toggleAd = (adId: string) => {
    persist((prev) => ({
      ...prev,
      ads: prev.ads.map((a) => (a.id === adId ? { ...a, isActive: !a.isActive } : a)),
    }));
  };

  const createAd: CrewxContextValue['createAd'] = (ad) => {
    persist((prev) => ({
      ...prev,
      ads: [{ ...ad, id: `ad-${Date.now()}`, impressions: 0, clicks: 0 }, ...prev.ads],
    }));
  };

  const toggleUserSuspend = (userId: string) => {
    persist((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === userId ? { ...u, status: u.status === 'active' ? 'suspended' : 'active' } : u
      ),
    }));
  };

  const assignUserRole = (userId: string, role: UserRole) => {
    persist((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === userId ? { ...u, role } : u)),
    }));
  };

  const markNotificationsRead = () => {
    persist((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, isRead: true })),
    }));
  };

  const updateSettings = (patch: Partial<DemoDatabase['settings']>) => {
    persist((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
  };

  return (
    <CrewxContext.Provider
      value={{
        db,
        hydrated,
        isDemoMode: true,
        activeRole,
        activeClientId: 'c-1',
        activeFreelancerId: 'f-1',
        setActiveRole,
        resetDemoData,
        createEvent,
        updateEvent,
        approveQuotation,
        updateClientProfile,
        updateFreelancerProfile,
        setFreelancerVerification,
        setClientVerification,
        applyToRequirement,
        updateApplicationStatus,
        toggleAvailability,
        respondBookingOffer,
        checkInBooking,
        checkOutBooking,
        verifyAttendance,
        requestReplacement,
        saveCommissionRule,
        updatePayoutStatus,
        createTicket,
        updateTicket,
        toggleAd,
        createAd,
        toggleUserSuspend,
        assignUserRole,
        markNotificationsRead,
        updateSettings,
      }}
    >
      {children}
    </CrewxContext.Provider>
  );
}

export function useCrewx() {
  const ctx = useContext(CrewxContext);
  if (!ctx) throw new Error('useCrewx must be used inside CrewxProvider');
  return ctx;
}
