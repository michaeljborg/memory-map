"use client";

import { unstable_rethrow } from "next/navigation";
import { type ComponentProps, useEffect, useState } from "react";
import { type FormState, setPolaroids, updateEntry } from "../actions";
import { EntryForm } from "../entry-form";
import { readPhotos, uploadPhotos } from "../photo-upload";
import {
  addToSelection,
  firstDay,
  firstLocation,
  isFull,
  type PickedPhoto,
  removeFromSelection,
  type Selection,
} from "../selection";
import { PhotoFields } from "./photo-fields";

export type EditorPhoto = {
  id: string;
  url: string;
  smallUrl: string;
  filename: string | null;
  caption: string;
  /** The caption as it's stored, to tell whether it was changed. */
  savedCaption: string;
  /** Set while the photo is only on this page, and still has to be uploaded. */
  upload?: PickedPhoto;
};

/** Everything about a date in one form. Nothing changes, photos included, until it's saved. */
export function EntryEditor({
  entryId,
  title,
  values,
  initialPhotos,
  initialPolaroids,
  notice,
}: {
  entryId: string;
  title: string;
  values: ComponentProps<typeof EntryForm>["values"];
  initialPhotos: Omit<EditorPhoto, "savedCaption">[];
  /** Ids of the photos that are its polaroids, cover first. */
  initialPolaroids: string[];
  /** Something to put right about the photos. */
  notice: string | null;
}) {
  const [selection, setSelection] = useState<Selection<EditorPhoto>>(() => ({
    photos: initialPhotos.map((photo) => ({ ...photo, savedCaption: photo.caption })),
    polaroids: initialPolaroids,
  }));
  const [removed, setRemoved] = useState<string[]>([]);
  // Whether photos were picked, added or removed, so the polaroids need saving too.
  const [picksChanged, setPicksChanged] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [reading, setReading] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [shownNotice, setShownNotice] = useState(notice);
  const { photos, polaroids } = selection;
  const waiting = photos.flatMap(({ upload }) => upload ?? []);

  useLeaveWarning(dirty);

  function change(update: (current: Selection<EditorPhoto>) => Selection<EditorPhoto>) {
    setSelection(update);
    setPicksChanged(true);
    setDirty(true);
  }

  async function add(files: File[]) {
    if (files.length === 0) return;
    setReading(true);
    const added = await readPhotos(files);
    change((current) =>
      addToSelection(
        current,
        added.map((upload) => ({
          id: upload.id,
          url: upload.previewUrl,
          smallUrl: upload.previewUrl,
          filename: upload.file.name,
          caption: "",
          savedCaption: "",
          upload,
        })),
      ),
    );
    setReading(false);
  }

  function remove(photo: EditorPhoto) {
    if (photo.upload) {
      URL.revokeObjectURL(photo.url);
    } else {
      if (!confirm("Remove this photo? It's deleted for good when you save.")) return;
      setRemoved((current) => [...current, photo.id]);
    }
    change((current) => {
      const next = removeFromSelection(current, photo.id);
      // A date with photos always has a cover.
      if (next.polaroids.length > 0 || current.polaroids.length === 0) return next;
      return { ...next, polaroids: next.photos.slice(0, 1).map(({ id }) => id) };
    });
  }

  function setCaption(id: string, caption: string) {
    setSelection((current) => ({
      ...current,
      photos: current.photos.map((photo) => (photo.id === id ? { ...photo, caption } : photo)),
    }));
  }

  async function save(_state: FormState, formData: FormData): Promise<FormState> {
    if (photos.length > 0 && polaroids.length === 0) return { error: "Star at least 1 favourite." };
    const full = isFull(selection);
    const uploads = photos.filter(({ upload }) => upload);
    try {
      const result = await updateEntry(
        entryId,
        {
          captions: photos
            .filter((photo) => !photo.upload && photo.caption !== photo.savedCaption)
            .map(({ id, caption }) => ({ id, caption })),
          removed,
          // Those that aren't uploaded yet are left out here, and join below.
          polaroids: picksChanged ? { ids: polaroids, isFull: full } : null,
        },
        formData,
      );
      if (!result?.saved) return result;
      setRemoved([]);

      let ids: (string | null)[] = [];
      if (uploads.length > 0) {
        setProgress({ done: 0, total: uploads.length });
        ({ ids } = await uploadPhotos(
          entryId,
          uploads.map(({ upload, caption }) => ({ file: upload!.file, caption })),
          (_index, { state }) => {
            if (state === "done") {
              setProgress((current) => current && { ...current, done: current.done + 1 });
            }
          },
        ));
      }
      // From here on the uploaded photos go by their saved ids. Any that failed stay as they are,
      // so saving again retries them.
      const savedIds = new Map(uploads.map(({ id }, i) => [id, ids[i]]));
      const idNow = (id: string) => savedIds.get(id) ?? id;
      setSelection({
        photos: photos.map((photo) =>
          savedIds.get(photo.id) === null
            ? photo
            : { ...photo, id: idNow(photo.id), savedCaption: photo.caption, upload: undefined },
        ),
        polaroids: polaroids.map(idNow),
      });

      const failed = ids.filter((id) => id === null).length;
      const picked = polaroids.filter((id) => savedIds.get(id) !== null).map(idNow);
      if (uploads.length > failed && picked.length > 0) {
        const { error } = await setPolaroids(entryId, picked, full);
        if (error) return { error };
      }
      if (failed > 0) {
        const what = failed === 1 ? "1 photo" : `${failed} photos`;
        return { error: `${what} didn't upload. Save again to retry.` };
      }
      setPicksChanged(false);
      setDirty(false);
      setShownNotice(null);
      return { saved: true };
    } catch (error) {
      unstable_rethrow(error); // e.g. signed out: let Next.js go to the login page
      return { error: "Couldn't save everything. Check your connection and try again." };
    } finally {
      setProgress(null);
    }
  }

  return (
    <div onInput={() => setDirty(true)}>
      <EntryForm
        action={save}
        values={values}
        suggestedDay={firstDay(waiting)}
        suggestedLocation={firstLocation(waiting)}
        submitLabel="Save details"
        pendingLabel={
          progress
            ? `Saving photo ${Math.min(progress.done + 1, progress.total)} of ${progress.total}…`
            : undefined
        }
        disabled={reading}
        isEdited={dirty}
      >
        <PhotoFields
          title={title}
          selection={selection}
          onPick={(ids) => change((current) => ({ ...current, polaroids: ids }))}
          onCaption={setCaption}
          onAdd={add}
          onRemove={remove}
          reading={reading}
          notice={shownNotice}
        />
      </EntryForm>
    </div>
  );
}

/** Asks before leaving the page while there are changes that aren't saved. */
function useLeaveWarning(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const onUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    // Links inside the app don't unload the page. This runs before Next.js handles the click.
    const onClick = (event: MouseEvent) => {
      const link = event.target instanceof Element && event.target.closest("a[href]");
      if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (!confirm("Leave without saving your changes?")) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", onUnload);
    window.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      window.removeEventListener("click", onClick, true);
    };
  }, [active]);
}
