import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Inbox,
  Info,
  Loader2,
  Search,
  X,
} from 'lucide-react';

/* ------------------------------- button ------------------------------- */

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  icon: Icon,
  iconRight: IconRight,
  loading = false,
  className = '',
  onClick,
  disabled,
  type = 'button',
  ...rest
}) {
  const [ripples, setRipples] = useState([]);
  const reduced = useReducedMotion();

  const handleClick = (event) => {
    if (!reduced && !disabled && !loading) {
      const rect = event.currentTarget.getBoundingClientRect();
      const id = Date.now() + Math.random();
      setRipples((current) => [
        ...current,
        { id, x: event.clientX - rect.left, y: event.clientY - rect.top },
      ]);
      window.setTimeout(
        () => setRipples((current) => current.filter((ripple) => ripple.id !== id)),
        620
      );
    }
    onClick?.(event);
  };

  return (
    <motion.button
      type={type}
      className={`btn btn-${variant} btn-${size} ${className}`}
      onClick={handleClick}
      disabled={disabled || loading}
      whileHover={reduced ? undefined : { y: -1 }}
      whileTap={reduced ? undefined : { scale: 0.975 }}
      transition={{ type: 'spring', stiffness: 420, damping: 28 }}
      {...rest}
    >
      {loading ? <Loader2 size={16} className="spin" /> : Icon ? <Icon size={16} /> : null}
      {children ? <span>{children}</span> : null}
      {IconRight ? <IconRight size={16} /> : null}
      {ripples.map((ripple) => (
        <span
          key={ripple.id}
          className="btn-ripple"
          style={{ left: ripple.x, top: ripple.y }}
        />
      ))}
    </motion.button>
  );
}

export function IconButton({ label, icon: Icon, size = 18, className = '', ...rest }) {
  const reduced = useReducedMotion();
  return (
    <motion.button
      type="button"
      aria-label={label}
      title={label}
      className={`icon-btn ${className}`}
      whileTap={reduced ? undefined : { scale: 0.92 }}
      {...rest}
    >
      <Icon size={size} />
    </motion.button>
  );
}

/* -------------------------------- fields ------------------------------ */

export function Field({
  label,
  error,
  hint,
  textarea = false,
  select = false,
  options = [],
  className = '',
  value,
  onChange,
  rows = 4,
  ...rest
}) {
  const id = useId();
  const filled = value !== undefined && value !== null && String(value).length > 0;

  return (
    <motion.div
      className={`field ${error ? 'has-error' : ''} ${className}`}
      animate={error ? { x: [0, -5, 5, -3, 3, 0] } : { x: 0 }}
      transition={{ duration: 0.34 }}
    >
      <div className={`field-control ${select ? 'is-select' : ''}`} data-filled={filled}>
        {textarea ? (
          <textarea
            id={id}
            placeholder=" "
            rows={rows}
            value={value}
            onChange={onChange}
            {...rest}
          />
        ) : select ? (
          <select id={id} value={value} onChange={onChange} {...rest}>
            <option value="" disabled hidden />
            {options.map((option) => {
              const item =
                typeof option === 'string' ? { value: option, label: option } : option;
              return (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              );
            })}
          </select>
        ) : (
          <input id={id} placeholder=" " value={value} onChange={onChange} {...rest} />
        )}
        <label htmlFor={id}>{label}</label>
        <span className="field-line" />
        {select ? <ChevronRight size={15} className="field-chevron" /> : null}
      </div>
      {error ? (
        <span className="field-error">{error}</span>
      ) : hint ? (
        <span className="field-hint">{hint}</span>
      ) : null}
    </motion.div>
  );
}

export function SearchField({ value, onChange, placeholder = 'Search…', className = '' }) {
  return (
    <div className={`search-field ${className}`}>
      <Search size={16} />
      <input
        type="search"
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
      {value ? (
        <button type="button" onClick={() => onChange('')} aria-label="Clear search">
          <X size={14} />
        </button>
      ) : null}
    </div>
  );
}

/* -------------------------------- badges ------------------------------ */

export const STATUS_META = {
  pending: { label: 'Pending', tone: 'gold' },
  in_progress: { label: 'In progress', tone: 'terracotta' },
  resolved: { label: 'Resolved', tone: 'green' },
  rejected: { label: 'Rejected', tone: 'brick' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
  vacated: { label: 'Vacated', tone: 'neutral' },
  transferred: { label: 'Transferred', tone: 'neutral' },
  active: { label: 'Active', tone: 'green' },
  approved: { label: 'Approved', tone: 'green' },
  available: { label: 'Available', tone: 'green' },
  full: { label: 'Full', tone: 'brick' },
  maintenance: { label: 'Maintenance', tone: 'terracotta' },
  low: { label: 'Low', tone: 'neutral' },
  medium: { label: 'Medium', tone: 'gold' },
  high: { label: 'High', tone: 'terracotta' },
  urgent: { label: 'Urgent', tone: 'brick' },
  student: { label: 'Student', tone: 'neutral' },
  warden: { label: 'Warden', tone: 'green' },
  admin: { label: 'Admin', tone: 'gold' },
};

export function Badge({ status, tone, children, dot = true, className = '' }) {
  const meta = status ? STATUS_META[status] || { label: status, tone: 'neutral' } : null;
  const resolvedTone = tone || meta?.tone || 'neutral';
  const label = children || meta?.label || status;

  return (
    <motion.span
      layout
      className={`badge badge-${resolvedTone} ${className}`}
      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
    >
      {dot ? <span className="badge-dot" /> : null}
      {label}
    </motion.span>
  );
}

export function Avatar({ name = '', size = 36, className = '' }) {
  const tones = ['green', 'terracotta', 'gold', 'olive', 'brick'];
  const tone =
    tones[
      name
        .split('')
        .reduce((sum, char) => sum + char.charCodeAt(0), 0) % tones.length
    ];
  const label = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  return (
    <span
      className={`avatar avatar-${tone} ${className}`}
      style={{ width: size, height: size, fontSize: Math.max(size * 0.34, 11) }}
      aria-hidden="true"
    >
      {label || '?'}
    </span>
  );
}

/* -------------------------------- cards ------------------------------- */

export function Card({ children, className = '', hover = false, ...rest }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={`card ${hover ? 'card-hover' : ''} ${className}`}
      whileHover={hover && !reduced ? { y: -3 } : undefined}
      transition={{ type: 'spring', stiffness: 300, damping: 26 }}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

export function SectionHeader({ title, description, action, icon: Icon }) {
  return (
    <div className="section-header">
      <div className="section-header-text">
        {Icon ? (
          <span className="section-icon">
            <Icon size={16} />
          </span>
        ) : null}
        <div>
          <h3>{title}</h3>
          {description ? <p>{description}</p> : null}
        </div>
      </div>
      {action ? <div className="section-action">{action}</div> : null}
    </div>
  );
}

/* ------------------------------ count up ------------------------------ */

function useCountUp(target, duration = 850, decimals = 0) {
  const reduced = useReducedMotion();
  const [value, setValue] = useState(reduced ? target : 0);

  useEffect(() => {
    if (reduced) {
      setValue(target);
      return undefined;
    }
    let frame;
    const start = performance.now();
    const tick = (time) => {
      const progress = Math.min(Math.max((time - start) / duration, 0), 1);
      const eased = 1 - (1 - progress) ** 3;
      const next = target * eased;
      setValue(decimals ? Math.round(next * 10 ** decimals) / 10 ** decimals : Math.round(next));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration, decimals, reduced]);

  return value;
}

export function StatCard({
  label,
  value = 0,
  suffix = '',
  icon: Icon,
  tone = 'green',
  hint,
  decimals = 0,
  className = '',
}) {
  const display = useCountUp(value, 850, decimals);
  const reduced = useReducedMotion();

  return (
    <motion.div
      className={`stat-card tone-${tone} ${className}`}
      initial={reduced ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="stat-top">
        <span className="stat-label">{label}</span>
        {Icon ? (
          <span className="stat-icon">
            <Icon size={17} />
          </span>
        ) : null}
      </div>
      <div className="stat-value">
        {display.toLocaleString('en-IN', {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        })}
        {suffix ? <span className="stat-suffix">{suffix}</span> : null}
      </div>
      {hint ? <div className="stat-hint">{hint}</div> : null}
    </motion.div>
  );
}

/* ------------------------------- header ------------------------------- */

export function PageHeader({ eyebrow, title, description, actions }) {
  const reduced = useReducedMotion();
  return (
    <motion.header
      className="page-header"
      initial={reduced ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
    >
      {eyebrow ? <div className="eyebrow">{eyebrow}</div> : null}
      <div className="page-header-row">
        <div>
          <h1>{title}</h1>
          {description ? <p>{description}</p> : null}
        </div>
        {actions ? <div className="page-actions">{actions}</div> : null}
      </div>
    </motion.header>
  );
}

/* -------------------------------- tabs -------------------------------- */

export function Tabs({ items, value, onChange, id }) {
  const fallbackId = useId();
  const layoutId = `tab-pill-${id || fallbackId}`;
  return (
    <div className="tabs" role="tablist">
      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            className={`tab ${active ? 'is-active' : ''}`}
            onClick={() => onChange(item.id)}
          >
            {active ? (
              <motion.span
                layoutId={layoutId}
                className="tab-pill"
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              />
            ) : null}
            <span className="tab-label">{item.label}</span>
            {item.count !== undefined ? <span className="tab-count">{item.count}</span> : null}
          </button>
        );
      })}
    </div>
  );
}

export function Segmented({ options, value, onChange, id }) {
  const fallbackId = useId();
  const layoutId = `segmented-pill-${id || fallbackId}`;
  return (
    <div className="segmented">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            className={`segmented-item ${active ? 'is-active' : ''}`}
            onClick={() => onChange(option.value)}
          >
            {active ? (
              <motion.span
                layoutId={layoutId}
                className="segmented-pill"
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              />
            ) : null}
            {option.icon ? <option.icon size={14} /> : null}
            <span>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ------------------------------- modal -------------------------------- */

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
}) {
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', onKeyDown);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  return createPortal(
    <AnimatePresence>
      {open ? (
        <motion.div
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClose?.();
          }}
        >
          <motion.div
            className={`modal modal-${size}`}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 30, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.99 }}
            transition={{ type: 'spring', stiffness: 320, damping: 30 }}
          >
            <div className="modal-head">
              <div>
                <h2>{title}</h2>
                {description ? <p>{description}</p> : null}
              </div>
              <IconButton label="Close dialog" icon={X} onClick={onClose} />
            </div>
            <div className="modal-body">{children}</div>
            {footer ? <div className="modal-foot">{footer}</div> : null}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  tone = 'danger',
  loading = false,
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant={tone} onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="confirm-visual">
        <AlertCircle size={22} />
        <span>This action updates the live demo data in your browser.</span>
      </div>
    </Modal>
  );
}

/* -------------------------------- toast ------------------------------- */

const ToastContext = createContext(null);

const TOAST_ICONS = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timers = useRef(new Map());

  const remove = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
    const timer = timers.current.get(id);
    if (timer) window.clearTimeout(timer);
    timers.current.delete(id);
  }, []);

  const push = useCallback(
    ({ type = 'success', title, message }) => {
      const id = Date.now() + Math.random();
      setToasts((current) => [...current, { id, type, title, message }]);
      const timer = window.setTimeout(() => remove(id), 4200);
      timers.current.set(id, timer);
      return id;
    },
    [remove]
  );

  useEffect(
    () => () => {
      timers.current.forEach((timer) => window.clearTimeout(timer));
    },
    []
  );

  const value = {
    push,
    success: (title, message) => push({ type: 'success', title, message }),
    error: (title, message) => push({ type: 'error', title, message }),
    info: (title, message) => push({ type: 'info', title, message }),
  };

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-stack" aria-live="polite">
        <AnimatePresence mode="popLayout">
          {toasts.map((toast) => {
            const Icon = TOAST_ICONS[toast.type] || Info;
            return (
              <motion.div
                key={toast.id}
                layout
                className={`toast toast-${toast.type}`}
                initial={{ opacity: 0, x: 40, scale: 0.97 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: 24, scale: 0.98 }}
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              >
                <span className="toast-icon">
                  <Icon size={17} />
                </span>
                <div className="toast-text">
                  <strong>{toast.title}</strong>
                  {toast.message ? <span>{toast.message}</span> : null}
                </div>
                <button
                  type="button"
                  className="toast-close"
                  onClick={() => remove(toast.id)}
                  aria-label="Dismiss notification"
                >
                  <X size={14} />
                </button>
                <span className="toast-progress" />
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside ToastProvider');
  return context;
}

/* -------------------------------- table ------------------------------- */

export function DataTable({
  columns,
  rows,
  rowKey = 'id',
  onRowClick,
  emptyTitle = 'Nothing here yet',
  emptyDescription = 'Try changing the filters or come back later.',
  emptyIcon = Inbox,
  emptyAction,
  loading = false,
  footer,
}) {
  const reduced = useReducedMotion();

  if (loading) return <SkeletonTable columns={columns.length} />;

  if (!rows.length) {
    return (
      <EmptyState
        icon={emptyIcon}
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
      />
    );
  }

  return (
    <div className="table-shell">
      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  style={{ width: column.width, textAlign: column.align || 'left' }}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <motion.tbody
            initial={reduced ? false : 'hidden'}
            animate="show"
            variants={{
              hidden: {},
              show: { transition: { staggerChildren: 0.045 } },
            }}
          >
            {rows.map((row, index) => (
              <motion.tr
                key={row[rowKey] ?? index}
                className={onRowClick ? 'is-clickable' : ''}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                variants={{
                  hidden: { opacity: 0, y: 8 },
                  show: { opacity: 1, y: 0 },
                }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              >
                {columns.map((column) => (
                  <td
                    key={column.key}
                    style={{ textAlign: column.align || 'left' }}
                    className={column.className || ''}
                  >
                    {column.render ? column.render(row) : row[column.key]}
                  </td>
                ))}
              </motion.tr>
            ))}
          </motion.tbody>
        </table>
      </div>
      {footer ? <div className="table-footer">{footer}</div> : null}
    </div>
  );
}

export function Pagination({ page, pages, total, limit, onChange }) {
  if (total === 0) return null;
  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);

  return (
    <div className="pagination">
      <span className="pagination-label">
        Showing <strong>{from}</strong>–<strong>{to}</strong> of <strong>{total}</strong>
      </span>
      <div className="pagination-controls">
        <button
          type="button"
          onClick={() => onChange(page - 1)}
          disabled={page <= 1}
          aria-label="Previous page"
        >
          <ChevronLeft size={15} />
        </button>
        <span className="pagination-page">
          {page} / {pages}
        </span>
        <button
          type="button"
          onClick={() => onChange(page + 1)}
          disabled={page >= pages}
          aria-label="Next page"
        >
          <ChevronRight size={15} />
        </button>
      </div>
    </div>
  );
}

/* ------------------------------ empty/skeleton ------------------------ */

export function EmptyState({ icon: Icon = Inbox, title, description, action }) {
  const reduced = useReducedMotion();
  return (
    <div className="empty-state">
      <motion.span
        className="empty-icon"
        animate={reduced ? undefined : { y: [0, -6, 0] }}
        transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
      >
        <Icon size={24} />
      </motion.span>
      <h3>{title}</h3>
      {description ? <p>{description}</p> : null}
      {action ? <div className="empty-action">{action}</div> : null}
    </div>
  );
}

export function Skeleton({ className = '', style }) {
  return <span className={`skeleton ${className}`} style={style} />;
}

export function SkeletonTable({ columns = 5, rows = 5 }) {
  return (
    <div className="table-shell">
      <div className="table-scroll">
        <table className="data-table skeleton-table">
          <thead>
            <tr>
              {Array.from({ length: columns }).map((_, index) => (
                <th key={index}>
                  <Skeleton style={{ width: '60%' }} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rows }).map((_, rowIndex) => (
              <tr key={rowIndex}>
                {Array.from({ length: columns }).map((_, cellIndex) => (
                  <td key={cellIndex}>
                    <Skeleton style={{ width: `${45 + ((rowIndex + cellIndex) % 4) * 12}%` }} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ProgressBar({ value = 0, tone = 'green', label }) {
  const reduced = useReducedMotion();
  return (
    <div className="progress-block">
      {label ? (
        <div className="progress-label">
          <span>{label}</span>
          <strong>{value}%</strong>
        </div>
      ) : null}
      <div className="progress-track">
        <motion.span
          className={`progress-fill tone-${tone}`}
          initial={reduced ? false : { width: 0 }}
          animate={{ width: `${Math.min(Math.max(value, 0), 100)}%` }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>
    </div>
  );
}

export function CheckMark({ show = false, size = 18 }) {
  return (
    <AnimatePresence>
      {show ? (
        <motion.span
          className="check-mark"
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 420, damping: 22 }}
        >
          <Check size={size} />
        </motion.span>
      ) : null}
    </AnimatePresence>
  );
}
