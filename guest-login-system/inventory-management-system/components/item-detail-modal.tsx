'use client'

import { useState } from 'react'
import { X, Trash2, PackagePlus, PackageMinus, Check, MessageCircle, Pencil, Maximize2 } from 'lucide-react'
import { ProductImage } from '@/components/product-image'
import { adjustItemStock, deleteItem, updateItemDetails, updateItemName, updateItemRack, type LocalItem } from '@/lib/inventory-client'
import { WAREHOUSES } from '@/lib/inventory-types'
import { toast } from 'sonner'

type Mode = 'in' | 'out' | null

const WHATSAPP_NUMBER = '6288289508218'

export function ItemDetailModal({ item, isAdmin, onClose }: { item: LocalItem | null; isAdmin: boolean; onClose: () => void }) {
  const [mode, setMode] = useState<Mode>(null)
  const [quantity, setQuantity] = useState('')
  const [busy, setBusy] = useState(false)
  const [editingName, setEditingName] = useState(false)
  const [name, setName] = useState('')
  const [editingRack, setEditingRack] = useState(false)
  const [rack, setRack] = useState('')
  const [editingField, setEditingField] = useState<'category' | 'size' | 'warehouse' | null>(null)
  const [editValue, setEditValue] = useState('')
  const [showRequest, setShowRequest] = useState(false)
  const [showLightbox, setShowLightbox] = useState(false)
  const [reqQuantity, setReqQuantity] = useState('')
  const [reqProject, setReqProject] = useState('')
  const [reqReceiver, setReqReceiver] = useState('')

  if (!item) return null

  const photoSrc = item.photo_url ?? item.photo
  const resolvedPhotoSrc = photoSrc?.startsWith('/inventory-photos/')
    ? `https://cdn.jsdelivr.net/gh/Hanspyyyy/gudangtalenta@main/guest-login-system/inventory-management-system/public${photoSrc}`
    : photoSrc

  const resetFlow = () => {
    setMode(null)
    setQuantity('')
  }

  const submitRequest = () => {
    const qty = Number(reqQuantity)
    if (!reqQuantity || !Number.isFinite(qty) || qty <= 0) {
      toast.error('Masukkan jumlah yang dibutuhkan.')
      return
    }
    if (!reqProject.trim()) {
      toast.error('Isi proyek / lokasi.')
      return
    }
    if (!reqReceiver.trim()) {
      toast.error('Isi nama penerima.')
      return
    }

    const rack = item.rack || '-'
    const lines = [
      '*Permintaan Stok Gudang*',
      `*Nama Barang:* ${item.name}`,
      `*Ukuran:* ${item.size}`,
      `*Gudang:* ${item.warehouse} (Rak: ${rack})`,
      `*Jumlah Dibutuhkan:* ${qty} unit`,
      `*Stok Tersedia:* ${item.stock} unit`,
      `*Nama Penerima:* ${reqReceiver.trim()}`,
      `*Proyek / Lokasi:* ${reqProject.trim()}`,
    ]
    if (qty > item.stock) {
      lines.push(`*Catatan:* Stok di gudang hanya tersedia ${item.stock}, masih kurang ${qty - item.stock} unit.`)
    }

    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`
    window.open(url, '_blank', 'noopener,noreferrer')
    onClose()
  }

  const confirmAdjust = async () => {
    const qty = Number(quantity)
    setBusy(true)
    const result = await adjustItemStock(item.id, mode as 'in' | 'out', qty)
    if (!result.ok) {
      setBusy(false)
      toast.error(result.error)
      return
    }
    toast.success(mode === 'in' ? 'Stok berhasil ditambahkan.' : 'Barang berhasil dikeluarkan.')
    onClose()
  }

  const saveRack = async () => {
    const nextRack = rack.trim()
    if (!nextRack) {
      toast.error('Rak wajib diisi.')
      return
    }
    setBusy(true)
    const result = await updateItemRack(item.id, nextRack)
    setBusy(false)
    if (!result.ok) {
      toast.error(result.error)
      return
    }
    setEditingRack(false)
    toast.success('Rak berhasil diperbarui.')
  }

  const saveDetailField = async () => {
    const nextValue = editValue.trim()
    if (!editingField || !nextValue) {
      toast.error('Nilai wajib diisi.')
      return
    }
    setBusy(true)
    const result = await updateItemDetails(item.id, editingField, nextValue)
    setBusy(false)
    if (!result.ok) {
      toast.error(result.error)
      return
    }
    setEditingField(null)
    toast.success('Informasi barang berhasil diperbarui.')
  }

  const editableDetail = (field: 'category' | 'size' | 'warehouse', label: string, value: string) => {
    if (editingField === field) {
      return (
        <div className="rounded-xl bg-secondary/60 p-3">
          <label htmlFor={`edit-item-${field}`} className="text-xs text-muted-foreground">{label}</label>
          {field === 'warehouse' ? (
            <select
              id={`edit-item-${field}`}
              autoFocus
              value={editValue}
              onChange={(event) => setEditValue(event.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-input bg-background px-2 text-sm font-medium outline-none focus-visible:ring-2"
            >
              {!WAREHOUSES.some((name) => name === editValue) && editValue && (
                <option value={editValue}>{editValue}</option>
              )}
              {WAREHOUSES.map((name) => (
                <option key={name} value={name}>{name}</option>
              ))}
            </select>
          ) : (
            <input
              id={`edit-item-${field}`}
              type="text"
              autoFocus
              value={editValue}
              onChange={(event) => setEditValue(event.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-input bg-background px-2 text-sm font-medium outline-none focus-visible:ring-2"
            />
          )}
          <div className="mt-2 flex gap-2">
            <button type="button" onClick={() => setEditingField(null)} disabled={busy} className="h-8 flex-1 rounded-lg border bg-card text-xs font-medium hover:bg-secondary disabled:opacity-60">Batal</button>
            <button type="button" onClick={saveDetailField} disabled={busy} className="h-8 flex-1 rounded-lg bg-primary text-xs font-medium text-primary-foreground disabled:opacity-60">Simpan</button>
          </div>
        </div>
      )
    }

    return (
      <div className="rounded-xl bg-secondary/60 p-3">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <div className="mt-1 flex items-center gap-2">
          <dd className="font-medium">{value}</dd>
          {isAdmin && (
            <button
              type="button"
              onClick={() => { setEditValue(value); setEditingField(field) }}
              disabled={busy}
              aria-label={`Edit ${label.toLowerCase()}`}
              className="grid size-7 place-items-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground disabled:opacity-60"
            >
              <Pencil className="size-3.5" />
            </button>
          )}
        </div>
      </div>
    )
  }

  const handleDelete = async () => {
    setBusy(true)
    const result = await deleteItem(item.id, item.name)
    if (!result.ok) {
      setBusy(false)
      toast.error(result.error)
      return
    }
    toast.success('Barang berhasil dihapus.')
    onClose()
  }

  const saveName = async () => {
    const nextName = name.trim()
    if (!nextName) {
      toast.error('Nama barang wajib diisi.')
      return
    }
    setBusy(true)
    const result = await updateItemName(item.id, nextName)
    setBusy(false)
    if (!result.ok) {
      toast.error(result.error)
      return
    }
    setEditingName(false)
    toast.success('Nama barang berhasil diperbarui.')
  }

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-foreground/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Detail ${item.name}`}
      onClick={onClose}
    >
      <article
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border bg-card p-5 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Detail Barang</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="grid size-9 place-items-center rounded-full hover:bg-secondary"
          >
            <X className="size-5" />
          </button>
        </div>
        <button
          type="button"
          onClick={() => resolvedPhotoSrc && setShowLightbox(true)}
          disabled={!resolvedPhotoSrc}
          className="mt-4 block w-full cursor-pointer rounded-2xl text-left disabled:cursor-default"
          aria-label={resolvedPhotoSrc ? `Perbesar foto ${item.name}` : undefined}
        >
          <ProductImage src={photoSrc} alt={item.name} className="h-48 w-full rounded-2xl" />
        </button>
        {editingName ? (
          <div className="mt-4 flex flex-col gap-2">
            <label htmlFor="edit-item-name" className="text-sm font-medium">Nama Barang</label>
            <input
              id="edit-item-name"
              type="text"
              autoFocus
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="h-11 rounded-xl border border-input bg-background px-3 text-base outline-none focus-visible:ring-2"
            />
            <div className="flex gap-2">
              <button type="button" onClick={() => setEditingName(false)} disabled={busy} className="h-10 flex-1 rounded-xl border bg-card font-medium hover:bg-secondary disabled:opacity-60">Batal</button>
              <button type="button" onClick={saveName} disabled={busy} className="h-10 flex-1 rounded-xl bg-primary font-medium text-primary-foreground disabled:opacity-60">{busy ? 'Menyimpan...' : 'Simpan'}</button>
            </div>
          </div>
        ) : (
          <div className="mt-4 flex items-center gap-2">
            <h3 className="text-xl font-semibold">{item.name}</h3>
            {isAdmin && (
              <button
                type="button"
                onClick={() => { setName(item.name); setEditingName(true) }}
                disabled={busy}
                aria-label="Edit nama barang"
                className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground disabled:opacity-60"
              >
                <Pencil className="size-4" />
              </button>
            )}
          </div>
        )}
        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
          {editableDetail('category', 'Kategori', item.category)}
          {editableDetail('size', 'Ukuran', item.size)}
          <Detail label="Stok" value={`${item.stock} unit`} />
          {editableDetail('warehouse', 'Gudang', item.warehouse)}
          {editingRack ? (
            <div className="rounded-xl bg-secondary/60 p-3">
              <label htmlFor="edit-item-rack" className="text-xs text-muted-foreground">Rak</label>
              <input
                id="edit-item-rack"
                type="text"
                autoFocus
                value={rack}
                onChange={(event) => setRack(event.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-input bg-background px-2 text-sm font-medium outline-none focus-visible:ring-2"
              />
              <div className="mt-2 flex gap-2">
                <button type="button" onClick={() => setEditingRack(false)} disabled={busy} className="h-8 flex-1 rounded-lg border bg-card text-xs font-medium hover:bg-secondary disabled:opacity-60">Batal</button>
                <button type="button" onClick={saveRack} disabled={busy} className="h-8 flex-1 rounded-lg bg-primary text-xs font-medium text-primary-foreground disabled:opacity-60">Simpan</button>
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-secondary/60 p-3">
              <dt className="text-xs text-muted-foreground">Rak</dt>
              <div className="mt-1 flex items-center gap-2">
                <dd className="font-medium">{item.rack || '-'}</dd>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => { setRack(item.rack || ''); setEditingRack(true) }}
                    disabled={busy}
                    aria-label="Edit rak"
                    className="grid size-7 place-items-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground disabled:opacity-60"
                  >
                    <Pencil className="size-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}
          <div className="rounded-xl bg-secondary/60 p-3">
            <dt className="text-xs text-muted-foreground">Foto</dt>
            <button
              type="button"
              onClick={() => resolvedPhotoSrc && setShowLightbox(true)}
              disabled={!resolvedPhotoSrc}
              className="mt-1 flex items-center gap-2 font-medium text-primary disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Maximize2 className="size-4" />
              Perbesar Foto
            </button>
          </div>
        </dl>

        {!isAdmin && (
          <div className="mt-6 flex flex-col gap-3">
            {showRequest ? (
              <div className="flex flex-col gap-3 rounded-2xl border bg-secondary/40 p-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="req-qty" className="text-sm font-medium">
                    Jumlah Dibutuhkan
                  </label>
                  <input
                    id="req-qty"
                    type="number"
                    min="1"
                    step="1"
                    autoFocus
                    value={reqQuantity}
                    onChange={(event) => setReqQuantity(event.target.value)}
                    placeholder="Masukkan jumlah"
                    className="h-11 rounded-xl border border-input bg-background px-3 text-base outline-none focus-visible:ring-2"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="req-project" className="text-sm font-medium">
                    Proyek / Lokasi
                  </label>
                  <input
                    id="req-project"
                    type="text"
                    value={reqProject}
                    onChange={(event) => setReqProject(event.target.value)}
                    placeholder="Nama proyek atau lokasi"
                    className="h-11 rounded-xl border border-input bg-background px-3 text-base outline-none focus-visible:ring-2"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="req-receiver" className="text-sm font-medium">
                    Nama Penerima
                  </label>
                  <input
                    id="req-receiver"
                    type="text"
                    value={reqReceiver}
                    onChange={(event) => setReqReceiver(event.target.value)}
                    placeholder="Nama penerima"
                    className="h-11 rounded-xl border border-input bg-background px-3 text-base outline-none focus-visible:ring-2"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowRequest(false)}
                    className="h-11 flex-1 rounded-xl border bg-card font-medium hover:bg-secondary"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={submitRequest}
                    className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-primary font-medium text-primary-foreground"
                  >
                    <MessageCircle className="size-4" />
                    Kirim
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowRequest(true)}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary font-medium text-primary-foreground"
              >
                <MessageCircle className="size-4" />
                Butuhkan Barang
              </button>
            )}
          </div>
        )}

        {isAdmin && (
          <div className="mt-6 flex flex-col gap-3">
            {mode ? (
              <div className="flex flex-col gap-3 rounded-2xl border bg-secondary/40 p-4">
                <label htmlFor="adjust-qty" className="text-sm font-medium">
                  {mode === 'in' ? 'Jumlah barang masuk' : 'Jumlah barang keluar'}
                </label>
                <input
                  id="adjust-qty"
                  type="number"
                  min="1"
                  step="1"
                  autoFocus
                  value={quantity}
                  onChange={(event) => setQuantity(event.target.value)}
                  placeholder="Masukkan jumlah"
                  className="h-11 rounded-xl border border-input bg-background px-3 text-base outline-none focus-visible:ring-2"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={resetFlow}
                    className="h-11 flex-1 rounded-xl border bg-card font-medium hover:bg-secondary"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={confirmAdjust}
                    disabled={busy}
                    className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-primary font-medium text-primary-foreground disabled:opacity-60"
                  >
                    <Check className="size-4" />
                    {busy ? 'Menyimpan...' : 'Konfirmasi'}
                  </button>
                </div>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setMode('in')}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary font-medium text-primary-foreground"
                >
                  <PackagePlus className="size-4" />
                  Tambah Stok / Barang Masuk
                </button>
                <button
                  type="button"
                  onClick={() => setMode('out')}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border bg-card font-medium hover:bg-secondary"
                >
                  <PackageMinus className="size-4" />
                  Kirim Barang / Barang Keluar
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={busy}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-destructive font-medium text-destructive-foreground disabled:opacity-60"
                >
                  <Trash2 className="size-4" />
                  {busy ? 'Menghapus...' : 'Hapus Barang'}
                </button>
              </>
            )}
          </div>
        )}
      </article>
      {showLightbox && resolvedPhotoSrc && (
        <div
          className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-black/90 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Foto ${item.name}`}
          onClick={() => setShowLightbox(false)}
        >
          <button
            type="button"
            onClick={() => setShowLightbox(false)}
            aria-label="Tutup"
            className="absolute right-4 top-4 grid size-10 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
          >
            <X className="size-6" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={resolvedPhotoSrc}
            alt={item.name}
            className="max-h-[calc(100vh-8rem)] max-w-full rounded-xl object-contain"
            onClick={(event) => event.stopPropagation()}
          />
          <p className="mt-5 text-center text-sm leading-6 text-white/80">
            <span className="block">Tekan lama pada gambar untuk mengunduh lalu download gambar</span>
            <span className="block">Opsi lain: Screenshot</span>
          </p>
        </div>
      )}
    </div>
  )
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-secondary/60 p-3">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 font-medium">{value}</dd>
    </div>
  )
}
