import { type ChangeEvent, useId } from "react";
import { Upload } from "lucide-react";
import { type UploadKind, uploadAccept, uploadHint, validateFiles } from "../../lib/validation";

type FileUploadProps = {
  label: string;
  kind: UploadKind;
  current?: string;
  error?: string;
  required?: boolean;
} & (
  | { multiple?: false; value: File | null; onChange: (file: File | null) => void }
  | { multiple: true; value: File[]; onChange: (files: File[]) => void; limit: number }
);

export default function FileUpload(props: FileUploadProps) {
  const id = useId();
  const files = props.multiple ? props.value : props.value ? [props.value] : [];
  const error = validateFiles(files, props.kind, props.multiple ? props.limit : 1) ?? props.error;
  const selection = files.length === 1 ? files[0].name
    : files.length > 1 ? `${files.length} files selected` : props.current;

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.currentTarget.files ?? []);
    if (props.multiple) props.onChange(selected);
    else props.onChange(selected[0] ?? null);
    event.currentTarget.value = "";
  }

  function clearSelection() {
    if (props.multiple) props.onChange([]);
    else props.onChange(null);
  }

  return (
    <div>
      <p className="mb-1 text-sm font-medium text-gray-700">{props.label}{props.required ? " *" : ""}</p>
      <input
        id={id}
        type="file"
        accept={uploadAccept(props.kind)}
        multiple={props.multiple}
        aria-label={props.label}
        aria-required={props.required}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error ${id}-hint` : `${id}-hint`}
        onChange={handleChange}
        className="peer sr-only"
      />
      <label
        htmlFor={id}
        className={`flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed p-4 hover:border-indigo-400 peer-focus-visible:ring-2 peer-focus-visible:ring-indigo-500 peer-disabled:cursor-not-allowed ${error ? "border-red-500" : "border-gray-300"}`}
      >
        <Upload size={20} className="text-gray-400" aria-hidden="true" />
        <span className="text-sm text-gray-700">{props.multiple ? "Choose files" : "Choose file"}</span>
        {selection && <span title={selection} className="max-w-full truncate text-xs text-indigo-700">{selection}</span>}
      </label>
      <p id={`${id}-hint`} className="mt-1 text-xs text-gray-500">{uploadHint(props.kind)}</p>
      {error && <p id={`${id}-error`} className="mt-1 text-xs text-red-700">{error}</p>}
      {files.length > 0 && (
        <button type="button" onClick={clearSelection} className="mt-1 text-xs text-indigo-700 underline">
          Clear selection
        </button>
      )}
    </div>
  );
}
