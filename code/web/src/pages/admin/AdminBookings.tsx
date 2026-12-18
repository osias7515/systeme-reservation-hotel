import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CalendarCheck,
  Check,
  LogIn,
  LogOut,
  Mail,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '../../lib/api';
import type {
  Availability,
  AvailabilityRoom,
  Booking,
  BookingStatus,
  Client,
  Room,
} from '../../lib/types';
import {
  bookingStatusLabel,
  bookingStatusTone,
  fullName,
  money,
  nights,
  shortDate,
  todayISO,
} from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/Toast';
import {
  ConfirmDialog,
  EmptyState,
  ErrorNote,
  Field,
  Modal,
  PageHeader,
  Spinner,
  StatusBadge,
} from '../../components/ui';

interface BookingForm {
  clientId: string;
  roomId: string;
  checkIn: string;
  checkOut: string;
  adults: string;
  children: string;
  notes: string;
  status: BookingStatus;
}

const datePlus = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

const defaultForm = (): BookingForm => ({
  clientId: '',
  roomId: '',
  checkIn: datePlus(1),
  checkOut: datePlus(3),
  adults: '2',
  children: '0',
  notes: '',
  status: 'confirmed',
});

export function AdminBookings() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [params, setParams] = useSearchParams();

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');

  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<Booking | null>(null);
  const [form, setForm] = useState<BookingForm>(defaultForm());
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [avail, setAvail] = useState<AvailabilityRoom | null>(null);
  const [checking, setChecking] = useState(false);

  const [toDelete, setToDelete] = useState<Booking | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [busyId, setBusyId] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [bs, cs, rs] = await Promise.all([
        api.get<Booking[]>('/bookings'),
        api.get<Client[]>('/clients'),
        api.get<Room[]>('/rooms?all=true'),
      ]);
      setBookings(bs);
      setClients(cs);
      setRooms(rs);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!loading && params.get('new') === '1') {
      openNew();
      const roomId = params.get('roomId');
      const checkIn = params.get('checkIn');
      const checkOut = params.get('checkOut');
      const adults = params.get('adults');
      if (roomId || checkIn || checkOut || adults) {
        setForm((f) => ({
          ...f,
          roomId: roomId || f.roomId,
          checkIn: checkIn || f.checkIn,
          checkOut: checkOut || f.checkOut,
          adults: adults || f.adults,
        }));
      }
      setParams({}, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading]);

  const filtered = useMemo(
    () =>
      bookings.filter((b) => {
        if (status !== 'all' && b.status !== status) return false;
        if (!search) return true;
        const s = search.toLowerCase();
        return `${b.reference} ${b.client.firstName} ${b.client.lastName} ${b.client.email} ${b.room.number} ${b.room.name}`
          .toLowerCase()
          .includes(s);
      }),
    [bookings, status, search],
  );

  const openNew = () => {
    setEditing(null);
    setForm({
      ...defaultForm(),
      clientId: clients[0]?.id ?? '',
      roomId: rooms.find((r) => r.status === 'available')?.id ?? '',
    });
    setAvail(null);
    setFormError('');
    setModal(true);
  };

  const openEdit = (b: Booking) => {
    setEditing(b);
    setForm({
      clientId: b.client.id,
      roomId: b.room.id,
      checkIn: b.checkIn,
      checkOut: b.checkOut,
      adults: String(b.adults),
      children: String(b.children),
      notes: b.notes,
      status: b.status,
    });
    setAvail(null);
    setFormError('');
    setModal(true);
  };

  const selectedRoom = rooms.find((r) => r.id === form.roomId);
  const stayNights =
    form.checkIn && form.checkOut && form.checkOut > form.checkIn
      ? nights(form.checkIn, form.checkOut)
      : 0;
  const previewTotal = (selectedRoom?.pricePerNight ?? 0) * stayNights;

  useEffect(() => {
    if (!modal || editing || !form.roomId || !form.checkIn || !form.checkOut || stayNights < 1) {
      setAvail(null);
      return;
    }
    let alive = true;
    setChecking(true);
    const t = window.setTimeout(() => {
      api
        .get<Availability>(
          `/availability?checkIn=${form.checkIn}&checkOut=${form.checkOut}&guests=${
            Number(form.adults) + Number(form.children)
          }`,
        )
        .then((res) => {
          if (alive) setAvail(res.rooms.find((r) => r.id === form.roomId) ?? null);
        })
        .catch(() => alive && setAvail(null))
        .finally(() => alive && setChecking(false));
    }, 300);
    return () => {
      alive = false;
      window.clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modal, editing, form.roomId, form.checkIn, form.checkOut, form.adults, form.children]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    const payload = {
      clientId: form.clientId,
      roomId: form.roomId,
      checkIn: form.checkIn,
      checkOut: form.checkOut,
      adults: Number(form.adults),
      children: Number(form.children),
      notes: form.notes,
      status: form.status,
    };
    try {
      if (editing) {
        await api.patch(`/bookings/${editing.id}`, payload);
        toast('Réservation mise à jour.');
      } else {
        await api.post('/bookings', payload);
        toast('Réservation créée.');
      }
      setModal(false);
      load();
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (b: Booking, next: BookingStatus) => {
    setBusyId(b.id);
    try {
      await api.patch(`/bookings/${b.id}/status`, { status: next });
      toast(`Réservation ${b.reference} — ${bookingStatusLabel[next].toLowerCase()}.`);
      load();
    } catch (err) {
      toast((err as Error).message, 'error');
    } finally {
      setBusyId('');
    }
  };

  const resendTicket = async (b: Booking) => {
    setBusyId(b.id);
    try {
      const result = await api.post<Booking['ticket']>(`/bookings/${b.id}/ticket`);
      if (!result || result.transport === 'error') {
        toast(result?.error || 'Le ticket n’a pas pu être envoyé.', 'error');
      } else if (result.transport === 'preview') {
        toast('Ticket généré. L’envoi e-mail n’est pas encore configuré.');
      } else {
        toast(`Ticket renvoyé à ${result.to}.`);
      }
    } catch (err) {
      toast((err as Error).message, 'error');
    } finally {
      setBusyId('');
    }
  };

  const remove = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await api.delete(`/bookings/${toDelete.id}`);
      toast('Réservation supprimée.');
      setToDelete(null);
      load();
    } catch (err) {
      toast((err as Error).message, 'error');
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Commercial"
        title="Réservations"
        description="Toutes les réservations, présentes et passées. Créez, modifiez ou faites évoluer un séjour."
        actions={
          <button type="button" className="btn btn-dark" onClick={openNew}>
            <Plus size={14} /> Nouvelle réservation
          </button>
        }
      />

      {error && <ErrorNote message={error} onRetry={load} />}

      <div className="mb-4 flex flex-wrap gap-3">
        <div className="flex min-w-[240px] flex-1 items-center gap-2 border border-ink/12 bg-white px-3">
          <Search size={15} className="text-ash" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Référence, client, chambre…"
            className="h-10 flex-1 bg-transparent text-sm outline-none"
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="field h-10 w-auto bg-white text-[12px]"
        >
          <option value="all">Tous les statuts</option>
          <option value="confirmed">Confirmée</option>
          <option value="checked_in">En séjour</option>
          <option value="completed">Terminée</option>
          <option value="cancelled">Annulée</option>
        </select>
        <span className="pill h-10 border-ink/10 bg-white text-ash">
          {filtered.length} réservation(s)
        </span>
      </div>

      <div className="admin-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Référence</th>
                <th>Client</th>
                <th>Chambre</th>
                <th>Séjour</th>
                <th>Pers.</th>
                <th>Statut</th>
                <th className="text-right">Total</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading &&
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={8}>
                      <div className="skeleton h-10" />
                    </td>
                  </tr>
                ))}
              {!loading &&
                filtered.map((b) => (
                  <tr key={b.id}>
                    <td className="whitespace-nowrap font-mono text-[10px] text-ash">{b.reference}</td>
                    <td>
                      <p className="font-semibold">{fullName(b.client)}</p>
                      <p className="text-[10px] text-ash">{b.client.email}</p>
                    </td>
                    <td>
                      <p className="font-semibold">{b.room.number}</p>
                      <p className="text-[10px] text-ash">{b.room.name}</p>
                    </td>
                    <td className="whitespace-nowrap text-[11px]">
                      {shortDate(b.checkIn)} → {shortDate(b.checkOut)}
                      <span className="block text-[10px] text-ash">
                        {nights(b.checkIn, b.checkOut)} nuit(s)
                      </span>
                    </td>
                    <td className="text-[12px]">{b.adults + b.children}</td>
                    <td>
                      <StatusBadge tone={b.status}>{bookingStatusLabel[b.status]}</StatusBadge>
                    </td>
                    <td className="text-right font-semibold">{money(b.total)}</td>
                    <td>
                      <div className="flex justify-end gap-1">
                        {b.status === 'confirmed' && (
                          <button
                            type="button"
                            onClick={() => changeStatus(b, 'checked_in')}
                            disabled={busyId === b.id}
                            title="Enregistrer l’arrivée"
                            className="flex h-8 w-8 items-center justify-center border border-ink/10 text-sea transition hover:border-sea/40 hover:bg-sea/5"
                          >
                            <LogIn size={13} />
                          </button>
                        )}
                        {b.status === 'checked_in' && (
                          <button
                            type="button"
                            onClick={() => changeStatus(b, 'completed')}
                            disabled={busyId === b.id}
                            title="Enregistrer le départ"
                            className="flex h-8 w-8 items-center justify-center border border-ink/10 text-night transition hover:border-night/30 hover:bg-night/5"
                          >
                            <LogOut size={13} />
                          </button>
                        )}
                        {b.status !== 'cancelled' && b.status !== 'completed' && (
                          <button
                            type="button"
                            onClick={() => changeStatus(b, 'cancelled')}
                            disabled={busyId === b.id}
                            title="Annuler la réservation"
                            className="flex h-8 w-8 items-center justify-center border border-ink/10 text-ash transition hover:border-terracotta/40 hover:text-terracotta"
                          >
                            <X size={13} />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => resendTicket(b)}
                          disabled={busyId === b.id}
                          title="Renvoyer le ticket par e-mail"
                          className="flex h-8 w-8 items-center justify-center border border-ink/10 text-brass transition hover:border-brass/40 hover:bg-brass/5"
                        >
                          <Mail size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(b)}
                          title="Modifier"
                          className="flex h-8 w-8 items-center justify-center border border-ink/10 text-ash transition hover:border-ink/30 hover:text-ink"
                        >
                          <Pencil size={13} />
                        </button>
                        {user?.role === 'admin' && (
                          <button
                            type="button"
                            onClick={() => setToDelete(b)}
                            title="Supprimer"
                            className="flex h-8 w-8 items-center justify-center border border-ink/10 text-ash transition hover:border-terracotta/40 hover:text-terracotta"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        {!loading && !filtered.length && (
          <EmptyState
            icon={<CalendarCheck size={28} />}
            title="Aucune réservation"
            text="Créez une réservation ou modifiez vos filtres."
            action={
              <button type="button" className="btn btn-dark" onClick={openNew}>
                <Plus size={14} /> Nouvelle réservation
              </button>
            }
          />
        )}
      </div>

      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title={editing ? `Modifier ${editing.reference}` : 'Nouvelle réservation'}
        eyebrow="Réservation"
        wide
      >
        <form onSubmit={save} className="space-y-4">
          {formError && <ErrorNote message={formError} />}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Client *">
              <select
                required
                className="field"
                value={form.clientId}
                onChange={(e) => setForm({ ...form, clientId: e.target.value })}
              >
                <option value="">Choisir un client…</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {fullName(c)} — {c.email}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Chambre *">
              <select
                required
                className="field"
                value={form.roomId}
                onChange={(e) => setForm({ ...form, roomId: e.target.value })}
              >
                <option value="">Choisir une chambre…</option>
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.number} — {r.name} ({money(r.pricePerNight)})
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Arrivée *">
              <input
                required
                type="date"
                className="field"
                min={todayISO()}
                value={form.checkIn}
                onChange={(e) => setForm({ ...form, checkIn: e.target.value })}
              />
            </Field>
            <Field label="Départ *">
              <input
                required
                type="date"
                className="field"
                min={form.checkIn}
                value={form.checkOut}
                onChange={(e) => setForm({ ...form, checkOut: e.target.value })}
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Adultes">
              <input
                type="number"
                min={1}
                className="field"
                value={form.adults}
                onChange={(e) => setForm({ ...form, adults: e.target.value })}
              />
            </Field>
            <Field label="Enfants">
              <input
                type="number"
                min={0}
                className="field"
                value={form.children}
                onChange={(e) => setForm({ ...form, children: e.target.value })}
              />
            </Field>
            <Field label="Statut">
              <select
                className="field"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as BookingStatus })}
              >
                <option value="confirmed">Confirmée</option>
                <option value="checked_in">En séjour</option>
                <option value="completed">Terminée</option>
                <option value="cancelled">Annulée</option>
              </select>
            </Field>
          </div>

          <Field label="Notes">
            <textarea
              className="field"
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </Field>

          <div className="border border-ink/10 bg-ivory px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
              <span className="text-ash">
                {stayNights > 0
                  ? `${money(selectedRoom?.pricePerNight ?? 0)} × ${stayNights} nuit(s)`
                  : 'Sélectionnez des dates valides'}
              </span>
              <span className="font-display text-xl">{money(previewTotal)}</span>
            </div>
            {!editing && form.roomId && stayNights > 0 && (
              <p
                className={`mt-2 flex items-center gap-2 border-t border-ink/10 pt-2 text-[11px] ${
                  checking ? 'text-ash' : avail?.available ? 'text-sea' : 'text-terracotta'
                }`}
              >
                {checking ? (
                  <>
                    <Spinner className="h-3 w-3" /> Vérification…
                  </>
                ) : avail?.available ? (
                  <>
                    <Check size={13} /> Chambre disponible sur ces dates.
                  </>
                ) : (
                  <>
                    <X size={13} /> {avail?.reason ?? 'Chambre indisponible sur ces dates.'}
                  </>
                )}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-3 border-t border-ink/10 pt-4">
            <button type="button" className="btn btn-ghost" onClick={() => setModal(false)}>
              Annuler
            </button>
            <button type="submit" className="btn btn-dark" disabled={saving}>
              {saving && <Spinner />}
              {editing ? 'Enregistrer' : 'Créer la réservation'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={remove}
        busy={deleting}
        title="Supprimer cette réservation ?"
        text={`La réservation ${toDelete?.reference} de ${toDelete ? fullName(toDelete.client) : ''} sera définitivement supprimée. Préférez une annulation pour garder l’historique.`}
        confirmLabel="Supprimer"
      />
    </div>
  );
}
