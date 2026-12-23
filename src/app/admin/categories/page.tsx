"use client";

import { useState } from "react";
import { useAdmin, useAdminData } from "@/components/admin/AdminShell";
import { Check, Loading, PageHead, Panel } from "@/components/admin/ui";
import { Button } from "@/components/Button";
import { Field } from "@/components/Field";
import { Notice } from "@/components/Notice";
import { deleteCategory, listCategories, saveCategory } from "@/lib/actions/admin";
import { CATEGORY_PRESETS } from "@/lib/categories";
import type { Category } from "@/types";

const BLANK = { title: "", description: "", active: true, sort: 100 };

export default function CategoriesPage() {
  const { data, error, reload } = useAdminData(listCategories);
  const [editing, setEditing] = useState<Category | "new" | null>(null);

  return (
    <>
      <PageHead title="Categories" back={{ href: "/admin/products", label: "products" }}>
        <Button onClick={() => setEditing("new")}>Add a category</Button>
      </PageHead>
      <p className="mb-6 max-w-xl text-on-surface-variant">
        A category shows on the shop only while it has something to sell, so you can leave them all on.
      </p>
      {editing === "new" && <Editor key="new" category={null} onDone={() => { setEditing(null); reload(); }} onCancel={() => setEditing(null)} />}
      {!data ? (
        <Loading error={error} reload={reload} />
      ) : (
        <ul className="divide-y divide-outline-variant rounded border border-outline-variant bg-surface-container-lowest">
          {data.map((c) =>
            editing !== "new" && editing?.slug === c.slug ? (
              <li key={c.slug} className="p-3">
                <Editor category={c} onDone={() => { setEditing(null); reload(); }} onCancel={() => setEditing(null)} />
              </li>
            ) : (
              <li key={c.slug} className="flex items-center justify-between gap-4 px-4 py-4 sm:px-6">
                <span>
                  <span className="font-semibold">{c.title}</span>
                  {!c.active && <span className="text-on-surface-variant"> (off)</span>}
                  <span className="block text-sm text-on-surface-variant">{c.description}</span>
                </span>
                <Button size="sm" variant="secondary" onClick={() => setEditing(c)} aria-label={`Edit ${c.title}`}>
                  Edit
                </Button>
              </li>
            )
          )}
        </ul>
      )}
    </>
  );
}

function Editor({ category, onDone, onCancel }: { category: Category | null; onDone: () => void; onCancel: () => void }) {
  const call = useAdmin();
  const [form, setForm] = useState(category ?? BLANK);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const preset = category && CATEGORY_PRESETS.some((c) => c.slug === category.slug);

  async function run(action: () => Promise<{ ok: true } | { ok: false; error: string }>) {
    setBusy(true);
    const r = await action();
    setBusy(false);
    if (r.ok) onDone();
    else setError(r.error);
  }

  return (
    <Panel className="mb-4">
      <form
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          run(() => call(saveCategory, category?.slug ?? null, { title: form.title, description: form.description, active: form.active, sort: form.sort }));
        }}
      >
        <Field label="Name" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        <Field label="Short description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <Field label="Position" type="number" min={0} hint="Lower numbers come first." value={form.sort} onChange={(e) => setForm({ ...form, sort: Math.max(0, Math.trunc(Number(e.target.value))) })} />
        <div>
          <Check label="Show this category" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
          <p className="text-sm text-on-surface-variant">
            Switching it off removes the category page. Its pieces still appear in Shop all and search. To hide a piece, unpublish it.
          </p>
        </div>
        {error && <Notice tone="error">{error}</Notice>}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={busy}>
            Save category
          </Button>
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          {category && !preset && (
            <Button variant="danger" disabled={busy} onClick={() => window.confirm(`Delete ${category.title}?`) && run(() => call(deleteCategory, category.slug))}>
              Delete
            </Button>
          )}
        </div>
      </form>
    </Panel>
  );
}
