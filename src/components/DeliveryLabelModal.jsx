import { Printer, X } from 'lucide-react';
import { GARMENT_TYPES, ORDER_STATUSES } from '../data/storage';

export default function DeliveryLabelModal({ order, customer, t, onClose }) {
  if (!order) return null;

  const garmentObj = GARMENT_TYPES.find((g) => g.id === order.garmentType);
  const garmentLabel = garmentObj ? t(garmentObj.labelKey) : order.garmentType;

  const statusObj = ORDER_STATUSES.find((s) => s.id === order.status);
  const statusLabel = statusObj ? t(statusObj.labelKey) : order.status;

  const price = Number(order.price) || 0;
  const advance = Number(order.advance) || 0;
  const balance = Math.max(0, price - advance);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={t('deliveryLabel')}>
      <div className="modal-card delivery-label-card">
        <div className="modal-header no-print">
          <h3>{t('deliveryLabel')}</h3>
          <button type="button" className="btn-icon" onClick={onClose} aria-label={t('close')}>
            <X size={18} />
          </button>
        </div>

        <div className="delivery-label-sheet">
          <div className="label-brand">
            <strong>{t('appTitle')}</strong>
            <span>{order.id}</span>
          </div>

          <div className="label-row">
            <span className="label-key">{t('customerName')}:</span>
            <span className="label-val">{customer?.name || '-'}</span>
          </div>

          {customer?.phone && (
            <div className="label-row">
              <span className="label-key">{t('customerPhone')}:</span>
              <span className="label-val">{customer.phone}</span>
            </div>
          )}

          <div className="label-row">
            <span className="label-key">{t('garmentType')}:</span>
            <span className="label-val">
              {(Number(order.quantity) || 1) > 1 ? `${order.quantity} × ` : ''}
              {garmentLabel}
            </span>
          </div>

          <div className="label-row">
            <span className="label-key">{t('itemsCountLabel')}:</span>
            <span className="label-val">{Number(order.quantity) || 1}</span>
          </div>

          <div className="label-row">
            <span className="label-key">{t('dueDate')}:</span>
            <span className="label-val">{order.dueDate || '-'}</span>
          </div>

          <div className="label-row">
            <span className="label-key">{t('orderStatus')}:</span>
            <span className="label-val">{statusLabel}</span>
          </div>

          <div className="label-notes">
            <div className="label-key">{t('orderDescription')}:</div>
            <p>{order.description}</p>
          </div>

          <div className="label-footer">
            <span>
              {balance > 0 ? `${t('balanceDue')}: Rs. ${balance}` : t('paidFull')}
            </span>
          </div>
        </div>

        <div className="modal-actions no-print">
          <button type="button" className="btn-secondary" onClick={onClose}>
            {t('close')}
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={() => window.print()}
          >
            <Printer size={16} aria-hidden="true" />
            <span>{t('printLabel')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
