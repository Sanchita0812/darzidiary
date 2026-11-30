import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Languages,
  Plus,
  Ruler,
  Search,
  Tag,
  Trash2,
} from 'lucide-react';
import { LANGUAGES, LANGUAGE_MAP } from './i18n/languages';
import { createTranslator } from './i18n';
import {
  GARMENT_TYPES,
  MEASUREMENT_FIELDS,
  ORDER_STATUSES,
  getInitialState,
  saveToStorage,
} from './data/storage';
import DictationTextarea from './components/DictationTextarea';
import DeliveryLabelModal from './components/DeliveryLabelModal';
import { parseCustomerText, parseOrderText } from './utils/orderParser';

function makeOrderId(orders) {
  const maxNum = orders.reduce((acc, o) => {
    const match = /^ORD-(\d+)$/.exec(o.id || '');
    return match ? Math.max(acc, Number(match[1])) : acc;
  }, 1000);
  return `ORD-${maxNum + 1}`;
}

function formatTodayHeading(langCode) {
  const bcp47 = LANGUAGE_MAP[langCode]?.bcp47 || 'en-IN';
  try {
    return new Intl.DateTimeFormat(bcp47, {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(new Date());
  } catch {
    return 'Monday, 30 November';
  }
}

export default function App() {
  const initial = useMemo(() => getInitialState(), []);

  const [language, setLanguage] = useState(initial.language);
  const [activeTab, setActiveTab] = useState('home');
  const [customers, setCustomers] = useState(initial.customers);
  const [orders, setOrders] = useState(initial.orders);
  const [measurements, setMeasurements] = useState(initial.measurements);
  const [notes, setNotes] = useState(initial.notes);
  const [toast, setToast] = useState('');

  // Rail search & today delivery filter
  const [railSearch, setRailSearch] = useState('');
  const [todayFilter, setTodayFilter] = useState('all');

  // Quick note state (darzi-dictation)
  const [quickNote, setQuickNote] = useState('');

  const EMPTY_METRICS = {
    unit: 'in',
    chest: '',
    waist: '',
    hip: '',
    shoulder: '',
    sleeve: '',
    length: '',
    neck: '',
    inseam: '',
  };

  // Order form state (darzi-order-dictation)
  const [editingOrderId, setEditingOrderId] = useState(null);
  const [orderCustomerId, setOrderCustomerId] = useState(
    initial.customers[0]?.id || ''
  );
  const [orderGarmentType, setOrderGarmentType] = useState('kurta');
  const [orderQuantity, setOrderQuantity] = useState('1');
  const [orderDescription, setOrderDescription] = useState('');
  const [orderDueDate, setOrderDueDate] = useState('');
  const [orderPrice, setOrderPrice] = useState('');
  const [orderAdvance, setOrderAdvance] = useState('');
  const [orderStatus, setOrderStatus] = useState('pending');
  const [orderMetrics, setOrderMetrics] = useState(EMPTY_METRICS);
  const [orderError, setOrderError] = useState('');
  const [orderFilterStatus, setOrderFilterStatus] = useState('all');
  const [orderSearch, setOrderSearch] = useState('');
  const [labelOrder, setLabelOrder] = useState(null);

  // Customer form state
  const [editingCustomerId, setEditingCustomerId] = useState(null);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerNotes, setCustomerNotes] = useState('');
  const [customerMetrics, setCustomerMetrics] = useState(EMPTY_METRICS);
  const [customerError, setCustomerError] = useState('');
  const [customerSearch, setCustomerSearch] = useState('');

  // Measurements state
  const [measCustomerId, setMeasCustomerId] = useState(
    initial.customers[0]?.id || ''
  );
  const [measForm, setMeasForm] = useState({
    unit: 'in',
    chest: '',
    waist: '',
    hip: '',
    shoulder: '',
    sleeve: '',
    length: '',
    neck: '',
    inseam: '',
    notes: '',
  });

  const t = useMemo(() => createTranslator(language), [language]);
  const speechLang = LANGUAGE_MAP[language]?.bcp47 || 'en-IN';
  const todayHeading = useMemo(() => formatTodayHeading(language), [language]);

  useEffect(() => {
    document.documentElement.lang = language;
    saveToStorage('language', language);
  }, [language]);

  useEffect(() => {
    saveToStorage('customers', customers);
  }, [customers]);

  useEffect(() => {
    saveToStorage('orders', orders);
  }, [orders]);

  useEffect(() => {
    saveToStorage('measurements', measurements);
  }, [measurements]);

  useEffect(() => {
    saveToStorage('notes', notes);
  }, [notes]);

  useEffect(() => {
    if (!measCustomerId) return;
    const existing = measurements[measCustomerId];
    setMeasForm({
      unit: existing?.unit || 'in',
      chest: existing?.chest || '',
      waist: existing?.waist || '',
      hip: existing?.hip || '',
      shoulder: existing?.shoulder || '',
      sleeve: existing?.sleeve || '',
      length: existing?.length || '',
      neck: existing?.neck || '',
      inseam: existing?.inseam || '',
      notes: existing?.notes || '',
    });
  }, [measCustomerId, measurements]);

  const showToast = (message) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? '' : prev));
    }, 2800);
  };

  const customerMap = useMemo(
    () => Object.fromEntries(customers.map((c) => [c.id, c])),
    [customers]
  );

  const activeOrders = useMemo(
    () => orders.filter((o) => o.status !== 'delivered'),
    [orders]
  );
  const readyOrders = useMemo(
    () => orders.filter((o) => o.status === 'ready'),
    [orders]
  );
  const inProgressOrders = useMemo(
    () => orders.filter((o) => o.status !== 'ready' && o.status !== 'delivered'),
    [orders]
  );

  // Quick Note actions
  const handleSaveQuickNote = () => {
    const trimmed = quickNote.trim();
    if (!trimmed) return;
    const newNote = {
      id: `note-${Date.now()}`,
      text: quickNote,
      createdAt: new Date().toISOString(),
    };
    setNotes((prev) => [newNote, ...prev]);
    setQuickNote('');
    showToast(t('noteSavedToast'));
  };

  const manualOrderFieldsRef = useRef({
    customerId: false,
    garmentType: false,
    quantity: false,
    dueDate: false,
    price: false,
    advance: false,
    metrics: {},
  });

  const mergeMetricsForCustomer = (custId, incomingMetrics) => {
    if (!custId || !incomingMetrics) return;
    const hasAny = MEASUREMENT_FIELDS.some((f) => Boolean(incomingMetrics[f.id]));
    if (!hasAny) return;
    setMeasurements((prev) => {
      const existing = prev[custId] || { ...EMPTY_METRICS, notes: '' };
      const next = { ...existing, unit: incomingMetrics.unit || existing.unit || 'in' };
      for (const f of MEASUREMENT_FIELDS) {
        if (incomingMetrics[f.id]) {
          next[f.id] = incomingMetrics[f.id];
        }
      }
      next.updatedAt = new Date().toISOString();
      return { ...prev, [custId]: next };
    });
  };

  const handleOrderDescriptionChange = (nextText) => {
    setOrderDescription(nextText);
    const parsed = parseOrderText(nextText, customers);
    if (parsed.customerId && !manualOrderFieldsRef.current.customerId) {
      setOrderCustomerId(parsed.customerId);
    }
    if (parsed.garmentType && !manualOrderFieldsRef.current.garmentType) {
      setOrderGarmentType(parsed.garmentType);
    }
    if (parsed.quantity && !manualOrderFieldsRef.current.quantity) {
      setOrderQuantity(parsed.quantity);
    }
    if (parsed.dueDate && !manualOrderFieldsRef.current.dueDate) {
      setOrderDueDate(parsed.dueDate);
    }
    if (parsed.price && !manualOrderFieldsRef.current.price) {
      setOrderPrice(parsed.price);
    }
    if (parsed.advance && !manualOrderFieldsRef.current.advance) {
      setOrderAdvance(parsed.advance);
    }
    if (parsed.metrics) {
      setOrderMetrics((prev) => {
        const next = { ...prev };
        if (parsed.metrics.unit && !manualOrderFieldsRef.current.metrics.unit) {
          next.unit = parsed.metrics.unit;
        }
        for (const f of MEASUREMENT_FIELDS) {
          if (parsed.metrics[f.id] && !manualOrderFieldsRef.current.metrics[f.id]) {
            next[f.id] = parsed.metrics[f.id];
          }
        }
        return next;
      });
    }
  };

  const handleTurnNoteIntoOrder = (noteText) => {
    setEditingOrderId(null);
    manualOrderFieldsRef.current = {
      customerId: false,
      garmentType: false,
      quantity: false,
      dueDate: false,
      price: false,
      advance: false,
      metrics: {},
    };
    setOrderQuantity('1');
    setOrderDueDate('');
    setOrderPrice('');
    setOrderAdvance('');
    setOrderMetrics(EMPTY_METRICS);
    setOrderStatus('pending');
    setOrderError('');
    handleOrderDescriptionChange(noteText);
    setActiveTab('orders');
  };

  // Order actions
  const resetOrderForm = () => {
    setEditingOrderId(null);
    manualOrderFieldsRef.current = {
      customerId: false,
      garmentType: false,
      quantity: false,
      dueDate: false,
      price: false,
      advance: false,
      metrics: {},
    };
    setOrderGarmentType('kurta');
    setOrderQuantity('1');
    setOrderDescription('');
    setOrderDueDate('');
    setOrderPrice('');
    setOrderAdvance('');
    setOrderMetrics(EMPTY_METRICS);
    setOrderStatus('pending');
    setOrderError('');
  };

  const handleSaveOrder = (e) => {
    e.preventDefault();
    if (!orderCustomerId) {
      setOrderError(t('orderSelectCustomerErr'));
      return;
    }
    if (!orderDescription.trim()) {
      setOrderError(t('orderDescriptionErr'));
      return;
    }

    setOrderError('');
    const qtyNum = Math.max(1, Number(orderQuantity) || 1);

    if (editingOrderId) {
      setOrders((prev) =>
        prev.map((o) =>
          o.id === editingOrderId
            ? {
                ...o,
                customerId: orderCustomerId,
                garmentType: orderGarmentType,
                quantity: qtyNum,
                description: orderDescription,
                dueDate: orderDueDate,
                price: Number(orderPrice) || 0,
                advance: Number(orderAdvance) || 0,
                status: orderStatus,
                metrics: orderMetrics,
              }
            : o
        )
      );
    } else {
      const newOrder = {
        id: makeOrderId(orders),
        customerId: orderCustomerId,
        garmentType: orderGarmentType,
        quantity: qtyNum,
        description: orderDescription,
        dueDate: orderDueDate,
        price: Number(orderPrice) || 0,
        advance: Number(orderAdvance) || 0,
        status: orderStatus,
        metrics: orderMetrics,
        createdAt: new Date().toISOString(),
      };
      setOrders((prev) => [newOrder, ...prev]);
    }

    mergeMetricsForCustomer(orderCustomerId, orderMetrics);
    resetOrderForm();
    showToast(t('orderSavedToast'));
  };

  const handleEditOrder = (order) => {
    manualOrderFieldsRef.current = {
      customerId: true,
      garmentType: true,
      quantity: true,
      dueDate: true,
      price: true,
      advance: true,
      metrics: Object.fromEntries(
        MEASUREMENT_FIELDS.map((f) => [f.id, true])
      ),
    };
    setEditingOrderId(order.id);
    setOrderCustomerId(order.customerId);
    setOrderGarmentType(order.garmentType);
    setOrderQuantity(String(order.quantity || 1));
    setOrderDescription(order.description);
    setOrderDueDate(order.dueDate || '');
    setOrderPrice(order.price ? String(order.price) : '');
    setOrderAdvance(order.advance ? String(order.advance) : '');
    setOrderMetrics(order.metrics ? { ...EMPTY_METRICS, ...order.metrics } : EMPTY_METRICS);
    setOrderStatus(order.status);
    setOrderError('');
    setActiveTab('orders');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUpdateOrderStatus = (orderId, nextStatus) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o))
    );
  };

  const todayQueueOrders = useMemo(() => {
    const query = railSearch.trim().toLowerCase();
    return activeOrders.filter((order) => {
      if (todayFilter === 'ready' && order.status !== 'ready') return false;
      if (todayFilter === 'due' && order.status === 'ready') return false;
      if (!query) return true;
      const cust = customerMap[order.customerId];
      const garmentObj = GARMENT_TYPES.find((g) => g.id === order.garmentType);
      const garmentText = garmentObj ? t(garmentObj.labelKey) : '';
      return (
        order.id.toLowerCase().includes(query) ||
        (cust?.name || '').toLowerCase().includes(query) ||
        garmentText.toLowerCase().includes(query)
      );
    });
  }, [activeOrders, todayFilter, railSearch, customerMap, t]);

  const filteredOrders = useMemo(() => {
    const query = (orderSearch || railSearch).trim().toLowerCase();
    return orders.filter((order) => {
      if (orderFilterStatus !== 'all' && order.status !== orderFilterStatus) {
        return false;
      }
      if (!query) return true;
      const cust = customerMap[order.customerId];
      const garmentObj = GARMENT_TYPES.find((g) => g.id === order.garmentType);
      const garmentText = garmentObj ? t(garmentObj.labelKey) : '';
      return (
        order.id.toLowerCase().includes(query) ||
        (cust?.name || '').toLowerCase().includes(query) ||
        garmentText.toLowerCase().includes(query) ||
        (order.description || '').toLowerCase().includes(query)
      );
    });
  }, [orders, orderFilterStatus, orderSearch, railSearch, customerMap, t]);

  // Customer actions
  const manualCustomerFieldsRef = useRef({
    name: false,
    phone: false,
    metrics: {},
  });

  const handleCustomerNotesChange = (nextText) => {
    setCustomerNotes(nextText);
    const parsed = parseCustomerText(nextText);
    if (parsed.name && !manualCustomerFieldsRef.current.name) {
      setCustomerName(parsed.name);
    }
    if (parsed.phone && !manualCustomerFieldsRef.current.phone) {
      setCustomerPhone(parsed.phone);
    }
    if (parsed.metrics) {
      setCustomerMetrics((prev) => {
        const next = { ...prev };
        if (parsed.metrics.unit && !manualCustomerFieldsRef.current.metrics.unit) {
          next.unit = parsed.metrics.unit;
        }
        for (const f of MEASUREMENT_FIELDS) {
          if (parsed.metrics[f.id] && !manualCustomerFieldsRef.current.metrics[f.id]) {
            next[f.id] = parsed.metrics[f.id];
          }
        }
        return next;
      });
    }
  };

  const resetCustomerForm = () => {
    setEditingCustomerId(null);
    manualCustomerFieldsRef.current = { name: false, phone: false, metrics: {} };
    setCustomerName('');
    setCustomerPhone('');
    setCustomerNotes('');
    setCustomerMetrics(EMPTY_METRICS);
    setCustomerError('');
  };

  const handleSaveCustomer = (e) => {
    e.preventDefault();
    if (!customerName.trim()) {
      setCustomerError(t('customerNameErr'));
      return;
    }
    setCustomerError('');

    let savedCustId = editingCustomerId;
    if (editingCustomerId) {
      setCustomers((prev) =>
        prev.map((c) =>
          c.id === editingCustomerId
            ? {
                ...c,
                name: customerName.trim(),
                phone: customerPhone.trim(),
                notes: customerNotes.trim(),
              }
            : c
        )
      );
    } else {
      const newCustomer = {
        id: `cust-${Date.now()}`,
        name: customerName.trim(),
        phone: customerPhone.trim(),
        notes: customerNotes.trim(),
        createdAt: new Date().toISOString(),
      };
      savedCustId = newCustomer.id;
      setCustomers((prev) => [newCustomer, ...prev]);
      if (!orderCustomerId) setOrderCustomerId(newCustomer.id);
      if (!measCustomerId) setMeasCustomerId(newCustomer.id);
    }

    mergeMetricsForCustomer(savedCustId, customerMetrics);
    resetCustomerForm();
    showToast(t('customerSavedToast'));
  };

  const filteredCustomers = useMemo(() => {
    const query = (customerSearch || railSearch).trim().toLowerCase();
    if (!query) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(query) ||
        (c.phone || '').toLowerCase().includes(query)
    );
  }, [customers, customerSearch, railSearch]);

  // Measurements actions
  const handleSaveMeasurements = (e) => {
    e.preventDefault();
    if (!measCustomerId) return;
    setMeasurements((prev) => ({
      ...prev,
      [measCustomerId]: {
        ...measForm,
        updatedAt: new Date().toISOString(),
      },
    }));
    showToast(t('measurementsSavedToast'));
  };

  const recentCustomers = customers.slice(0, 4);

  return (
    <div className="workbench-shell">
      {/* Quiet Stone Rail */}
      <aside className="stone-rail no-print">
        <div className="rail-top">
          <div className="rail-brand-block">
            <span className="brand-wordmark">{t('appTitle')}</span>

            <div className="rail-lang-row">
              <Languages size={15} aria-hidden="true" />
              <label htmlFor="app-language-select" className="sr-only">
                {t('languageLabel')}
              </label>
              <select
                id="app-language-select"
                aria-label={t('languageLabel')}
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="rail-lang-select"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.nativeName} · {lang.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <nav aria-label="Workspace" className="rail-nav">
            <button
              type="button"
              className={`rail-nav-item ${activeTab === 'home' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('home')}
            >
              <span>{t('navHome')}</span>
              <span className="rail-count is-vermilion">{inProgressOrders.length}</span>
            </button>
            <button
              type="button"
              className={`rail-nav-item ${activeTab === 'orders' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('orders')}
            >
              <span>{t('navOrders')}</span>
              <span className="rail-count">{orders.length}</span>
            </button>
            <button
              type="button"
              className={`rail-nav-item ${activeTab === 'customers' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('customers')}
            >
              <span>{t('navCustomers')}</span>
            </button>
            <button
              type="button"
              className={`rail-nav-item ${activeTab === 'measurements' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('measurements')}
            >
              <span>{t('navMeasurements')}</span>
            </button>
          </nav>

          {/* Quiet Customer Directory */}
          <div className="rail-directory">
            <div className="rail-directory-header">
              <span>{t('recentCustomers')}</span>
              <button
                type="button"
                className="btn-text-quiet"
                onClick={() => setActiveTab('customers')}
              >
                {t('viewAll')}
              </button>
            </div>

            <div className="rail-customer-list">
              {recentCustomers.map((cust) => {
                const meas = measurements[cust.id];
                const measPreview =
                  meas && (meas.chest || meas.shoulder)
                    ? `${meas.chest || '-'} / ${meas.shoulder || '-'}`
                    : cust.phone || '';
                return (
                  <button
                    key={cust.id}
                    type="button"
                    className="rail-customer-item"
                    onClick={() => {
                      setMeasCustomerId(cust.id);
                      setActiveTab('measurements');
                    }}
                  >
                    <span className="rail-customer-name">{cust.name}</span>
                    {measPreview && (
                      <span className="rail-customer-meta">{measPreview}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Quiet Search at Bottom of Rail */}
        <div className="rail-search-wrap">
          <label htmlFor="rail-search-input" className="sr-only">
            {t('searchRailPlaceholder')}
          </label>
          <div className="rail-search-box">
            <Search size={15} aria-hidden="true" />
            <input
              id="rail-search-input"
              type="search"
              value={railSearch}
              onChange={(e) => setRailSearch(e.target.value)}
              placeholder={t('searchRailPlaceholder')}
              className="rail-search-input"
            />
          </div>
        </div>
      </aside>

      {/* Focused Single-Column Workbench */}
      <main className="workbench-main no-print">
        <div className="workbench-container">
          {toast && (
            <div className="toast-banner" role="status">
              <CheckCircle2 size={16} aria-hidden="true" />
              <span>{toast}</span>
            </div>
          )}

          {activeTab === 'home' && (
            <div className="workbench-stack">
              <header className="workbench-header">
                <div>
                  <h1 className="page-heading-serif">{todayHeading}</h1>
                  <p className="page-subtitle">
                    {inProgressOrders.length} {t('statsActiveOrders')} ·{' '}
                    {readyOrders.length} {t('statsReadyDelivery')}
                  </p>
                </div>

                <button
                  type="button"
                  className="btn-ink"
                  onClick={() => {
                    resetOrderForm();
                    setActiveTab('orders');
                  }}
                >
                  <Plus size={15} aria-hidden="true" />
                  <span>{t('newOrderShort')}</span>
                </button>
              </header>

              {/* Tactile Voice Note Sheet */}
              <DictationTextarea
                id="darzi-dictation"
                label={t('quickNoteTitle')}
                value={quickNote}
                onChange={setQuickNote}
                placeholder={t('quickNotePlaceholder')}
                rows={3}
                speechLang={speechLang}
                t={t}
                footerActions={
                  <>
                    <button
                      type="button"
                      className="btn-sheet-outline"
                      onClick={() => handleTurnNoteIntoOrder(quickNote)}
                      disabled={!quickNote.trim()}
                    >
                      {t('useForOrder')}
                    </button>
                    <button
                      type="button"
                      className="btn-sheet-outline"
                      onClick={handleSaveQuickNote}
                      disabled={!quickNote.trim()}
                    >
                      {t('saveNote')}
                    </button>
                  </>
                }
              />

              {/* Clean Single-Line Delivery List */}
              <section aria-labelledby="delivery-queue-heading" className="deliveries-section">
                <div className="deliveries-header">
                  <h2 id="delivery-queue-heading" className="section-heading-serif">
                    {t('deliveriesHeading')}
                  </h2>

                  <div role="tablist" aria-label={t('deliveriesHeading')} className="filter-tabs">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={todayFilter === 'all'}
                      className={`filter-tab ${todayFilter === 'all' ? 'is-active' : ''}`}
                      onClick={() => setTodayFilter('all')}
                    >
                      {t('filterAll')} ({activeOrders.length})
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={todayFilter === 'due'}
                      className={`filter-tab ${todayFilter === 'due' ? 'is-active' : ''}`}
                      onClick={() => setTodayFilter('due')}
                    >
                      {t('filterDue')} ({inProgressOrders.length})
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={todayFilter === 'ready'}
                      className={`filter-tab ${todayFilter === 'ready' ? 'is-active' : ''}`}
                      onClick={() => setTodayFilter('ready')}
                    >
                      {t('filterReady')} ({readyOrders.length})
                    </button>
                  </div>
                </div>

                {todayQueueOrders.length === 0 ? (
                  <p className="empty-state">{t('noOrdersFound')}</p>
                ) : (
                  <ul className="delivery-rows">
                    {todayQueueOrders.map((order) => {
                      const cust = customerMap[order.customerId];
                      const garmentObj = GARMENT_TYPES.find(
                        (g) => g.id === order.garmentType
                      );
                      const garmentLabel = garmentObj
                        ? t(garmentObj.labelKey)
                        : order.garmentType;
                      const isReady = order.status === 'ready';

                      return (
                        <li
                          key={order.id}
                          className="delivery-row"
                          onClick={() => setLabelOrder(order)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setLabelOrder(order);
                            }
                          }}
                        >
                          <div className="delivery-row-left">
                            <span className="mono-id">{order.id}</span>
                            <span className="delivery-customer">
                              {cust?.name || '-'}
                            </span>
                            <span className="delivery-garment">{garmentLabel}</span>
                          </div>
                          <div className="delivery-row-right">
                            <span className="mono-date">
                              {isReady
                                ? t('pickupLabel')
                                : order.dueDate || '-'}
                            </span>
                            <span
                              className={`status-dot-label ${
                                isReady ? 'is-pine' : 'is-vermilion'
                              }`}
                            >
                              <span className="status-dot" aria-hidden="true" />
                              <span>
                                {isReady ? t('statusReady') : t('dueToday')}
                              </span>
                            </span>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>

              {/* Saved Quick Notes */}
              {notes.length > 0 && (
                <section className="deliveries-section">
                  <div className="deliveries-header">
                    <h2 className="section-heading-serif">{t('savedNotesTitle')}</h2>
                  </div>
                  <ul className="delivery-rows">
                    {notes.map((note) => (
                      <li key={note.id} className="note-row">
                        <p className="note-row-text">{note.text}</p>
                        <div className="note-row-actions">
                          <button
                            type="button"
                            className="btn-sheet-outline"
                            onClick={() => handleTurnNoteIntoOrder(note.text)}
                          >
                            {t('useForOrder')}
                          </button>
                          <button
                            type="button"
                            className="btn-text-quiet"
                            onClick={() =>
                              setNotes((prev) => prev.filter((n) => n.id !== note.id))
                            }
                          >
                            {t('deleteNote')}
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="workbench-stack">
              <header className="workbench-header">
                <div>
                  <h1 className="page-heading-serif">
                    {editingOrderId ? t('editOrderTitle') : t('newOrderTitle')}
                  </h1>
                  <p className="page-subtitle">{t('ordersListTitle')}</p>
                </div>
              </header>

              <section className="sheet-card">
                <form onSubmit={handleSaveOrder} className="form-grid">
                  <div className="form-field">
                    <label htmlFor="order-customer" className="field-label">
                      {t('selectCustomer')}
                    </label>
                    <div className="inline-select-row">
                      <select
                        id="order-customer"
                        className="select-control"
                        value={orderCustomerId}
                        onChange={(e) => {
                          manualOrderFieldsRef.current.customerId = true;
                          setOrderCustomerId(e.target.value);
                        }}
                      >
                        <option value="">{t('chooseCustomerPlaceholder')}</option>
                        {customers.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} {c.phone ? `(${c.phone})` : ''}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="btn-sheet-outline"
                        onClick={() => setActiveTab('customers')}
                      >
                        {t('newCustomerInline')}
                      </button>
                    </div>
                  </div>

                  <div className="form-field">
                    <label htmlFor="order-garment" className="field-label">
                      {t('garmentType')}
                    </label>
                    <select
                      id="order-garment"
                      className="select-control"
                      value={orderGarmentType}
                      onChange={(e) => {
                        manualOrderFieldsRef.current.garmentType = true;
                        setOrderGarmentType(e.target.value);
                      }}
                    >
                      {GARMENT_TYPES.map((g) => (
                        <option key={g.id} value={g.id}>
                          {t(g.labelKey)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-field">
                    <label htmlFor="order-quantity" className="field-label">
                      {t('quantityLabel')}
                    </label>
                    <input
                      id="order-quantity"
                      type="number"
                      min="1"
                      className="input-control mono-input"
                      value={orderQuantity}
                      onChange={(e) => {
                        manualOrderFieldsRef.current.quantity = true;
                        setOrderQuantity(e.target.value);
                      }}
                    />
                  </div>

                  <div className="form-field">
                    <label htmlFor="order-status" className="field-label">
                      {t('orderStatus')}
                    </label>
                    <select
                      id="order-status"
                      className="select-control"
                      value={orderStatus}
                      onChange={(e) => setOrderStatus(e.target.value)}
                    >
                      {ORDER_STATUSES.map((s) => (
                        <option key={s.id} value={s.id}>
                          {t(s.labelKey)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-field full-width">
                    <DictationTextarea
                      id="darzi-order-dictation"
                      label={t('orderDescription')}
                      value={orderDescription}
                      onChange={handleOrderDescriptionChange}
                      placeholder={t('orderDescriptionPlaceholder')}
                      rows={3}
                      speechLang={speechLang}
                      t={t}
                    />
                  </div>

                  <div className="form-field">
                    <label htmlFor="order-due-date" className="field-label">
                      {t('dueDate')}
                    </label>
                    <input
                      id="order-due-date"
                      type="date"
                      className="input-control"
                      value={orderDueDate}
                      onChange={(e) => {
                        manualOrderFieldsRef.current.dueDate = true;
                        setOrderDueDate(e.target.value);
                      }}
                    />
                  </div>

                  <div className="form-field">
                    <label htmlFor="order-price" className="field-label">
                      {t('price')}
                    </label>
                    <input
                      id="order-price"
                      type="number"
                      min="0"
                      className="input-control"
                      value={orderPrice}
                      onChange={(e) => {
                        manualOrderFieldsRef.current.price = true;
                        setOrderPrice(e.target.value);
                      }}
                    />
                  </div>

                  <div className="form-field">
                    <label htmlFor="order-advance" className="field-label">
                      {t('advance')}
                    </label>
                    <input
                      id="order-advance"
                      type="number"
                      min="0"
                      className="input-control"
                      value={orderAdvance}
                      onChange={(e) => {
                        manualOrderFieldsRef.current.advance = true;
                        setOrderAdvance(e.target.value);
                      }}
                    />
                  </div>

                  <div className="form-field full-width metrics-box">
                    <div className="metrics-box-header">
                      <div>
                        <span className="field-label" style={{ marginBottom: 0 }}>
                          {t('metricsSectionTitle')}
                        </span>
                        <p className="metrics-hint">{t('metricsHint')}</p>
                      </div>
                      <select
                        aria-label={t('unitLabel')}
                        className="select-control metrics-unit-select"
                        value={orderMetrics.unit}
                        onChange={(e) => {
                          manualOrderFieldsRef.current.metrics.unit = true;
                          setOrderMetrics((prev) => ({
                            ...prev,
                            unit: e.target.value,
                          }));
                        }}
                      >
                        <option value="in">{t('unitInches')}</option>
                        <option value="cm">{t('unitCm')}</option>
                      </select>
                    </div>
                    <div className="metrics-mini-grid">
                      {MEASUREMENT_FIELDS.map((field) => (
                        <div key={field.id} className="form-field">
                          <label
                            htmlFor={`order-meas-${field.id}`}
                            className="field-label-sm"
                          >
                            {t(field.labelKey)} ({orderMetrics.unit})
                          </label>
                          <input
                            id={`order-meas-${field.id}`}
                            type="text"
                            inputMode="decimal"
                            className="input-control mono-input"
                            value={orderMetrics[field.id]}
                            onChange={(e) => {
                              manualOrderFieldsRef.current.metrics[field.id] = true;
                              setOrderMetrics((prev) => ({
                                ...prev,
                                [field.id]: e.target.value,
                              }));
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  {orderError && (
                    <p className="form-error full-width" role="alert">
                      {orderError}
                    </p>
                  )}

                  <div className="button-row full-width">
                    <button type="submit" className="btn-ink">
                      {editingOrderId ? t('updateOrder') : t('saveOrder')}
                    </button>
                    {editingOrderId && (
                      <button
                        type="button"
                        className="btn-sheet-outline"
                        onClick={resetOrderForm}
                      >
                        {t('cancel')}
                      </button>
                    )}
                  </div>
                </form>
              </section>

              <section className="deliveries-section">
                <div className="deliveries-header">
                  <h2 className="section-heading-serif">{t('ordersListTitle')}</h2>
                  <div className="search-inline">
                    <Search size={15} aria-hidden="true" />
                    <input
                      type="search"
                      className="input-control"
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                      placeholder={t('searchOrdersPlaceholder')}
                    />
                  </div>
                </div>

                <div className="filter-tabs" style={{ marginBottom: '12px' }}>
                  <button
                    type="button"
                    className={`filter-tab ${orderFilterStatus === 'all' ? 'is-active' : ''}`}
                    onClick={() => setOrderFilterStatus('all')}
                  >
                    {t('filterAll')}
                  </button>
                  {ORDER_STATUSES.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      className={`filter-tab ${orderFilterStatus === s.id ? 'is-active' : ''}`}
                      onClick={() => setOrderFilterStatus(s.id)}
                    >
                      {t(s.labelKey)}
                    </button>
                  ))}
                </div>

                {filteredOrders.length === 0 ? (
                  <p className="empty-state">{t('noOrdersFound')}</p>
                ) : (
                  <div className="cards-list">
                    {filteredOrders.map((order) => {
                      const cust = customerMap[order.customerId];
                      const garmentObj = GARMENT_TYPES.find(
                        (g) => g.id === order.garmentType
                      );
                      const statusObj = ORDER_STATUSES.find(
                        (s) => s.id === order.status
                      );
                      const balance = Math.max(
                        0,
                        (Number(order.price) || 0) - (Number(order.advance) || 0)
                      );
                      const qty = Number(order.quantity) || 1;
                      const filledMetrics = MEASUREMENT_FIELDS.filter(
                        (f) => order.metrics?.[f.id]
                      );

                      return (
                        <article key={order.id} className="order-card">
                          <div className="order-card-top">
                            <div>
                              <span className="mono-id">{order.id}</span>
                              <h3 className="order-customer">
                                {cust?.name || '-'}
                              </h3>
                              <span className="order-garment">
                                {qty > 1 ? `${qty} × ` : ''}
                                {garmentObj ? t(garmentObj.labelKey) : order.garmentType}
                              </span>
                            </div>
                            <span className={`status-badge status-${order.status}`}>
                              {statusObj ? t(statusObj.labelKey) : order.status}
                            </span>
                          </div>

                          <p className="order-desc">{order.description}</p>

                          {filledMetrics.length > 0 && (
                            <div className="order-metrics-strip">
                              {filledMetrics.map((f) => (
                                <span key={f.id} className="metric-chip">
                                  {t(f.labelKey)}: {order.metrics[f.id]}
                                  {order.metrics.unit || 'in'}
                                </span>
                              ))}
                            </div>
                          )}

                          <div className="order-meta">
                            <span>
                              {t('itemsCountLabel')}:{' '}
                              <strong className="mono-date">{qty}</strong>
                            </span>
                            {order.dueDate && (
                              <span>
                                {t('dueDate')}:{' '}
                                <strong className="mono-date">{order.dueDate}</strong>
                              </span>
                            )}
                            <span>
                              {balance > 0
                                ? `${t('balanceDue')}: Rs. ${balance}`
                                : t('paidFull')}
                            </span>
                          </div>

                          <div className="order-actions">
                            <button
                              type="button"
                              className="btn-sheet-outline"
                              onClick={() => setLabelOrder(order)}
                            >
                              <Tag size={14} aria-hidden="true" />
                              <span>{t('deliveryLabel')}</span>
                            </button>

                            {order.status !== 'ready' && order.status !== 'delivered' && (
                              <button
                                type="button"
                                className="btn-sheet-outline"
                                onClick={() => handleUpdateOrderStatus(order.id, 'ready')}
                              >
                                {t('markReady')}
                              </button>
                            )}

                            {order.status !== 'delivered' && (
                              <button
                                type="button"
                                className="btn-sheet-outline"
                                onClick={() =>
                                  handleUpdateOrderStatus(order.id, 'delivered')
                                }
                              >
                                {t('markDelivered')}
                              </button>
                            )}

                            <button
                              type="button"
                              className="btn-sheet-outline"
                              onClick={() => handleEditOrder(order)}
                            >
                              <Edit3 size={14} aria-hidden="true" />
                              <span>{t('edit')}</span>
                            </button>

                            <button
                              type="button"
                              className="btn-text-danger"
                              onClick={() =>
                                setOrders((prev) =>
                                  prev.filter((o) => o.id !== order.id)
                                )
                              }
                            >
                              <Trash2 size={14} aria-hidden="true" />
                              <span>{t('deleteOrder')}</span>
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          )}

          {activeTab === 'customers' && (
            <div className="workbench-stack">
              <header className="workbench-header">
                <div>
                  <h1 className="page-heading-serif">
                    {editingCustomerId ? t('editCustomerTitle') : t('customersTitle')}
                  </h1>
                </div>
              </header>

              <section className="sheet-card">
                <form onSubmit={handleSaveCustomer} className="form-grid">
                  <div className="form-field">
                    <label htmlFor="cust-name" className="field-label">
                      {t('customerName')}
                    </label>
                    <input
                      id="cust-name"
                      type="text"
                      className="input-control"
                      value={customerName}
                      onChange={(e) => {
                        manualCustomerFieldsRef.current.name = true;
                        setCustomerName(e.target.value);
                      }}
                      placeholder={t('customerNamePlaceholder')}
                    />
                  </div>

                  <div className="form-field">
                    <label htmlFor="cust-phone" className="field-label">
                      {t('customerPhone')}
                    </label>
                    <input
                      id="cust-phone"
                      type="tel"
                      className="input-control"
                      value={customerPhone}
                      onChange={(e) => {
                        manualCustomerFieldsRef.current.phone = true;
                        setCustomerPhone(e.target.value);
                      }}
                      placeholder={t('customerPhonePlaceholder')}
                    />
                  </div>

                  <div className="form-field full-width">
                    <DictationTextarea
                      id="darzi-customer-dictation"
                      label={t('customerNotes')}
                      value={customerNotes}
                      onChange={handleCustomerNotesChange}
                      placeholder={t('customerNotesPlaceholder')}
                      rows={3}
                      speechLang={speechLang}
                      t={t}
                    />
                  </div>

                  <div className="form-field full-width metrics-box">
                    <div className="metrics-box-header">
                      <div>
                        <span className="field-label" style={{ marginBottom: 0 }}>
                          {t('metricsSectionTitle')}
                        </span>
                        <p className="metrics-hint">{t('metricsHint')}</p>
                      </div>
                      <select
                        aria-label={t('unitLabel')}
                        className="select-control metrics-unit-select"
                        value={customerMetrics.unit}
                        onChange={(e) => {
                          manualCustomerFieldsRef.current.metrics.unit = true;
                          setCustomerMetrics((prev) => ({
                            ...prev,
                            unit: e.target.value,
                          }));
                        }}
                      >
                        <option value="in">{t('unitInches')}</option>
                        <option value="cm">{t('unitCm')}</option>
                      </select>
                    </div>
                    <div className="metrics-mini-grid">
                      {MEASUREMENT_FIELDS.map((field) => (
                        <div key={field.id} className="form-field">
                          <label
                            htmlFor={`cust-meas-${field.id}`}
                            className="field-label-sm"
                          >
                            {t(field.labelKey)} ({customerMetrics.unit})
                          </label>
                          <input
                            id={`cust-meas-${field.id}`}
                            type="text"
                            inputMode="decimal"
                            className="input-control mono-input"
                            value={customerMetrics[field.id]}
                            onChange={(e) => {
                              manualCustomerFieldsRef.current.metrics[field.id] = true;
                              setCustomerMetrics((prev) => ({
                                ...prev,
                                [field.id]: e.target.value,
                              }));
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  {customerError && (
                    <p className="form-error full-width" role="alert">
                      {customerError}
                    </p>
                  )}

                  <div className="button-row full-width">
                    <button type="submit" className="btn-ink">
                      {editingCustomerId ? t('updateCustomer') : t('saveCustomer')}
                    </button>
                    {editingCustomerId && (
                      <button
                        type="button"
                        className="btn-sheet-outline"
                        onClick={resetCustomerForm}
                      >
                        {t('cancel')}
                      </button>
                    )}
                  </div>
                </form>
              </section>

              <section className="deliveries-section">
                <div className="deliveries-header">
                  <h2 className="section-heading-serif">{t('customersTitle')}</h2>
                  <div className="search-inline">
                    <Search size={15} aria-hidden="true" />
                    <input
                      type="search"
                      className="input-control"
                      value={customerSearch}
                      onChange={(e) => setCustomerSearch(e.target.value)}
                      placeholder={t('searchCustomersPlaceholder')}
                    />
                  </div>
                </div>

                {filteredCustomers.length === 0 ? (
                  <p className="empty-state">{t('noCustomersFound')}</p>
                ) : (
                  <div className="cards-list">
                    {filteredCustomers.map((cust) => {
                      const count = orders.filter(
                        (o) => o.customerId === cust.id
                      ).length;

                      return (
                        <article key={cust.id} className="order-card">
                          <div className="order-card-top">
                            <div>
                              <h3 className="order-customer">{cust.name}</h3>
                              {cust.phone && (
                                <p className="mono-date">{cust.phone}</p>
                              )}
                            </div>
                            <span className="count-badge">
                              {count} {t('ordersCount')}
                            </span>
                          </div>

                          {cust.notes && (
                            <p className="order-desc">{cust.notes}</p>
                          )}

                          <div className="order-actions">
                            <button
                              type="button"
                              className="btn-sheet-outline"
                              onClick={() => {
                                setMeasCustomerId(cust.id);
                                setActiveTab('measurements');
                              }}
                            >
                              <Ruler size={14} aria-hidden="true" />
                              <span>{t('viewMeasurements')}</span>
                            </button>

                            <button
                              type="button"
                              className="btn-sheet-outline"
                              onClick={() => {
                                const existingMeas = measurements[cust.id];
                                manualCustomerFieldsRef.current = {
                                  name: true,
                                  phone: true,
                                  metrics: Object.fromEntries(
                                    MEASUREMENT_FIELDS.map((f) => [
                                      f.id,
                                      Boolean(existingMeas?.[f.id]),
                                    ])
                                  ),
                                };
                                setEditingCustomerId(cust.id);
                                setCustomerName(cust.name);
                                setCustomerPhone(cust.phone || '');
                                setCustomerNotes(cust.notes || '');
                                setCustomerMetrics(
                                  existingMeas
                                    ? {
                                        ...EMPTY_METRICS,
                                        unit: existingMeas.unit || 'in',
                                        chest: existingMeas.chest || '',
                                        waist: existingMeas.waist || '',
                                        hip: existingMeas.hip || '',
                                        shoulder: existingMeas.shoulder || '',
                                        sleeve: existingMeas.sleeve || '',
                                        length: existingMeas.length || '',
                                        neck: existingMeas.neck || '',
                                        inseam: existingMeas.inseam || '',
                                      }
                                    : EMPTY_METRICS
                                );
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }}
                            >
                              <Edit3 size={14} aria-hidden="true" />
                              <span>{t('edit')}</span>
                            </button>

                            <button
                              type="button"
                              className="btn-text-danger"
                              onClick={() =>
                                setCustomers((prev) =>
                                  prev.filter((c) => c.id !== cust.id)
                                )
                              }
                            >
                              <Trash2 size={14} aria-hidden="true" />
                              <span>{t('deleteCustomer')}</span>
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          )}

          {activeTab === 'measurements' && (
            <div className="workbench-stack">
              <header className="workbench-header">
                <div>
                  <h1 className="page-heading-serif">{t('measurementsTitle')}</h1>
                </div>
              </header>

              <section className="sheet-card">
                <div className="form-grid">
                  <div className="form-field">
                    <label htmlFor="meas-customer" className="field-label">
                      {t('selectCustomerForMeasurements')}
                    </label>
                    <select
                      id="meas-customer"
                      className="select-control"
                      value={measCustomerId}
                      onChange={(e) => setMeasCustomerId(e.target.value)}
                    >
                      <option value="">{t('chooseCustomerPlaceholder')}</option>
                      {customers.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} {c.phone ? `(${c.phone})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-field">
                    <label htmlFor="meas-unit" className="field-label">
                      {t('unitLabel')}
                    </label>
                    <select
                      id="meas-unit"
                      className="select-control"
                      value={measForm.unit}
                      onChange={(e) =>
                        setMeasForm((prev) => ({ ...prev, unit: e.target.value }))
                      }
                    >
                      <option value="in">{t('unitInches')}</option>
                      <option value="cm">{t('unitCm')}</option>
                    </select>
                  </div>
                </div>

                {!measCustomerId ? (
                  <p className="empty-state">{t('noCustomerSelected')}</p>
                ) : (
                  <form onSubmit={handleSaveMeasurements} className="form-grid meas-grid">
                    {MEASUREMENT_FIELDS.map((field) => (
                      <div key={field.id} className="form-field">
                        <label htmlFor={`meas-${field.id}`} className="field-label">
                          {t(field.labelKey)} ({measForm.unit})
                        </label>
                        <input
                          id={`meas-${field.id}`}
                          type="text"
                          inputMode="decimal"
                          className="input-control mono-input"
                          value={measForm[field.id]}
                          onChange={(e) =>
                            setMeasForm((prev) => ({
                              ...prev,
                              [field.id]: e.target.value,
                            }))
                          }
                        />
                      </div>
                    ))}

                    <div className="form-field full-width">
                      <label htmlFor="meas-notes" className="field-label">
                        {t('measNotes')}
                      </label>
                      <textarea
                        id="meas-notes"
                        className="input-control"
                        rows={3}
                        value={measForm.notes}
                        onChange={(e) =>
                          setMeasForm((prev) => ({ ...prev, notes: e.target.value }))
                        }
                        placeholder={t('measNotesPlaceholder')}
                      />
                    </div>

                    <div className="button-row full-width">
                      <button type="submit" className="btn-ink">
                        {t('saveMeasurements')}
                      </button>
                    </div>
                  </form>
                )}
              </section>
            </div>
          )}
        </div>
      </main>

      <DeliveryLabelModal
        order={labelOrder}
        customer={labelOrder ? customerMap[labelOrder.customerId] : null}
        t={t}
        onClose={() => setLabelOrder(null)}
      />
    </div>
  );
}
