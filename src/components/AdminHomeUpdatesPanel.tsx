import React, { useState, useRef } from 'react';
import {
  Pin,
  Plus,
  Trash2,
  Eye,
  EyeOff,
  Save,
  Upload,
  Edit3,
  ExternalLink,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { uploadFileToStorage, isSafeHttpUrl } from '../lib/supabase';
import type { CmsState, HomeUpdateItem } from '../types';

const UPDATE_CATEGORIES = [
  'Support Received',
  'Spotlight Person',
  'Community Update',
  'New Announcement',
  'Sports & Youth',
  'Holiday Appeal',
  'Partnership News',
];

export function AdminHomeUpdatesPanel({
  cmsDraft,
  setCmsDraft,
  savingCms,
  onSave,
  showNotice,
}: {
  cmsDraft: CmsState;
  setCmsDraft: (next: CmsState) => void;
  savingCms: boolean;
  onSave: (next: CmsState) => Promise<void>;
  showNotice: (type: 'ok' | 'err', text: string) => void;
}) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(UPDATE_CATEGORIES[0]);
  const [personOrTag, setPersonOrTag] = useState('');
  const [message, setMessage] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [linkLabel, setLinkLabel] = useState('');
  const [pinned, setPinned] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [publishing, setPublishing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const updates = cmsDraft.homeUpdates || [];

  const resetForm = () => {
    setTitle('');
    setCategory(UPDATE_CATEGORIES[0]);
    setPersonOrTag('');
    setMessage('');
    setLinkUrl('');
    setLinkLabel('');
    setPinned(false);
    setImageFile(null);
    setImageUrlInput('');
    setEditingId(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) {
      showNotice('err', 'Please enter both a headline and message for your Home post.');
      return;
    }

    setPublishing(true);
    try {
      let finalImageUrl = imageUrlInput.trim();
      if (imageFile) {
        const { filePath, error } = await uploadFileToStorage(imageFile, 'home-updates');
        if (error || !filePath) {
          showNotice('err', error || 'Could not upload photo. Try a smaller JPG/PNG.');
          return;
        }
        finalImageUrl = filePath;
      }

      const safeLink =
        linkUrl.trim() && (isSafeHttpUrl(linkUrl.trim()) || linkUrl.trim().startsWith('/'))
          ? linkUrl.trim()
          : undefined;

      let nextUpdates: HomeUpdateItem[];
      if (editingId) {
        nextUpdates = updates.map((u) =>
          u.id === editingId
            ? {
                ...u,
                title: title.trim(),
                category,
                personOrTag: personOrTag.trim() || undefined,
                message: message.trim(),
                imageUrl: finalImageUrl || u.imageUrl,
                linkUrl: safeLink,
                linkLabel: linkLabel.trim() || undefined,
                pinned,
              }
            : u
        );
      } else {
        const newItem: HomeUpdateItem = {
          id: `home-upd-${Date.now()}`,
          title: title.trim(),
          category,
          personOrTag: personOrTag.trim() || undefined,
          message: message.trim(),
          imageUrl: finalImageUrl || undefined,
          linkUrl: safeLink,
          linkLabel: linkLabel.trim() || undefined,
          pinned,
          published: true,
          createdAt: new Date().toISOString(),
        };
        nextUpdates = [newItem, ...updates];
      }

      const nextCms: CmsState = { ...cmsDraft, homeUpdates: nextUpdates };
      setCmsDraft(nextCms);
      await onSave(nextCms);
      resetForm();
      showNotice(
        'ok',
        editingId
          ? 'Home post updated live!'
          : 'Published directly to the Home page!'
      );
    } finally {
      setPublishing(false);
    }
  };

  const handleEdit = (item: HomeUpdateItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setCategory(item.category || UPDATE_CATEGORIES[0]);
    setPersonOrTag(item.personOrTag || '');
    setMessage(item.message);
    setLinkUrl(item.linkUrl || '');
    setLinkLabel(item.linkLabel || '');
    setPinned(Boolean(item.pinned));
    setImageUrlInput(item.imageUrl || '');
    setImageFile(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const togglePin = async (id: string) => {
    const nextUpdates = updates.map((u) => (u.id === id ? { ...u, pinned: !u.pinned } : u));
    const nextCms = { ...cmsDraft, homeUpdates: nextUpdates };
    setCmsDraft(nextCms);
    await onSave(nextCms);
  };

  const togglePublish = async (id: string) => {
    const nextUpdates = updates.map((u) =>
      u.id === id ? { ...u, published: !u.published } : u
    );
    const nextCms = { ...cmsDraft, homeUpdates: nextUpdates };
    setCmsDraft(nextCms);
    await onSave(nextCms);
  };

  const handleDelete = async (id: string) => {
    const nextUpdates = updates.filter((u) => u.id !== id);
    const nextCms = { ...cmsDraft, homeUpdates: nextUpdates };
    setCmsDraft(nextCms);
    await onSave(nextCms);
    if (editingId === id) resetForm();
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#15803D]">
            Live Home Control
          </p>
          <h2 className="font-serif text-2xl font-semibold text-[#0A2240]">
            Home Updates &amp; Spotlight Posts ({updates.length})
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Post support received, featured people, or any announcement—every visitor sees it live on the Home page immediately.
          </p>
        </div>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#0A2240] bg-slate-100 hover:bg-slate-200 rounded-lg self-start sm:self-auto"
        >
          <span>View Live Home Page</span>
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>

      {/* Create / Edit Post Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5 shadow-xs"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-xl font-semibold text-[#0A2240]">
            {editingId ? 'Edit Home Post' : 'Publish a New Update to Home'}
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-[#0A2240] cursor-pointer"
            >
              <X className="w-4 h-4" /> Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2 space-y-1.5">
            <label htmlFor="hu-title" className="block text-xs font-semibold text-slate-700">
              Headline / Title *
            </label>
            <input
              id="hu-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Thank You for Supporting 150+ Holiday Meals!"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:border-[#0A2240] focus:outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="hu-category" className="block text-xs font-semibold text-slate-700">
              Post Type
            </label>
            <select
              id="hu-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:border-[#0A2240] focus:outline-none"
            >
              {UPDATE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="hu-person" className="block text-xs font-semibold text-slate-700">
              Featured Person / Donor / Tag (Optional)
            </label>
            <input
              id="hu-person"
              type="text"
              value={personOrTag}
              onChange={(e) => setPersonOrTag(e.target.value)}
              placeholder="e.g. Community Partner, Jean Paul, GlobalGiving..."
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:border-[#0A2240] focus:outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="hu-photo" className="block text-xs font-semibold text-slate-700">
              Upload Photo (Optional)
            </label>
            <input
              ref={fileRef}
              id="hu-photo"
              type="file"
              accept="image/*"
              onChange={(e) => setImageFile(e.target.files?.[0] || null)}
              className="w-full text-xs text-slate-700 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#0A2240] file:text-white cursor-pointer"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="hu-message" className="block text-xs font-semibold text-slate-700">
            Update Message *
          </label>
          <textarea
            id="hu-message"
            rows={4}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write what happened, who you are celebrating, or what support GRSEI received..."
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:border-[#0A2240] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="hu-link" className="block text-xs font-semibold text-slate-700">
              Optional Button Link (https://... or /donate)
            </label>
            <input
              id="hu-link"
              type="text"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="/donate or https://..."
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:border-[#0A2240] focus:outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="hu-link-label" className="block text-xs font-semibold text-slate-700">
              Optional Button Text
            </label>
            <input
              id="hu-link-label"
              type="text"
              value={linkLabel}
              onChange={(e) => setLinkLabel(e.target.value)}
              placeholder="e.g. Support This Campaign"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:border-[#0A2240] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-100">
          <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={pinned}
              onChange={(e) => setPinned(e.target.checked)}
              className="rounded border-slate-300"
            />
            <Pin className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
            <span>Pin to the front of Home updates</span>
          </label>

          <button
            type="submit"
            disabled={publishing || savingCms}
            className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 rounded-xl cursor-pointer"
          >
            {editingId ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>
              {publishing || savingCms
                ? 'Saving...'
                : editingId
                ? 'Save Changes to Home'
                : 'Publish Directly to Home'}
            </span>
          </button>
        </div>
      </form>

      {/* Existing Posts List */}
      <div className="space-y-3">
        <h3 className="font-serif text-lg font-semibold text-[#0A2240]">
          Your Published &amp; Draft Home Posts
        </h3>
        {updates.length === 0 ? (
          <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-10 text-center text-sm text-slate-500">
            <Upload className="w-7 h-7 mx-auto mb-2 text-slate-400" aria-hidden="true" />
            No Home posts yet. Use the form above to post your first update, aid received, or spotlight story!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {updates.map((item) => (
              <div
                key={item.id}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col shadow-xs"
              >
                {item.imageUrl && (
                  <div className="aspect-[16/9] bg-slate-100 overflow-hidden">
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                      <span className="text-[#15803D]">{item.category}</span>
                      {item.pinned && <span className="text-[#D97706]">· Pinned</span>}
                      {!item.published && <span className="text-slate-400">· Hidden Draft</span>}
                    </div>
                    <h4 className="font-serif text-lg font-semibold text-[#0A2240]">
                      {item.title}
                    </h4>
                    <p className="text-sm text-slate-600 line-clamp-3">{item.message}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => handleEdit(item)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void togglePin(item.id)}
                      className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                        item.pinned
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      <Pin className="w-3.5 h-3.5" /> {item.pinned ? 'Unpin' : 'Pin'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void togglePublish(item.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg cursor-pointer"
                    >
                      {item.published ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      {item.published ? 'Hide' : 'Publish'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(item.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-red-50 hover:bg-red-100 text-red-700 rounded-lg ml-auto cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
