import { useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { api } from '../../lib/api';
import type { Category, Room, RoomStatus } from '../../lib/types';
import { money, roomStatusLabel } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/Toast';
import {
  ConfirmDialog,
  ErrorNote,
  Field,
  Modal,
  PageHeader,
  Spinner,
  StatusBadge,
} from '../../components/ui';

interface RoomForm {
  number: string;
  name: string;
  categoryId: string;
  pricePerNight: string;
  capacity: string;
  size: string;
  bed: string;
  status: RoomStatus;
  description: string;
  amenities: string;
  photos: string;
}

const emptyForm = (categoryId = ''): RoomForm => ({
  number: '',
  name: '',
  categoryId,
  pricePerNight: '240',
  capacity: '2',
  size: '32',
  bed: 'Lit king size',
  status: 'available',
  description: '',
  amenities: 'Vue océan, Climatisation, Wi-Fi fibre',
  photos: '',
});

export function AdminRooms() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState('all');

  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<Room | null>(null);
  const [form, setForm] = useState<RoomForm>(emptyForm());
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [toDelete, setToDelete] = useState<Room | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [rs, cats] = await Promise.all([
        api.get<Room[]>('/rooms?all=true'),
        api.get<Category[]>('/rooms/categories'),
      ]);
      setRooms(rs);
      setCategories(cats);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(
    () =>
      rooms.filter((r) => {
        if (category !== 'all' && r.category?.id !== category) return false;
        if (status !== 'all' && r.status !== status) return false;
        if (search) {
          const s = search.toLowerCase();
          return `${r.number} ${r.name} ${r.category?.name}`.toLowerCase().includes(s);
        }
        return true;
      }),
    [rooms, category, status, search],
  );

  const openNew = () => {
    setEditing(null);
    setForm(emptyForm(categories[0]?.id ?? ''));
    setFormError('');
    setModal(true);
  };

  const openEdit = (room: Room) => {
    setEditing(room);
    setForm({
      number: room.number,
      name: room.name,
      categoryId: room.category.id,
      pricePerNight: String(room.pricePerNight),
      capacity: String(room.capacity),
      size: String(room.size),
      bed: room.bed,
      status: room.status,
      description: room.description,
      amenities: room.amenities.join(', '),
      photos: room.photos.join(', '),
    });
    setFormError('');
    setModal(true);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    const payload = {
      number: form.number.trim(),
      name: form.name.trim(),
      categoryId: form.categoryId,
      pricePerNight: Number(form.pricePerNight),
      capacity: Number(form.capacity),
      size: Number(form.size),
      bed: form.bed,
      status: form.status,
      description: form.description,
      amenities: form.amenities.split(',').map((s) => s.trim()).filter(Boolean),
      photos: form.photos
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    };
    try {
      if (editing) {
        await api.patch(`/rooms/${editing.id}`, payload);
        toast('Chambre mise à jour.');
      } else {
        await api.post('/rooms', payload);
        toast('Chambre créée.');
      }
      setModal(false);
      load();
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await api.delete(`/rooms/${toDelete.id}`);
      toast('Chambre supprimée.');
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
        eyebrow="Inventaire"
        title="Chambres & suites"
        description="Prix, capacité, état et photos. Les modifications sont visibles immédiatement sur le site."
        actions={
          <button type="button" className="btn btn-dark" onClick={openNew}>
            <Plus size={14} /> Ajouter une chambre
          </button>
        }
      />

      {error && <ErrorNote message={error} onRetry={load} />}

      <div className="mb-4 flex flex-wrap gap-3">
        <div className="flex min-w-[220px] flex-1 items-center gap-2 border border-ink/12 bg-white px-3">
          <Search size={15} className="text-ash" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher une chambre…"
            className="h-10 flex-1 bg-transparent text-sm outline-none"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="field h-10 w-auto bg-white text-[12px]"
        >
          <option value="all">Toutes les catégories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="field h-10 w-auto bg-white text-[12px]"
        >
          <option value="all">Tous les états</option>
          <option value="available">Disponible</option>
          <option value="maintenance">Entretien</option>
          <option value="hidden">Masquée</option>
        </select>
      </div>

      <div className="admin-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Chambre</th>
                <th>Catégorie</th>
                <th>Capacité</th>
                <th>Tarif / nuit</th>
                <th>État</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading &&
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={6}>
                      <div className="skeleton h-10" />
                    </td>
                  </tr>
                ))}
              {!loading &&
                filtered.map((room) => (
                  <tr key={room.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <img
                          src={room.photos[0] ?? room.category.image}
                          alt=""
                          className="h-11 w-14 object-cover"
                        />
                        <div>
                          <p className="font-semibold">
                            N° {room.number} — {room.name}
                          </p>
                          <p className="text-[10px] text-ash">
                            {room.size} m² · {room.bed}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="text-[12px]">{room.category.name}</td>
                    <td className="text-[12px]">{room.capacity} pers.</td>
                    <td className="font-semibold">{money(room.pricePerNight)}</td>
                    <td>
                      <StatusBadge tone={room.status}>{roomStatusLabel[room.status]}</StatusBadge>
                    </td>
                    <td>
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(room)}
                          className="flex h-8 w-8 items-center justify-center border border-ink/10 text-ash transition hover:border-ink/30 hover:text-ink"
                          aria-label={`Modifier ${room.name}`}
                        >
                          <Pencil size={13} />
                        </button>
                        {user?.role === 'admin' && (
                          <button
                            type="button"
                            onClick={() => setToDelete(room)}
                            className="flex h-8 w-8 items-center justify-center border border-ink/10 text-ash transition hover:border-terracotta/40 hover:text-terracotta"
                            aria-label={`Supprimer ${room.name}`}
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
          <p className="py-14 text-center text-sm text-ash">Aucune chambre ne correspond.</p>
        )}
      </div>

      <p className="mt-3 text-[11px] text-ash">
        {filtered.length} chambre(s) affichée(s) · {rooms.length} au total
      </p>

      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title={editing ? `Modifier ${editing.name}` : 'Nouvelle chambre'}
        eyebrow="Inventaire"
        wide
      >
        <form onSubmit={save} className="space-y-4">
          {formError && <ErrorNote message={formError} />}
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Numéro *">
              <input
                required
                className="field"
                value={form.number}
                onChange={(e) => setForm({ ...form, number: e.target.value })}
                placeholder="105"
              />
            </Field>
            <Field label="Nom *" className="sm:col-span-2">
              <input
                required
                className="field"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Océan 05"
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Catégorie *">
              <select
                required
                className="field"
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Tarif / nuit (€) *">
              <input
                required
                type="number"
                min={0}
                className="field"
                value={form.pricePerNight}
                onChange={(e) => setForm({ ...form, pricePerNight: e.target.value })}
              />
            </Field>
            <Field label="État">
              <select
                className="field"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as RoomStatus })}
              >
                <option value="available">Disponible</option>
                <option value="maintenance">Entretien</option>
                <option value="hidden">Masquée</option>
              </select>
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Capacité">
              <input
                type="number"
                min={1}
                className="field"
                value={form.capacity}
                onChange={(e) => setForm({ ...form, capacity: e.target.value })}
              />
            </Field>
            <Field label="Surface (m²)">
              <input
                type="number"
                min={0}
                className="field"
                value={form.size}
                onChange={(e) => setForm({ ...form, size: e.target.value })}
              />
            </Field>
            <Field label="Literie">
              <input
                className="field"
                value={form.bed}
                onChange={(e) => setForm({ ...form, bed: e.target.value })}
              />
            </Field>
          </div>

          <Field label="Description">
            <textarea
              className="field"
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </Field>

          <Field label="Équipements" hint="Séparés par des virgules">
            <input
              className="field"
              value={form.amenities}
              onChange={(e) => setForm({ ...form, amenities: e.target.value })}
            />
          </Field>

          <Field label="Photos" hint="URLs séparées par des virgules (la première sert de couverture)">
            <textarea
              className="field"
              rows={2}
              value={form.photos}
              onChange={(e) => setForm({ ...form, photos: e.target.value })}
            />
          </Field>

          <div className="flex justify-end gap-3 border-t border-ink/10 pt-4">
            <button type="button" className="btn btn-ghost" onClick={() => setModal(false)}>
              Annuler
            </button>
            <button type="submit" className="btn btn-dark" disabled={saving}>
              {saving && <Spinner />}
              {editing ? 'Enregistrer' : 'Créer la chambre'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={remove}
        busy={deleting}
        title="Supprimer cette chambre ?"
        text={`La chambre ${toDelete?.number} — ${toDelete?.name} sera définitivement retirée. Les réservations existantes bloqueront la suppression.`}
        confirmLabel="Supprimer"
      />
    </div>
  );
}
