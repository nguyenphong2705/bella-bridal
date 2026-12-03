'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Phone,
  Search,
  Sparkles,
  User,
  XCircle,
} from 'lucide-react';
import { apiClient } from '@/lib/api';
import { formatVnPhone } from '@/lib/format';
import { useSite } from '@/contexts/SiteContext';

interface LookupAppointment {
  id: number;
  booking_code: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  appointment_date: string;
  time_slot: string;
  service_id: number | null;
  dress_id: number | null;
  service_name: string | null;
  dress_name: string | null;
  dress_slug: string | null;
  notes: string | null;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  created_at: string;
}

const STATUS_CONFIG: Record<
  LookupAppointment['status'],
  { label: string; badgeClass: string; icon: typeof Clock }
> = {
  pending: {
    label: 'Chờ xác nhận',
    badgeClass: 'border-amber-200 bg-amber-50 text-amber-700',
    icon: Clock,
  },
  confirmed: {
    label: 'Đã xác nhận',
    badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    icon: CheckCircle2,
  },
  completed: {
    label: 'Đã hoàn thành',
    badgeClass: 'border-plum/30 bg-soft-lavender text-plum',
    icon: Sparkles,
  },
  cancelled: {
    label: 'Đã hủy',
    badgeClass: 'border-rose-200 bg-rose-50 text-rose-700',
    icon: XCircle,
  },
};

function formatDisplayDate(dateStr: string) {
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function LookupContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('code') || searchParams.get('q') || '';
  const { settings } = useSite();

  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<LookupAppointment[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState('');

  const performLookup = useCallback(async (searchValue: string) => {
    const trimmed = searchValue.trim();
    if (!trimmed || trimmed.length < 4) {
      setError('Vui lòng nhập mã đặt lịch (VD: BB-20261204-XXXX) hoặc số điện thoại.');
      return;
    }

    setError('');
    setLoading(true);
    setSearched(true);

    try {
      const res = await apiClient.get<{ data: LookupAppointment[] }>('/appointments/lookup', {
        params: { q: trimmed },
      });
      setResults(res.data.data || []);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Không thể tra cứu lịch hẹn lúc này. Vui lòng thử lại sau.';
      setError(msg);
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialQuery.trim().length >= 4) {
      performLookup(initialQuery);
    }
  }, [initialQuery, performLookup]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    performLookup(query);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose-gold-dark">
          Appointment Lookup
        </p>
        <h1 className="mt-2 font-serif text-4xl font-semibold text-charcoal sm:text-5xl">
          Tra Cứu Lịch Thử Váy Cưới
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm text-muted">
          Nhập mã đặt lịch (ví dụ <span className="font-medium text-charcoal">BB-20261204-XXXX</span>) hoặc số điện
          thoại đã đăng ký để kiểm tra thông tin và trạng thái lịch hẹn của bạn tại BellaBridal.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-8 rounded-3xl border border-blush-pink/70 bg-white p-6 shadow-card sm:p-8"
      >
        <label htmlFor="lookup-query" className="block text-sm font-medium text-charcoal">
          Mã đặt lịch hoặc Số điện thoại
        </label>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              id="lookup-query"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="VD: BB-20261204-AB12 hoặc 0901 234 567"
              className="luxury-input pl-10"
            />
          </div>
          <button type="submit" disabled={loading} className="btn-primary shrink-0 px-7">
            <Search className="h-4 w-4" />
            <span>{loading ? 'Đang tra cứu...' : 'Tra cứu lịch hẹn'}</span>
          </button>
        </div>

        {error && (
          <p className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
            {error}
          </p>
        )}
      </form>

      {searched && !loading && !error && results.length === 0 && (
        <div className="mt-8 rounded-3xl border border-blush-pink/60 bg-white p-8 text-center shadow-card">
          <Calendar className="mx-auto h-10 w-10 text-rose-gold" />
          <h2 className="mt-3 font-serif text-2xl font-semibold text-charcoal">
            Không tìm thấy lịch hẹn phù hợp
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Vui lòng kiểm tra lại mã đặt lịch hoặc số điện thoại. Nếu bạn chưa có lịch hẹn, hãy đặt lịch thử váy mới
            cùng Stylist của BellaBridal.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/dat-lich" className="btn-primary">
              <Calendar className="h-4 w-4" />
              <span>Đặt lịch thử váy ngay</span>
            </Link>
            <Link href="/lien-he" className="btn-outline">
              Liên hệ hỗ trợ
            </Link>
          </div>
        </div>
      )}

      {results.length > 0 && (
        <div className="mt-8 space-y-5">
          <div className="flex items-center justify-between px-1">
            <p className="text-sm text-muted">
              Tìm thấy <span className="font-semibold text-charcoal">{results.length}</span> lịch hẹn
            </p>
            <Link href="/dat-lich" className="text-sm font-medium text-rose-gold-dark hover:underline">
              + Đặt thêm lịch mới
            </Link>
          </div>

          {results.map((item) => {
            const statusCfg = STATUS_CONFIG[item.status] || STATUS_CONFIG.pending;
            const StatusIcon = statusCfg.icon;
            return (
              <div
                key={item.id}
                className="overflow-hidden rounded-3xl border border-blush-pink/70 bg-white p-6 shadow-card sm:p-7"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-blush-pink/40 pb-4">
                  <div>
                    <span className="text-xs uppercase tracking-wider text-muted">Mã đặt lịch</span>
                    <p className="font-serif text-2xl font-semibold text-plum">{item.booking_code}</p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold ${statusCfg.badgeClass}`}
                  >
                    <StatusIcon className="h-3.5 w-3.5" />
                    {statusCfg.label}
                  </span>
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div className="flex items-start gap-3">
                    <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-rose-gold-dark" />
                    <div>
                      <p className="text-xs text-muted">Ngày & Khung giờ thử váy</p>
                      <p className="text-sm font-semibold text-charcoal">
                        {formatDisplayDate(item.appointment_date)} — {item.time_slot}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <User className="mt-0.5 h-4 w-4 shrink-0 text-rose-gold-dark" />
                    <div>
                      <p className="text-xs text-muted">Khách hàng</p>
                      <p className="text-sm font-semibold text-charcoal">{item.customer_name}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Phone className="mt-0.5 h-4 w-4 shrink-0 text-rose-gold-dark" />
                    <div>
                      <p className="text-xs text-muted">Số điện thoại</p>
                      <p className="text-sm font-medium text-charcoal">{formatVnPhone(item.customer_phone)}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-rose-gold-dark" />
                    <div>
                      <p className="text-xs text-muted">Dịch vụ / Mẫu váy quan tâm</p>
                      <p className="text-sm font-medium text-charcoal">
                        {item.service_name || 'Tư vấn & Thử váy cưới'}
                      </p>
                      {item.dress_name && (
                        <p className="mt-0.5 text-xs text-rose-gold-dark">
                          Váy:{' '}
                          {item.dress_slug ? (
                            <Link href={`/bo-suu-tap/${item.dress_slug}`} className="underline hover:text-plum">
                              {item.dress_name}
                            </Link>
                          ) : (
                            item.dress_name
                          )}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {item.notes && (
                  <div className="mt-4 flex items-start gap-2.5 rounded-2xl bg-cream/70 px-4 py-3 text-sm text-charcoal/85">
                    <FileText className="mt-0.5 h-4 w-4 shrink-0 text-rose-gold-dark" />
                    <p>
                      <span className="font-medium">Ghi chú: </span>
                      {item.notes}
                    </p>
                  </div>
                )}

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-blush-pink/40 pt-4 text-xs text-muted">
                  <span>
                    Cần thay đổi lịch hẹn? Liên hệ hotline{' '}
                    <span className="font-semibold text-charcoal">{formatVnPhone(settings.hotline)}</span>
                  </span>
                  <Link href="/dat-lich" className="font-medium text-plum hover:underline">
                    Đặt lịch hẹn khác →
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function AppointmentLookupPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-muted">
          Đang tải trang tra cứu lịch thử váy...
        </div>
      }
    >
      <LookupContent />
    </Suspense>
  );
}
