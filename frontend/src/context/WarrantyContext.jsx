import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { initialWarranties, initialServiceCenters, initialNotifications } from '../data/initialData';
import { differenceInDays, parseISO, addMonths, format } from 'date-fns';
import { warrantyService, productService, notificationService } from '../api/services';
import { useAuth } from './AuthContext';

const WarrantyContext = createContext(null);

const BACKEND_CATEGORIES = new Set([
  'Electronics',
  'Home Appliances',
  'Computers & Laptops',
  'Mobile & Tablets',
  'Audio & Video',
  'Automotive',
  'Fitness & Sports',
  'Furniture',
  'Other',
]);

const CATEGORY_TO_BACKEND_MAP = {
  Appliances: 'Home Appliances',
  Audio: 'Audio & Video',
  'Home & Kitchen': 'Home Appliances',
  Vehicles: 'Automotive',
  Wearables: 'Electronics',
};

const mapCategoryToBackend = (category) => {
  if (!category) return 'Other';
  if (BACKEND_CATEGORIES.has(category)) return category;
  return CATEGORY_TO_BACKEND_MAP[category] || 'Other';
};

const computeDurationMonths = (startDateStr, endDateStr, fallbackMonths = 12) => {
  if (fallbackMonths && Number(fallbackMonths) > 0) return Number(fallbackMonths);
  if (!startDateStr || !endDateStr) return 12;
  const start = new Date(startDateStr);
  const end = new Date(endDateStr);
  const months =
    (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth());
  return Math.max(1, months || 12);
};

const mapBackendNotification = (n) => ({
  id: n._id,
  title: n.title,
  message: n.message,
  date: format(new Date(n.createdAt || Date.now()), 'yyyy-MM-dd hh:mm a'),
  type: (n.type || 'system').toLowerCase(),
  read: !!n.isRead,
  warrantyId: n.warrantyId || null,
  productId: n.productId || null,
});

export const WarrantyProvider = ({ children }) => {
  const { authVersion } = useAuth();

  const [warranties, setWarranties] = useState(() => {
    if (localStorage.getItem('token')) {
      return [];
    }
    const saved = localStorage.getItem('sw_warranties_v2');
    return saved ? JSON.parse(saved) : initialWarranties;
  });

  const [serviceCenters, setServiceCenters] = useState(() => {
    const saved = localStorage.getItem('sw_service_centers_v2');
    return saved ? JSON.parse(saved) : initialServiceCenters;
  });

  const [notifications, setNotifications] = useState(() => {
    // Do not pre-seed fake notifications when authenticated with a backend token
    if (localStorage.getItem('token')) {
      return [];
    }
    const saved = localStorage.getItem('sw_notifications_v2');
    return saved ? JSON.parse(saved) : initialNotifications;
  });

  const [backendUnreadCount, setBackendUnreadCount] = useState(null);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [notificationsError, setNotificationsError] = useState(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [toastMessage, setToastMessage] = useState(null);
  const [isLoadingFromBackend, setIsLoadingFromBackend] = useState(false);

  const refreshNotifications = useCallback(async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      setBackendUnreadCount(null);
      setNotificationsError(null);
      return;
    }

    setNotificationsLoading(true);
    setNotificationsError(null);
    try {
      const notifRes = await notificationService.getNotifications({ limit: 50 });
      const list = Array.isArray(notifRes?.data) ? notifRes.data.map(mapBackendNotification) : [];
      setNotifications(list);
      setBackendUnreadCount(
        typeof notifRes?.unreadCount === 'number'
          ? notifRes.unreadCount
          : list.filter((n) => !n.read).length
      );
    } catch (err) {
      setNotificationsError(err.message || 'Failed to load notifications from server.');
    } finally {
      setNotificationsLoading(false);
    }
  }, []);

  // Sync with Backend on mount and whenever auth session changes
  useEffect(() => {
    const syncBackendData = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        // Restore local/demo state when disconnected from backend auth
        const savedW = localStorage.getItem('sw_warranties_v2');
        setWarranties(savedW ? JSON.parse(savedW) : initialWarranties);
        const savedN = localStorage.getItem('sw_notifications_v2');
        setNotifications(savedN ? JSON.parse(savedN) : initialNotifications);
        setBackendUnreadCount(null);
        setNotificationsError(null);
        return;
      }

      setIsLoadingFromBackend(true);
      setNotificationsLoading(true);
      setNotificationsError(null);
      try {
        const [warrantyRes, notifRes] = await Promise.allSettled([
          warrantyService.getWarranties({ limit: 100 }),
          notificationService.getNotifications({ limit: 50 }),
        ]);

        if (warrantyRes.status === 'fulfilled') {
          const rawWarranties = Array.isArray(warrantyRes.value?.data) ? warrantyRes.value.data : [];
          const mapped = rawWarranties.map((w) => {
            const p = w.productId || {};
            const startIso = (w.warrantyStartDate || w.startDate || p.purchaseDate || new Date().toISOString()).slice(0, 10);
            return {
              id: w._id,
              backendId: w._id,
              productId: p._id || null,
              productName: p.productName || p.name || 'Untitled Product',
              brand: p.brand || w.provider || 'Generic',
              category: p.category || 'Other',
              serialNumber: p.serialNumber || '',
              purchaseDate: startIso,
              warrantyPeriodMonths: computeDurationMonths(
                startIso,
                w.warrantyEndDate,
                w.warrantyDuration || w.durationMonths
              ),
              price: Number(p.purchasePrice ?? p.price ?? 0),
              storeName: p.seller || p.store || '',
              status: (w.status || 'ACTIVE').toLowerCase(),
              invoiceUrl: w.invoiceUrl || 'https://images.unsplash.com/photo-1554415707-6e8cfc93fe23?w=800&auto=format&fit=crop&q=80',
              invoiceFileName: w.invoiceFileName || 'Invoice_Document.pdf',
              notes: w.notes || p.description || p.notes || w.termsAndConditions || '',
              serviceCenter: w.serviceCenter || null,
            };
          });
          setWarranties(mapped);
        }

        if (notifRes.status === 'fulfilled') {
          const rawList = Array.isArray(notifRes.value?.data) ? notifRes.value.data : [];
          const mappedNotifs = rawList.map(mapBackendNotification);
          setNotifications(mappedNotifs);
          setBackendUnreadCount(
            typeof notifRes.value?.unreadCount === 'number'
              ? notifRes.value.unreadCount
              : mappedNotifs.filter((n) => !n.read).length
          );
        } else {
          setNotificationsError(
            notifRes.reason?.message || 'Failed to load notifications from server.'
          );
        }
      } catch (err) {
        console.warn('Backend sync note:', err.message);
        setNotificationsError(err.message || 'Failed to sync with backend.');
      } finally {
        setNotificationsLoading(false);
        setIsLoadingFromBackend(false);
      }
    };

    syncBackendData();
  }, [authVersion]);

  useEffect(() => {
    if (!localStorage.getItem('token')) {
      localStorage.setItem('sw_warranties_v2', JSON.stringify(warranties));
    }
  }, [warranties]);

  useEffect(() => {
    localStorage.setItem('sw_service_centers_v2', JSON.stringify(serviceCenters));
  }, [serviceCenters]);

  useEffect(() => {
    if (!localStorage.getItem('token')) {
      localStorage.setItem('sw_notifications_v2', JSON.stringify(notifications));
    }
  }, [notifications]);

  const calculateWarrantyStatus = (purchaseDateStr, durationMonths) => {
    if (!purchaseDateStr) return { expiryDateStr: '', daysLeft: 0, computedStatus: 'active' };
    const purchaseDate = parseISO(purchaseDateStr);
    const expiryDate = addMonths(purchaseDate, Number(durationMonths));
    const today = new Date();
    const daysLeft = differenceInDays(expiryDate, today);

    let computedStatus = 'active';
    if (daysLeft <= 0) {
      computedStatus = 'expired';
    } else if (daysLeft <= 30) {
      computedStatus = 'expiring_soon';
    }

    return {
      expiryDateStr: format(expiryDate, 'yyyy-MM-dd'),
      daysLeft,
      computedStatus,
    };
  };

  const showToast = (message, type = 'success') => {
    setToastMessage({ id: Date.now(), message, type });
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  const addWarranty = async (newWarrantyData) => {
    const { computedStatus } = calculateWarrantyStatus(
      newWarrantyData.purchaseDate,
      newWarrantyData.warrantyPeriodMonths
    );

    let createdId = 'w-' + Date.now();
    let createdProductId = null;
    const token = localStorage.getItem('token');

    // If logged in with backend token, persist Product + Warranty to MongoDB
    if (token) {
      try {
        const prodRes = await productService.createProduct({
          productName: newWarrantyData.productName,
          brand: newWarrantyData.brand,
          category: mapCategoryToBackend(newWarrantyData.category),
          serialNumber: newWarrantyData.serialNumber || '',
          purchaseDate: newWarrantyData.purchaseDate,
          purchasePrice: Number(newWarrantyData.price || 0),
          seller: newWarrantyData.storeName || '',
          description: newWarrantyData.notes || '',
        });

        const createdProd = prodRes.data || prodRes;
        if (createdProd?._id) {
          createdProductId = createdProd._id;
          const warRes = await warrantyService.createWarranty({
            productId: createdProd._id,
            warrantyStartDate: newWarrantyData.purchaseDate,
            warrantyDuration: Number(newWarrantyData.warrantyPeriodMonths || 12),
            warrantyType: 'Standard Manufacturer',
            notes: newWarrantyData.notes || '',
          });
          const createdWar = warRes.data || warRes;
          if (createdWar?._id) {
            createdId = createdWar._id;
          }
        }
      } catch (err) {
        showToast(err.message || 'Failed to save warranty to backend.', 'error');
        return null;
      }
    }

    const newWarranty = {
      ...newWarrantyData,
      id: createdId,
      productId: createdProductId,
      status: computedStatus,
      price: Number(newWarrantyData.price || 0),
      warrantyPeriodMonths: Number(newWarrantyData.warrantyPeriodMonths || 12),
      invoiceUrl: newWarrantyData.invoiceUrl || 'https://images.unsplash.com/photo-1554415707-6e8cfc93fe23?w=800&auto=format&fit=crop&q=80',
      invoiceFileName: newWarrantyData.invoiceFileName || 'Invoice_Document.pdf',
    };

    setWarranties((prev) => [newWarranty, ...prev]);

    if (!token) {
      const newNotif = {
        id: 'n-' + Date.now(),
        title: 'New Warranty Registered',
        message: `Successfully registered warranty for ${newWarranty.productName}.`,
        date: format(new Date(), 'yyyy-MM-dd hh:mm a'),
        type: 'success',
        read: false,
        warrantyId: newWarranty.id,
      };
      setNotifications((prev) => [newNotif, ...prev]);
    }

    showToast(`Warranty for ${newWarranty.productName} registered successfully!`);
    return newWarranty;
  };

  const updateWarranty = async (id, updatedFields) => {
    const existing = warranties.find((w) => w.id === id);
    if (!existing) return;

    const purchaseDate = updatedFields.purchaseDate || existing.purchaseDate;
    const duration = updatedFields.warrantyPeriodMonths || existing.warrantyPeriodMonths;
    const { computedStatus } = calculateWarrantyStatus(purchaseDate, duration);

    const updated = {
      ...existing,
      ...updatedFields,
      price: Number(updatedFields.price !== undefined ? updatedFields.price : existing.price),
      status: computedStatus,
    };

    const token = localStorage.getItem('token');
    if (token && String(id).length === 24) {
      try {
        if (existing.productId && String(existing.productId).length === 24) {
          await productService.updateProduct(existing.productId, {
            productName: updated.productName,
            brand: updated.brand,
            category: mapCategoryToBackend(updated.category),
            serialNumber: updated.serialNumber || '',
            purchaseDate,
            purchasePrice: Number(updated.price || 0),
            seller: updated.storeName || '',
            description: updated.notes || '',
          });
        }
        await warrantyService.updateWarranty(id, {
          warrantyStartDate: purchaseDate,
          warrantyDuration: Number(duration),
          notes: updated.notes || '',
        });
      } catch (err) {
        showToast(err.message || 'Failed to update warranty on backend.', 'error');
        return;
      }
    }

    setWarranties((prev) => prev.map((w) => (w.id === id ? updated : w)));
    showToast(`Updated warranty for ${updated.productName}.`);
  };

  const deleteWarranty = async (id) => {
    const item = warranties.find((w) => w.id === id);
    const token = localStorage.getItem('token');

    if (token && String(id).length === 24) {
      try {
        if (item?.productId && String(item.productId).length === 24) {
          // Product delete cascades warranty, services, and notifications cleanly
          await productService.deleteProduct(item.productId);
          await refreshNotifications();
        } else {
          await warrantyService.deleteWarranty(id);
        }
      } catch (err) {
        showToast(err.message || 'Failed to delete warranty from backend.', 'error');
        return;
      }
    }

    setWarranties((prev) => prev.filter((w) => w.id !== id));
    showToast(`Deleted warranty for ${item ? item.productName : 'product'}.`, 'info');
  };

  const markNotificationRead = async (notifId) => {
    const target = notifications.find((n) => n.id === notifId);
    const wasUnread = target && !target.read;
    const token = localStorage.getItem('token');

    if (token) {
      try {
        await notificationService.markAsRead(notifId);
        setNotifications((prev) => prev.map((n) => (n.id === notifId ? { ...n, read: true } : n)));
        if (wasUnread) {
          setBackendUnreadCount((prev) => (typeof prev === 'number' ? Math.max(0, prev - 1) : prev));
        }
      } catch (err) {
        const msg = err.message || 'Failed to mark notification as read.';
        setNotificationsError(msg);
        showToast(msg, 'error');
      }
      return;
    }

    setNotifications((prev) => prev.map((n) => (n.id === notifId ? { ...n, read: true } : n)));
  };

  const markAllNotificationsRead = async () => {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        await notificationService.markAllAsRead();
        setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
        setBackendUnreadCount(0);
        showToast('All notifications marked as read.');
      } catch (err) {
        const msg = err.message || 'Failed to mark all notifications as read.';
        setNotificationsError(msg);
        showToast(msg, 'error');
      }
      return;
    }

    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const deleteNotification = async (notifId) => {
    const target = notifications.find((n) => n.id === notifId);
    const wasUnread = target && !target.read;
    const token = localStorage.getItem('token');

    if (token) {
      try {
        await notificationService.deleteNotification(notifId);
        setNotifications((prev) => prev.filter((n) => n.id !== notifId));
        if (wasUnread) {
          setBackendUnreadCount((prev) => (typeof prev === 'number' ? Math.max(0, prev - 1) : prev));
        }
        showToast('Notification dismissed.', 'info');
      } catch (err) {
        const msg = err.message || 'Failed to dismiss notification.';
        setNotificationsError(msg);
        showToast(msg, 'error');
      }
      return;
    }

    setNotifications((prev) => prev.filter((n) => n.id !== notifId));
    showToast('Notification dismissed.', 'info');
  };

  const runReminderScan = async () => {
    const token = localStorage.getItem('token');
    if (token) {
      setNotificationsError(null);
      try {
        const res = await notificationService.runReminders();
        await refreshNotifications();
        const created = res?.data?.notificationsCreated ?? 0;
        showToast(`Reminder scan complete: ${created} new notification(s).`);
        return { checkedCount: res?.data?.checkedCount ?? 0, notificationsCreated: created };
      } catch (err) {
        const msg = err.message || 'Failed to run expiry reminder check.';
        setNotificationsError(msg);
        showToast(msg, 'error');
        return { checkedCount: 0, notificationsCreated: 0, error: msg };
      }
    }

    // Local reminder scan when unauthenticated (no backend JWT session)
    const newAlerts = [];
    warranties.forEach((w) => {
      const { daysLeft, computedStatus } = calculateWarrantyStatus(
        w.purchaseDate,
        w.warrantyPeriodMonths
      );
      if (computedStatus !== 'expiring_soon' && computedStatus !== 'expired') return;

      const alertType = computedStatus === 'expired' ? 'warranty_expired' : 'warranty_expiring';
      const alreadyExists = notifications.some(
        (n) => n.warrantyId === w.id && (n.type === alertType || (computedStatus === 'expiring_soon' && n.type === 'warning'))
      );
      if (alreadyExists) return;

      newAlerts.push({
        id: `n-${Date.now()}-${w.id}`,
        title:
          computedStatus === 'expired'
            ? `Warranty Expired: ${w.productName}`
            : `Warranty Expiring Soon: ${w.productName}`,
        message:
          computedStatus === 'expired'
            ? `The warranty for your ${w.productName} (${w.brand || 'Product'}) has expired.`
            : `The warranty for your ${w.productName} expires in ${daysLeft} day(s).`,
        date: format(new Date(), 'yyyy-MM-dd hh:mm a'),
        type: alertType,
        read: false,
        warrantyId: w.id,
      });
    });

    if (newAlerts.length > 0) {
      setNotifications((prev) => [...newAlerts, ...prev]);
      showToast(`Generated ${newAlerts.length} new expiry reminder(s).`);
    } else {
      showToast('All expiry reminders are already up to date.', 'info');
    }

    return { checkedCount: warranties.length, notificationsCreated: newAlerts.length };
  };

  const unreadNotificationCount = useMemo(() => {
    if (typeof backendUnreadCount === 'number') return backendUnreadCount;
    return notifications.filter((n) => !n.read).length;
  }, [backendUnreadCount, notifications]);

  const stats = useMemo(() => {
    let total = warranties.length;
    let active = 0;
    let expiringSoon = 0;
    let expired = 0;
    let totalValue = 0;

    warranties.forEach((w) => {
      const { computedStatus } = calculateWarrantyStatus(w.purchaseDate, w.warrantyPeriodMonths);
      if (computedStatus === 'active') active++;
      else if (computedStatus === 'expiring_soon') expiringSoon++;
      else if (computedStatus === 'expired') expired++;

      totalValue += Number(w.price || 0);
    });

    return { total, active, expiringSoon, expired, totalValue };
  }, [warranties]);

  const categories = useMemo(() => {
    const set = new Set(warranties.map((w) => w.category || 'Other'));
    return ['All', ...Array.from(set)];
  }, [warranties]);

  const filteredWarranties = useMemo(() => {
    return warranties.filter((w) => {
      const { computedStatus } = calculateWarrantyStatus(w.purchaseDate, w.warrantyPeriodMonths);

      const pName = w.productName || '';
      const bName = w.brand || '';
      const sNum = w.serialNumber || '';
      const sName = w.storeName || '';

      const matchesSearch =
        pName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        bName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        sNum.toLowerCase().includes(searchTerm.toLowerCase()) ||
        sName.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesCategory = selectedCategory === 'All' || w.category === selectedCategory;

      let matchesStatus = true;
      if (selectedStatus === 'Active') matchesStatus = computedStatus === 'active';
      else if (selectedStatus === 'Expiring Soon') matchesStatus = computedStatus === 'expiring_soon';
      else if (selectedStatus === 'Expired') matchesStatus = computedStatus === 'expired';

      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [warranties, searchTerm, selectedCategory, selectedStatus]);

  return (
    <WarrantyContext.Provider
      value={{
        warranties,
        filteredWarranties,
        serviceCenters,
        notifications,
        stats,
        categories,
        searchTerm,
        setSearchTerm,
        selectedCategory,
        setSelectedCategory,
        selectedStatus,
        setSelectedStatus,
        addWarranty,
        updateWarranty,
        deleteWarranty,
        markNotificationRead,
        markAllNotificationsRead,
        deleteNotification,
        runReminderScan,
        refreshNotifications,
        unreadNotificationCount,
        notificationsLoading,
        notificationsError,
        toastMessage,
        showToast,
        calculateWarrantyStatus,
        isLoadingFromBackend,
      }}
    >
      {children}
    </WarrantyContext.Provider>
  );
};

export const useWarranty = () => {
  const context = useContext(WarrantyContext);
  if (!context) {
    throw new Error('useWarranty must be used within a WarrantyProvider');
  }
  return context;
};
