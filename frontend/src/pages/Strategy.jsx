import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  Check,
  ChevronDown,
  Film,
  Layers,
  Megaphone,
  Plus,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import { api } from '../api';
import { Badge, Button, Card, CardHeader, EmptyState, Field, Input, PageHeader, Pills, StatusBadge } from '../components/ui';
import { fmtDayName, strategyStatusMeta } from '../lib/format';
import { cn } from '../lib/utils';

const FILTERS = [
  { key: 'all', label: 'Semua' },
  { key: 'action', label: 'Perlu keputusan' },
  { key: 'approved', label: 'Siap dibuat' },
  { key: 'published', label: 'Sudah tayang' },
];

const NEEDS_ACTION = new Set(['draft', 'awaiting_approval']);
const READY = new Set(['approved', 'approved_to_publish']);
const PUBLISHED = new Set(['published', 'scheduled', 'publishing']);
const SENSITIVE_RE = /\b(harga|promo|diskon|klaim|kebijakan|garansi)\b/i;

export default function Strategy({
  items = [],
  adaptiveMeta = null,
  loading,
  regenerating,
  onRegenerate,
  onReloadCalendar,
  onNotify,
  onStatusChange,
  onGenerate,
  isGenerating = false,
}) {
  const [filter, setFilter] = useState('all');
  const [expanded, setExpanded] = useState({});
  const [busy, setBusy] = useState(null);

  const [campaigns, setCampaigns] = useState([]);
  const [campaignsLoading, setCampaignsLoading] = useState(false);
  const [showCampaignForm, setShowCampaignForm] = useState(false);
  const [campaignBusyId, setCampaignBusyId] = useState(null);
  const [creatingCampaign, setCreatingCampaign] = useState(false);
  const [campForm, setCampForm] = useState(() => ({
    name: '',
    objective: 'Brand Awareness & Engagement',
    start_date: new Date().toISOString().split('T')[0],
    end_date: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
    message: '',
  }));

  const loadCampaigns = useCallback(async () => {
    setCampaignsLoading(true);
    try {
      const res = await api.getCampaigns();
      setCampaigns(res.items || []);
    } catch {
      /* opsional jika offline */
    } finally {
      setCampaignsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCampaigns();
  }, [loadCampaigns]);

  const handleCreateCampaign = async (e) => {
    e.preventDefault();
    if (!campForm.name.trim()) return;
    setCreatingCampaign(true);
    try {
      await api.createCampaign({
        name: campForm.name.trim(),
        objective: campForm.objective.trim() || 'Engagement',
        start_date: campForm.start_date,
        end_date: campForm.end_date,
        message: campForm.message.trim(),
      });
      onNotify?.('success', 'Kampanye baru berhasil dibuat.');
      setCampForm((prev) => ({ ...prev, name: '', message: '' }));
      setShowCampaignForm(false);
      await loadCampaigns();
    } catch (err) {
      onNotify?.('error', err.message, 'Gagal membuat kampanye');
    } finally {
      setCreatingCampaign(false);
    }
  };

  const handlePlanCampaign = async (camp) => {
    setCampaignBusyId(camp.id);
    try {
      const res = await api.planCampaign(camp.id, 5);
      onNotify?.('success', `${res.created?.length || 0} ide konten kampanye ditambahkan ke kalender.`);
      await Promise.all([loadCampaigns(), onReloadCalendar?.()]);
    } catch (err) {
      onNotify?.('error', err.message, 'Gagal menyusun kalender kampanye');
    } finally {
      setCampaignBusyId(null);
    }
  };

  const handleToggleCampaignStatus = async (camp) => {
    const nextStatus = camp.status === 'active' ? 'completed' : 'active';
    setCampaignBusyId(camp.id);
    try {
      await api.updateCampaign(camp.id, { status: nextStatus });
      onNotify?.('success', `Status kampanye diubah ke ${nextStatus}.`);
      await loadCampaigns();
    } catch (err) {
      onNotify?.('error', err.message, 'Gagal memperbarui status kampanye');
    } finally {
      setCampaignBusyId(null);
    }
  };

  const counts = useMemo(
    () => ({
      all: items.length,
      action: items.filter((item) => NEEDS_ACTION.has(item.status)).length,
      approved: items.filter((item) => READY.has(item.status)).length,
      published: items.filter((item) => PUBLISHED.has(item.status)).length,
    }),
    [items]
  );

  const filtered = useMemo(() => {
    const list = items.filter((item) => {
      if (filter === 'action') return NEEDS_ACTION.has(item.status);
      if (filter === 'approved') return READY.has(item.status);
      if (filter === 'published') return PUBLISHED.has(item.status);
      return true;
    });
    return [...list].sort((a, b) => {
      const byDate = String(a.plan_date).localeCompare(String(b.plan_date));
      if (byDate !== 0) return byDate;
      return String(a.scheduled_slot || '').localeCompare(String(b.scheduled_slot || ''));
    });
  }, [items, filter]);

  const grouped = useMemo(() => {
    const map = new Map();
    filtered.forEach((item) => {
      const key = item.plan_date || 'Tanpa tanggal';
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(item);
    });
    return [...map.entries()];
  }, [filtered]);

  const handleStatus = async (item, status) => {
    setBusy(item.id);
    try {
      await onStatusChange(item.id, status);
    } finally {
      setBusy(null);
    }
  };

  const handleGenerate = async (item) => {
    setBusy(item.id);
    try {
      await onGenerate(item.id);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Kalender strategi konten"
        description="Rencana konten 7 hari yang disusun AI dari profil enterprise Anda. Setujui item yang sesuai agar bisa langsung dibuat."
        actions={
          <Button
            variant="secondary"
            size="sm"
            icon={RefreshCw}
            loading={regenerating}
            onClick={onRegenerate}
          >
            Susun ulang kalender
          </Button>
        }
      />

      <Pills
        ariaLabel="Filter kalender"
        value={filter}
        onChange={setFilter}
        items={FILTERS.map((item) => ({ ...item, count: counts[item.key] }))}
      />

      <Card>
        <CardHeader
          title="Kampanye Terarah"
          description="Kelompokkan strategi konten ke dalam kampanye berjangka dengan tujuan spesifik."
          icon={Megaphone}
          actions={
            <Button
              size="sm"
              variant="secondary"
              icon={Plus}
              onClick={() => setShowCampaignForm((v) => !v)}
            >
              {showCampaignForm ? 'Tutup form' : 'Buat kampanye'}
            </Button>
          }
        />
        {showCampaignForm && (
          <form onSubmit={handleCreateCampaign} className="grid grid-cols-1 gap-3 border-b border-line bg-canvas p-4 sm:grid-cols-2">
            <Field label="Nama Kampanye" htmlFor="camp-name">
              <Input
                id="camp-name"
                value={campForm.name}
                onChange={(e) => setCampForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="Contoh: Promo Akhir Tahun 2026"
                required
              />
            </Field>
            <Field label="Tujuan (Objective)" htmlFor="camp-obj">
              <Input
                id="camp-obj"
                value={campForm.objective}
                onChange={(e) => setCampForm((p) => ({ ...p, objective: e.target.value }))}
                placeholder="Contoh: Leads & Konversi"
                required
              />
            </Field>
            <Field label="Tanggal Mulai" htmlFor="camp-start">
              <Input
                id="camp-start"
                type="date"
                value={campForm.start_date}
                onChange={(e) => setCampForm((p) => ({ ...p, start_date: e.target.value }))}
                required
              />
            </Field>
            <Field label="Tanggal Selesai" htmlFor="camp-end">
              <Input
                id="camp-end"
                type="date"
                value={campForm.end_date}
                onChange={(e) => setCampForm((p) => ({ ...p, end_date: e.target.value }))}
                required
              />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Pesan Utama (opsional)" htmlFor="camp-msg">
                <Input
                  id="camp-msg"
                  value={campForm.message}
                  onChange={(e) => setCampForm((p) => ({ ...p, message: e.target.value }))}
                  placeholder="Fokus pesan atau CTA kampanye"
                />
              </Field>
            </div>
            <div className="flex justify-end sm:col-span-2">
              <Button type="submit" size="sm" loading={creatingCampaign}>Simpan kampanye</Button>
            </div>
          </form>
        )}
        <div className="p-4">
          {campaignsLoading && campaigns.length === 0 ? (
            <p className="text-xs text-ink-muted">Memuat kampanye…</p>
          ) : campaigns.length === 0 ? (
            <p className="text-xs text-ink-muted">
              Belum ada kampanye. Buat kampanye untuk menjadwalkan ide konten otomatis sesuai periode dan tujuan.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {campaigns.map((camp) => (
                <div key={camp.id} className="flex flex-col justify-between gap-2 rounded-xl border border-line bg-canvas p-3">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-ink">{camp.name}</p>
                      <Badge tone={camp.status === 'active' ? 'success' : 'neutral'}>{camp.status}</Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-ink-muted">{camp.objective} · {camp.start_date} s/d {camp.end_date}</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {camp.status !== 'completed' && camp.status !== 'cancelled' && (
                      <Button
                        size="xs"
                        icon={Sparkles}
                        loading={campaignBusyId === camp.id}
                        onClick={() => handlePlanCampaign(camp)}
                      >
                        Buat 5 ide kalender
                      </Button>
                    )}
                    <Button
                      size="xs"
                      variant="secondary"
                      disabled={campaignBusyId === camp.id}
                      onClick={() => handleToggleCampaignStatus(camp)}
                    >
                      {camp.status === 'active' ? 'Selesaikan' : 'Aktifkan'}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>

      {adaptiveMeta?.feedback_insights?.length > 0 && (
        <Card className="border-brand-200 bg-brand-50/40">
          <CardHeader
            title="Adaptasi Strategi Berbasis Analitik"
            description={
              adaptiveMeta.adaptive_summary?.adapted_items
                ? `${adaptiveMeta.adaptive_summary.adapted_items} dari ${adaptiveMeta.adaptive_summary.total_items} item kalender disesuaikan otomatis dari insight performa.`
                : 'Insight performa tersedia untuk mengarahkan penyusunan ulang kalender berikutnya.'
            }
            icon={TrendingUp}
            actions={
              <Button size="xs" variant="secondary" icon={RefreshCw} loading={regenerating} onClick={onRegenerate}>
                Susun Ulang Adaptif
              </Button>
            }
          />
          <div className="grid grid-cols-1 gap-2.5 p-4 md:grid-cols-2">
            {adaptiveMeta.feedback_insights.slice(0, 2).map((ins) => (
              <div key={ins.id} className="rounded-xl border border-brand-200/80 bg-surface p-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-ink">{ins.title}</p>
                  <Badge tone={ins.is_simulated ? 'warning' : 'success'}>
                    {ins.is_simulated ? 'Simulasi' : 'Data Nyata'}
                  </Badge>
                </div>
                {ins.observation && <p className="mt-1 text-ink-muted">{ins.observation}</p>}
                {ins.recommended_action && (
                  <p className="mt-1.5 font-medium text-brand-800">
                    Aksi adaptif: {ins.recommended_action}
                  </p>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="card h-28 animate-pulse" aria-hidden="true" />
          ))}
        </div>
      ) : grouped.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title={items.length === 0 ? 'Kalender belum tersedia' : 'Tidak ada item pada filter ini'}
          description={
            items.length === 0
              ? 'Kalender akan dibuat otomatis dari profil enterprise Anda. Jika belum muncul, coba susun ulang.'
              : 'Pilih filter lain untuk melihat item lainnya.'
          }
          action={
            items.length === 0 ? (
              <Button size="sm" icon={RefreshCw} loading={regenerating} onClick={onRegenerate}>
                Buat kalender
              </Button>
            ) : (
              <Button size="sm" variant="secondary" onClick={() => setFilter('all')}>
                Lihat semua
              </Button>
            )
          }
        />
      ) : (
        <div className="space-y-6">
          {grouped.map(([date, dayItems]) => (
            <section key={date}>
              <div className="mb-2 flex items-center gap-2">
                <h2 className="text-sm font-semibold text-ink">
                  {fmtDayName(date) ? `${fmtDayName(date)}, ` : ''}
                  {date}
                </h2>
                <span className="text-xs text-ink-muted">{dayItems.length} item</span>
              </div>

              <ul className="space-y-2.5">
                {dayItems.map((item) => {
                  const meta = strategyStatusMeta(item.status);
                  const isOpen = Boolean(expanded[item.id]);
                  const itemBusy = busy === item.id;
                  return (
                    <li key={item.id} className="card p-4">
                      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge tone="neutral" className="bg-canvas">
                              {item.scheduled_slot || 'Tanpa jam'}
                            </Badge>
                            <Badge tone={item.format === 'video' ? 'brand' : 'neutral'} className={item.format === 'video' ? '' : 'bg-canvas'}>
                              {item.format === 'video' ? (
                                <><Film className="h-3 w-3" aria-hidden="true" /> Reels</>
                              ) : (
                                <><Layers className="h-3 w-3" aria-hidden="true" /> Carousel</>
                              )}
                            </Badge>
                            {item.content_pillar && <Badge tone="neutral">{item.content_pillar}</Badge>}
                            {item.feedback_insight_id && (
                              <Badge tone="brand">
                                <TrendingUp className="h-3 w-3" aria-hidden="true" /> Adaptasi Analitik
                              </Badge>
                            )}
                            {(SENSITIVE_RE.test(item.topic || '') || SENSITIVE_RE.test(item.content_pillar || '')) && (
                              <Badge tone="warning">
                                <ShieldAlert className="h-3 w-3" aria-hidden="true" /> Wajib Review (HITL)
                              </Badge>
                            )}
                            <StatusBadge meta={meta} dot />
                          </div>

                          <h3 className="mt-2 text-sm font-semibold leading-snug text-ink">{item.topic}</h3>
                          <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                            {item.objective && <><strong className="font-medium text-ink">Tujuan:</strong> {item.objective}</>}
                            {item.objective && item.target_segment && <span className="mx-1.5 text-ink-subtle">·</span>}
                            {item.target_segment && <><strong className="font-medium text-ink">Target:</strong> {item.target_segment}</>}
                          </p>

                          {item.rationale && (
                            <>
                              <button
                                type="button"
                                onClick={() => setExpanded((prev) => ({ ...prev, [item.id]: !prev[item.id] }))}
                                aria-expanded={isOpen}
                                className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-brand-700 hover:underline"
                              >
                                <ChevronDown className={cn('h-3 w-3 transition-transform', isOpen && 'rotate-180')} aria-hidden="true" />
                                {isOpen ? 'Sembunyikan alasan' : 'Kenapa topik ini?'}
                              </button>
                              {isOpen && <p className="mt-1 text-xs italic leading-relaxed text-ink-muted">{item.rationale}</p>}
                            </>
                          )}

                          {item.last_error && (
                            <p className="mt-1.5 text-[11px] leading-snug text-danger-600">{item.last_error}</p>
                          )}
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-1.5 lg:pl-4">
                          {NEEDS_ACTION.has(item.status) && (
                            <>
                              <Button
                                size="sm"
                                variant="success"
                                icon={Check}
                                loading={itemBusy}
                                onClick={() => handleStatus(item, 'approved')}
                              >
                                Setujui
                              </Button>
                              <Button
                                size="sm"
                                variant="secondary"
                                icon={X}
                                disabled={itemBusy}
                                onClick={() => handleStatus(item, 'rejected')}
                              >
                                Tolak
                              </Button>
                            </>
                          )}

                          {READY.has(item.status) && (
                            <Button
                              size="sm"
                              icon={Sparkles}
                              loading={itemBusy}
                              disabled={isGenerating || itemBusy}
                              title={isGenerating ? 'AI sedang memproses generasi lain' : undefined}
                              onClick={() => handleGenerate(item)}
                            >
                              Buat konten ini
                            </Button>
                          )}

                          {item.status === 'generation_failed' && (
                            <Button
                              size="sm"
                              variant="secondary"
                              icon={Sparkles}
                              loading={itemBusy}
                              onClick={() => handleStatus(item, 'approved')}
                            >
                              Coba lagi
                            </Button>
                          )}

                          {item.status === 'rejected' && (

                            <Button size="sm" variant="secondary" icon={RefreshCw} loading={itemBusy} onClick={() => handleStatus(item, 'draft')}>

                              Pulihkan ke draf

                            </Button>

                          )}


                          {!NEEDS_ACTION.has(item.status) && !READY.has(item.status) && item.status !== 'generation_failed' && item.status !== 'rejected' && (
                            <span className="text-xs text-ink-subtle">Tidak ada aksi tersedia</span>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}

      <Card className="p-4">
        <p className="text-xs leading-relaxed text-ink-muted">
          <strong className="text-ink">Catatan:</strong> kalender hanya mengusulkan tanggal dan jam tayang. Posting
          otomatis hanya berjalan bila penjadwal di backend diaktifkan. Item yang ditolak tidak akan dibuat.
        </p>
      </Card>
    </div>
  );
}
