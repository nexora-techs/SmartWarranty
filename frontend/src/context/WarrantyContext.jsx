import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { initialWarranties, initialServiceCenters, initialNotifications } from '../data/initialData';
import { differenceInDays, parseISO, addMonths, format } from 'date-fns';
import { warrantyService, productService, notificationService } from '../api/services';

const WarrantyContext = createContext(null);

export const WarrantyProvider = ({ children }) => {
  const [warranties, setWarranties] = useState(() => {
    const saved = localStorage.getItem('sw_warranties_v2');
    return saved ? JSON.parse(saved) : initialWarranties;
  });

  const [serviceCenters, setServiceCenters] = useState(() => {
    const saved = localStorage.getItem('sw_service_centers_v2');
    return saved ? JSON.parse(saved) : initialServiceCenters;
  });

  const [notifications, setNotifications] = useState(() => {
    const saved = localStorage.getItem('sw_notifications_v2');
    return saved ? JSON.parse(saved) : initialNotifications;
  });

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [toastMessage, setToastMessage] = useState(null);
  const [isLoadingFromBackend, setIsLoadingFromBackend] = useState(false);

  // Sync with Backend on mount / when token is present
  useEffect(() => {
    const syncBackendData = async () => {
      const token = localStorage.getItem('token');
      if (!token) return;

      setIsLoadingFromBackend(true);
      try {
        const [warrantyRes, notifRes] = await Promise.allSettled([
          warrantyService.getWarranties({ limit: 100 }),
          notificationService.getNotifications({ limit: 50 }),
        ]);

        if (warrantyRes.status === 'fulfilled' && warrantyRes.value?.data?.length > 0) {
          const mapped = warrantyRes.value.data.map((w) => {
            const p = w.productId || {};
            return {
              id: w._id,
              backendId: w._id,
              productId: p._id,
              productName: p.name || 'Untitled Product',
              brand: p.brand || w.provider || 'Generic',
              category: p.category || 'Electronics',
              serialNumber: p.serialNumber || '',
              purchaseDate: (w.startDate || p.purchaseDate || new Date().toISOString()).slice(0, 10),
              warrantyPeriodMonths: Number(w.durationMonths || 12),
              price: Number(p.price || 0),
              storeName: p.store || '',
              status: (w.status || 'ACTIVE').toLowerCase(),
              invoiceUrl: w.invoiceUrl || 'https://images.unsplash.com/photo-1554415707-6e8cfc93fe23?w=800&auto=format&fit=crop&q=80',
              invoiceFileName: w.invoiceFileName || 'Invoice_Document.pdf',
              notes: p.notes || w.terms || '',
              serviceCenter: w.serviceCenter || null,
            };
          });
          setWarranties(mapped);
        }

        if (notifRes.status === 'fulfilled' && notifRes.value?.data?.length > 0) {
          const mappedNotifs = notifRes.value.data.map((n) => ({
            id: n._id,
            title: n.title,
            message: n.message,
            date: format(new Date(n.createdAt || Date.now()), 'yyyy-MM-dd hh:mm a'),
            type: (n.type || 'info').toLowerCase(),
            read: !!n.isRead,
          }));
          setNotifications(mappedNotifs);
        }
      } catch (err) {
        console.warn('Backend sync note: Using cached/local data', err.message);
      } finally {
        setIsLoadingFromBackend(false);
      }
    };

    syncBackendData();
  }, []);

  useEffect(() => {
    localStorage.setItem('sw_warranties_v2', JSON.stringify(warranties));
  }, [warranties]);

  useEffect(() => {
    localStorage.setItem('sw_service_centers_v2', JSON.stringify(serviceCenters));
  }, [serviceCenters]);

  useEffect(() => {
    localStorage.setItem('sw_notifications_v2', JSON.stringify(notifications));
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
    const token = localStorage.getItem('token');

    // If logged in with backend token, persist to MongoDB
    if (token) {
      try {
        const prodRes = await productService.createProduct({
          name: newWarrantyData.productName,
          brand: newWarrantyData.brand,
          category: newWarrantyData.category || 'Electronics',
          serialNumber: newWarrantyData.serialNumber,
          purchaseDate: newWarrantyData.purchaseDate,
          price: Number(newWarrantyData.price || 0),
          store: newWarrantyData.storeName,
          notes: newWarrantyData.notes,
        });

        const createdProd = prodRes.data || prodRes;
        if (createdProd?._id) {
          const warRes = await warrantyService.createWarranty({
            productId: createdProd._id,
            durationMonths: Number(newWarrantyData.warrantyPeriodMonths || 12),
            startDate: newWarrantyData.purchaseDate,
            provider: newWarrantyData.brand,
            warrantyType: 'MANUFACTURER',
            notes: newWarrantyData.notes,
          });
          const createdWar = warRes.data || warRes;
          if (createdWar?._id) {
            createdId = createdWar._id;
          }
        }
      } catch (err) {
        console.warn('Backend creation fallback:', err.message);
      }
    }

    const newWarranty = {
      ...newWarrantyData,
      id: createdId,
      status: computedStatus,
      price: Number(newWarrantyData.price || 0),
      warrantyPeriodMonths: Number(newWarrantyData.warrantyPeriodMonths || 12),
      invoiceUrl: newWarrantyData.invoiceUrl || 'https://images.unsplash.com/photo-1554415707-6e8cfc93fe23?w=800&auto=format&fit=crop&q=80',
      invoiceFileName: newWarrantyData.invoiceFileName || 'Invoice_Document.pdf',
    };

    setWarranties((prev) => [newWarranty, ...prev]);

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

    setWarranties((prev) => prev.map((w) => (w.id === id ? updated : w)));

    // Sync to backend if ObjectId
    const token = localStorage.getItem('token');
    if (token && id.length === 24) {
      try {
        await warrantyService.updateWarranty(id, {
          durationMonths: Number(duration),
          startDate: purchaseDate,
          provider: updated.brand,
        });
      } catch (err) {
        console.warn('Backend update note:', err.message);
      }
    }

    showToast(`Updated warranty for ${updated.productName}.`);
  };

  const deleteWarranty = async (id) => {
    const item = warranties.find((w) => w.id === id);
    setWarranties((prev) => prev.filter((w) => w.id !== id));

    const token = localStorage.getItem('token');
    if (token && id.length === 24) {
      try {
        await warrantyService.deleteWarranty(id);
      } catch (err) {
        console.warn('Backend delete note:', err.message);
      }
    }

    showToast(`Deleted warranty for ${item ? item.productName : 'product'}.`, 'info');
  };

  const markNotificationRead = async (notifId) => {
    setNotifications((prev) => prev.map((n) => (n.id === notifId ? { ...n, read: true } : n)));
    const token = localStorage.getItem('token');
    if (token && notifId.length === 24) {
      try {
        await notificationService.markAsRead(notifId);
      } catch (err) {
        // ignore
      }
    }
  };

  const markAllNotificationsRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    const token = localStorage.getItem('token');
    if (token) {
      try {
        await notificationService.markAllAsRead();
      } catch (err) {
        // ignore
      }
    }
  };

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
