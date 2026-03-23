import { useState, useMemo } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import { enrichStrassenschaeden } from '@/lib/enrich';
import type { EnrichedStrassenschaeden } from '@/types/enriched';
import { APP_IDS } from '@/types/app';
import { LivingAppsService, createRecordUrl } from '@/services/livingAppsService';
import { formatDate } from '@/lib/formatters';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { StatCard } from '@/components/StatCard';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { StrassenschaedenDialog } from '@/components/dialogs/StrassenschaedenDialog';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import {
  IconAlertCircle,
  IconPlus,
  IconPencil,
  IconTrash,
  IconMapPin,
  IconAlertTriangle,
  IconShieldCheck,
  IconFlame,
  IconRoad,
  IconSearch,
  IconX,
} from '@tabler/icons-react';

const SEVERITY_ORDER = ['kritisch', 'hoch', 'mittel', 'gering'];

const SEVERITY_CONFIG: Record<string, { label: string; color: string; bg: string; border: string; icon: React.ReactNode }> = {
  kritisch: {
    label: 'Kritisch',
    color: 'text-red-700',
    bg: 'bg-red-50',
    border: 'border-red-200',
    icon: <IconFlame size={16} className="text-red-600 shrink-0" />,
  },
  hoch: {
    label: 'Hoch',
    color: 'text-orange-700',
    bg: 'bg-orange-50',
    border: 'border-orange-200',
    icon: <IconAlertTriangle size={16} className="text-orange-600 shrink-0" />,
  },
  mittel: {
    label: 'Mittel',
    color: 'text-yellow-700',
    bg: 'bg-yellow-50',
    border: 'border-yellow-200',
    icon: <IconAlertCircle size={16} className="text-yellow-600 shrink-0" />,
  },
  gering: {
    label: 'Gering',
    color: 'text-green-700',
    bg: 'bg-green-50',
    border: 'border-green-200',
    icon: <IconShieldCheck size={16} className="text-green-600 shrink-0" />,
  },
};

export default function DashboardOverview() {
  const {
    strassenschaeden,
    schadenskategorien,
    schadenskategorienMap,
    loading,
    error,
    fetchAll,
  } = useDashboardData();

  const enrichedStrassenschaeden = enrichStrassenschaeden(strassenschaeden, { schadenskategorienMap });

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editRecord, setEditRecord] = useState<EnrichedStrassenschaeden | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EnrichedStrassenschaeden | null>(null);
  const [filterKategorie, setFilterKategorie] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredItems = useMemo(() => {
    return enrichedStrassenschaeden.filter(item => {
      if (filterKategorie !== 'all' && item.fields.schadenskategorie) {
        const catId = item.fields.schadenskategorie.split('/').pop();
        if (catId !== filterKategorie) return false;
      } else if (filterKategorie !== 'all' && !item.fields.schadenskategorie) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const haystack = [
          item.fields.strassenname,
          item.fields.hausnummer,
          item.fields.stadt,
          item.fields.postleitzahl,
          item.schadenskategorieName,
          item.fields.schadensbeschreibung,
        ].filter(Boolean).join(' ').toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [enrichedStrassenschaeden, filterKategorie, searchQuery]);

  const grouped = useMemo(() => {
    const groups: Record<string, EnrichedStrassenschaeden[]> = {};
    SEVERITY_ORDER.forEach(s => { groups[s] = []; });
    groups['unbekannt'] = [];
    filteredItems.forEach(item => {
      const key = item.fields.schweregrad?.key ?? 'unbekannt';
      if (groups[key]) groups[key].push(item);
      else groups['unbekannt'].push(item);
    });
    return groups;
  }, [filteredItems]);

  const totalCount = enrichedStrassenschaeden.length;
  const kritischCount = enrichedStrassenschaeden.filter(i => i.fields.schweregrad?.key === 'kritisch').length;
  const hochCount = enrichedStrassenschaeden.filter(i => i.fields.schweregrad?.key === 'hoch').length;
  const ohneKategorieCount = enrichedStrassenschaeden.filter(i => !i.schadenskategorieName).length;

  const handleCreate = async (fields: EnrichedStrassenschaeden['fields']) => {
    await LivingAppsService.createStrassenschaedenEntry(fields);
    fetchAll();
  };

  const handleEdit = async (fields: EnrichedStrassenschaeden['fields']) => {
    if (!editRecord) return;
    await LivingAppsService.updateStrassenschaedenEntry(editRecord.record_id, fields);
    fetchAll();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await LivingAppsService.deleteStrassenschaedenEntry(deleteTarget.record_id);
    setDeleteTarget(null);
    fetchAll();
  };

  const openEdit = (item: EnrichedStrassenschaeden) => {
    setEditRecord(item);
    setDialogOpen(true);
  };

  const openCreate = () => {
    setEditRecord(null);
    setDialogOpen(true);
  };

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  const defaultValuesForDialog = editRecord
    ? {
        ...editRecord.fields,
        schadenskategorie: editRecord.fields.schadenskategorie
          ? createRecordUrl(APP_IDS.SCHADENSKATEGORIEN, editRecord.fields.schadenskategorie.split('/').pop()!)
          : undefined,
      }
    : undefined;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Schadensmeldungen</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Übersicht aller gemeldeten Straßenschäden nach Schweregrad
          </p>
        </div>
        <Button onClick={openCreate} className="shrink-0 w-full sm:w-auto">
          <IconPlus size={16} className="shrink-0" />
          Schaden melden
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="Gesamt"
          value={String(totalCount)}
          description="Schadensmeldungen"
          icon={<IconRoad size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Kritisch"
          value={String(kritischCount)}
          description="Sofortmaßnahmen nötig"
          icon={<IconFlame size={18} className="text-red-500" />}
        />
        <StatCard
          title="Hoch"
          value={String(hochCount)}
          description="Dringende Meldungen"
          icon={<IconAlertTriangle size={18} className="text-orange-500" />}
        />
        <StatCard
          title="Unkategorisiert"
          value={String(ohneKategorieCount)}
          description="Ohne Kategorie"
          icon={<IconAlertCircle size={18} className="text-muted-foreground" />}
        />
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1 min-w-0">
          <IconSearch size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground shrink-0" />
          <input
            type="text"
            placeholder="Straße, Stadt, Beschreibung ..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-9 py-2 text-sm border border-border rounded-xl bg-background focus:outline-none focus:ring-2 focus:ring-ring"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
            >
              <IconX size={14} />
            </button>
          )}
        </div>
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => setFilterKategorie('all')}
            className={`px-3 py-2 text-sm rounded-xl border transition-colors shrink-0 ${
              filterKategorie === 'all'
                ? 'bg-primary text-primary-foreground border-primary'
                : 'bg-background border-border text-muted-foreground hover:text-foreground hover:border-foreground/30'
            }`}
          >
            Alle Kategorien
          </button>
          {schadenskategorien.map(kat => (
            <button
              key={kat.record_id}
              onClick={() => setFilterKategorie(filterKategorie === kat.record_id ? 'all' : kat.record_id)}
              className={`px-3 py-2 text-sm rounded-xl border transition-colors shrink-0 ${
                filterKategorie === kat.record_id
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-background border-border text-muted-foreground hover:text-foreground hover:border-foreground/30'
              }`}
            >
              {kat.fields.kategorie_name ?? 'Unbenannt'}
            </button>
          ))}
        </div>
      </div>

      {/* Kanban Board by Severity */}
      {filteredItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 gap-4 text-center">
          <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center">
            <IconRoad size={32} stroke={1.5} className="text-muted-foreground" />
          </div>
          <div>
            <p className="font-semibold text-foreground">Keine Meldungen gefunden</p>
            <p className="text-sm text-muted-foreground mt-1">
              {searchQuery || filterKategorie !== 'all'
                ? 'Versuchen Sie andere Filterkriterien.'
                : 'Noch keine Schadensmeldungen vorhanden.'}
            </p>
          </div>
          {!searchQuery && filterKategorie === 'all' && (
            <Button onClick={openCreate} variant="outline">
              <IconPlus size={16} className="shrink-0" />
              Ersten Schaden melden
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {SEVERITY_ORDER.map(severityKey => {
            const config = SEVERITY_CONFIG[severityKey];
            const items = grouped[severityKey] ?? [];
            return (
              <div key={severityKey} className="flex flex-col gap-3">
                {/* Column Header */}
                <div className={`flex items-center gap-2 px-3 py-2 rounded-xl ${config.bg} ${config.border} border`}>
                  {config.icon}
                  <span className={`text-sm font-semibold ${config.color}`}>{config.label}</span>
                  <span className={`ml-auto text-xs font-bold ${config.color} bg-white/70 rounded-full px-2 py-0.5`}>
                    {items.length}
                  </span>
                </div>

                {/* Cards */}
                <div className="flex flex-col gap-2 min-h-[80px]">
                  {items.length === 0 && (
                    <div className="rounded-xl border-2 border-dashed border-border/50 flex items-center justify-center py-6 text-xs text-muted-foreground">
                      Keine Einträge
                    </div>
                  )}
                  {items.map(item => (
                    <DamageCard
                      key={item.record_id}
                      item={item}
                      severityConfig={config}
                      onEdit={() => openEdit(item)}
                      onDelete={() => setDeleteTarget(item)}
                    />
                  ))}
                </div>

                {/* Add button per column */}
                <button
                  onClick={openCreate}
                  className="flex items-center gap-1.5 px-3 py-2 text-sm text-muted-foreground hover:text-foreground border border-dashed border-border hover:border-foreground/30 rounded-xl transition-colors"
                >
                  <IconPlus size={14} className="shrink-0" />
                  Melden
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Dialogs */}
      <StrassenschaedenDialog
        open={dialogOpen}
        onClose={() => { setDialogOpen(false); setEditRecord(null); }}
        onSubmit={editRecord ? handleEdit : handleCreate}
        defaultValues={defaultValuesForDialog}
        schadenskategorienList={schadenskategorien}
        enablePhotoScan={AI_PHOTO_SCAN['Strassenschaeden']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Strassenschaeden']}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Schaden löschen"
        description={`Schadensmeldung an "${deleteTarget?.fields.strassenname ?? 'dieser Adresse'}" wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden.`}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

interface DamageCardProps {
  item: EnrichedStrassenschaeden;
  severityConfig: typeof SEVERITY_CONFIG[string];
  onEdit: () => void;
  onDelete: () => void;
}

function DamageCard({ item, severityConfig, onEdit, onDelete }: DamageCardProps) {
  const address = [item.fields.strassenname, item.fields.hausnummer].filter(Boolean).join(' ');
  const cityLine = [item.fields.postleitzahl, item.fields.stadt].filter(Boolean).join(' ');

  return (
    <div className={`rounded-xl border bg-card overflow-hidden hover:shadow-md transition-shadow`}>
      {/* Photo if available */}
      {item.fields.foto && (
        <div className="w-full h-28 overflow-hidden">
          <img
            src={item.fields.foto}
            alt="Schadensfoto"
            className="w-full h-full object-cover"
          />
        </div>
      )}

      <div className="p-3 space-y-2">
        {/* Category badge */}
        {item.schadenskategorieName && (
          <Badge variant="secondary" className="text-xs max-w-full truncate">
            {item.schadenskategorieName}
          </Badge>
        )}

        {/* Address */}
        {address ? (
          <div className="flex items-start gap-1.5 min-w-0">
            <IconMapPin size={13} className={`${severityConfig.color} shrink-0 mt-0.5`} />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground truncate">{address}</p>
              {cityLine && <p className="text-xs text-muted-foreground truncate">{cityLine}</p>}
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground italic">Adresse unbekannt</p>
        )}

        {/* Description */}
        {item.fields.schadensbeschreibung && (
          <p className="text-xs text-muted-foreground line-clamp-2">{item.fields.schadensbeschreibung}</p>
        )}

        {/* Date + Actions row */}
        <div className="flex items-center justify-between gap-2 pt-1">
          <span className="text-xs text-muted-foreground shrink-0">
            {item.fields.entdeckungsdatum ? formatDate(item.fields.entdeckungsdatum) : '—'}
          </span>
          <div className="flex gap-1 shrink-0">
            <button
              onClick={onEdit}
              className="flex items-center justify-center w-7 h-7 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
              title="Bearbeiten"
            >
              <IconPencil size={14} className="shrink-0" />
            </button>
            <button
              onClick={onDelete}
              className="flex items-center justify-center w-7 h-7 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
              title="Löschen"
            >
              <IconTrash size={14} className="shrink-0" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="flex flex-col gap-3">
            <Skeleton className="h-10 rounded-xl" />
            {[...Array(2)].map((_, j) => <Skeleton key={j} className="h-32 rounded-xl" />)}
          </div>
        ))}
      </div>
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <IconAlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">{error.message}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry}>Erneut versuchen</Button>
    </div>
  );
}
