import { useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, UserRound } from 'lucide-react';
import { api } from '../../lib/api';
import type { Client } from '../../lib/types';
import { fullName, initials } from '../../lib/format';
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
} from '../../components/ui';

interface ClientForm {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  country: string;
  idDocument: string;
  notes: string;
}

const emptyForm: ClientForm = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  country: 'France',
  idDocument: '',
  notes: '',
};

export function AdminClients() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<Client | null>(null);
  const [form, setForm] = useState<ClientForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [toDelete, setToDelete] = useState<Client | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      setClients(await api.get<Client[]>('/clients'));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    if (!search) return clients;
    const s = search.toLowerCase();
    return clients.filter((c) =>
      `${c.firstName} ${c.lastName} ${c.email} ${c.phone} ${c.country}`.toLowerCase().includes(s),
    );
  }, [clients, search]);

  const openNew = () => {
    setEditing(null);
    setForm(emptyForm);
    setFormError('');
    setModal(true);
  };

  const openEdit = (client: Client) => {
    setEditing(client);
    setForm({
      firstName: client.firstName,
      lastName: client.lastName,
      email: client.email,
      phone: client.phone,
      country: client.country,
      idDocument: client.idDocument,
      notes: client.notes,
    });
    setFormError('');
    setModal(true);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      if (editing) {
        await api.patch(`/clients/${editing.id}`, form);
        toast('Fiche client mise à jour.');
      } else {
        await api.post('/clients', form);
        toast('Client ajouté.');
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
      await api.delete(`/clients/${toDelete.id}`);
      toast('Client supprimé.');
      setToDelete(null);
      load();
    } catch (err) {
      toast((err as Error).message, 'error');
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const withBookings = clients.filter((c) => (c.bookingCount ?? 0) > 0).length;

  return (
    <div>
      <PageHeader
        eyebrow="Fichier clients"
        title="Clients"
        description="Les voyageurs qui ont réservé, leurs coordonnées et l’historique de leurs séjours."
        actions={
          <button type="button" className="btn btn-dark" onClick={openNew}>
            <Plus size={14} /> Ajouter un client
          </button>
        }
      />

      {error && <ErrorNote message={error} onRetry={load} />}

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex min-w-[240px] flex-1 items-center gap-2 border border-ink/12 bg-white px-3">
          <Search size={15} className="text-ash" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Nom, e-mail, téléphone, pays…"
            className="h-10 flex-1 bg-transparent text-sm outline-none"
          />
        </div>
        <span className="pill border-ink/10 bg-white text-ash">{clients.length} clients</span>
        <span className="pill border-sea/20 bg-sea/5 text-sea">{withBookings} avec séjour</span>
      </div>

      <div className="admin-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Client</th>
                <th>Téléphone</th>
                <th>Pays</th>
                <th>Séjours</th>
                <th>Client depuis</th>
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
                filtered.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ivory text-[10px] font-semibold text-[#7d6135]">
                          {initials(c)}
                        </span>
                        <div>
                          <p className="font-semibold">{fullName(c)}</p>
                          <p className="text-[10px] text-ash">{c.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="text-[12px]">{c.phone || '—'}</td>
                    <td className="text-[12px]">{c.country}</td>
                    <td>
                      <span
                        className={`pill ${
                          (c.bookingCount ?? 0) > 0
                            ? 'border-sea/20 bg-sea/5 text-sea'
                            : 'border-ink/10 text-ash'
                        }`}
                      >
                        {c.bookingCount ?? 0}
                      </span>
                    </td>
                    <td className="whitespace-nowrap text-[11px] text-ash">
                      {new Date(c.createdAt).toLocaleDateString('fr-FR')}
                    </td>
                    <td>
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(c)}
                          className="flex h-8 w-8 items-center justify-center border border-ink/10 text-ash transition hover:border-ink/30 hover:text-ink"
                          aria-label={`Modifier ${fullName(c)}`}
                        >
                          <Pencil size={13} />
                        </button>
                        {user?.role === 'admin' && (
                          <button
                            type="button"
                            onClick={() => setToDelete(c)}
                            className="flex h-8 w-8 items-center justify-center border border-ink/10 text-ash transition hover:border-terracotta/40 hover:text-terracotta"
                            aria-label={`Supprimer ${fullName(c)}`}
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
            icon={<UserRound size={28} />}
            title={search ? 'Aucun client trouvé' : 'Le fichier est vide'}
            text={search ? 'Essayez un autre nom ou une autre adresse e-mail.' : 'Ajoutez votre premier client pour commencer.'}
          />
        )}
      </div>

      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title={editing ? `Modifier ${fullName(editing)}` : 'Nouveau client'}
        eyebrow="Fichier clients"
        wide
      >
        <form onSubmit={save} className="space-y-4">
          {formError && <ErrorNote message={formError} />}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Prénom *">
              <input
                required
                className="field"
                value={form.firstName}
                onChange={(e) => setForm({ ...form, firstName: e.target.value })}
              />
            </Field>
            <Field label="Nom *">
              <input
                required
                className="field"
                value={form.lastName}
                onChange={(e) => setForm({ ...form, lastName: e.target.value })}
              />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="E-mail *">
              <input
                required
                type="email"
                className="field"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </Field>
            <Field label="Téléphone">
              <input
                className="field"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Pays">
              <input
                className="field"
                value={form.country}
                onChange={(e) => setForm({ ...form, country: e.target.value })}
              />
            </Field>
            <Field label="Pièce d’identité">
              <input
                className="field"
                value={form.idDocument}
                onChange={(e) => setForm({ ...form, idDocument: e.target.value })}
                placeholder="Passeport, CNI…"
              />
            </Field>
          </div>
          <Field label="Notes internes">
            <textarea
              className="field"
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Habitudes, allergies, préférences…"
            />
          </Field>
          <div className="flex justify-end gap-3 border-t border-ink/10 pt-4">
            <button type="button" className="btn btn-ghost" onClick={() => setModal(false)}>
              Annuler
            </button>
            <button type="submit" className="btn btn-dark" disabled={saving}>
              {saving && <Spinner />}
              {editing ? 'Enregistrer' : 'Créer le client'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={remove}
        busy={deleting}
        title="Supprimer ce client ?"
        text={`${toDelete ? fullName(toDelete) : ''} sera retiré du fichier. Un client avec des réservations ne peut pas être supprimé.`}
        confirmLabel="Supprimer"
      />
    </div>
  );
}
