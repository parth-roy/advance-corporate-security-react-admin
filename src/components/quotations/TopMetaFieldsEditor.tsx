import { Columns2, Plus, RotateCcw, Trash2 } from "lucide-react";
import type { QuotationMetaField, QuotationType } from "../../lib/acs-types";
import { buildDefaultMetaFields, resolveMetaFields, type MetaSource } from "../../lib/quotation-meta";
import { Button } from "../ui/button";
import { Input } from "../ui/input";

interface TopMetaFieldsEditorProps {
  quotationType: QuotationType;
  draft: MetaSource;
  onChangeMetaFields: (nextFields: QuotationMetaField[]) => void;
}

/**
 * Shared dynamic top-section editor for all 3 quotation versions:
 * tick mark ON/OFF toggle, inline label/value editing, full/half-width toggle,
 * remove row, + Add Field, and Restore Standard Fields.
 */
export function TopMetaFieldsEditor({
  quotationType,
  draft,
  onChangeMetaFields,
}: TopMetaFieldsEditorProps) {
  const fields = resolveMetaFields(quotationType, draft);
  const enabledCount = fields.filter((f) => f.enabled !== false).length;

  const updateField = (index: number, patch: Partial<QuotationMetaField>) => {
    const next = fields.map((item, idx) => (idx === index ? { ...item, ...patch } : item));
    onChangeMetaFields(next);
  };

  const addCustomField = () => {
    const newField: QuotationMetaField = {
      id: `custom-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      label: "CUSTOM FIELD",
      value: "",
      enabled: true,
      fullWidth: false,
    };
    onChangeMetaFields([...fields, newField]);
  };

  const removeField = (index: number) => {
    onChangeMetaFields(fields.filter((_, idx) => idx !== index));
  };

  const restoreDefaults = () => {
    onChangeMetaFields(buildDefaultMetaFields(quotationType, draft));
  };

  return (
    <div className="space-y-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
            Top Client & Metadata Fields ({enabledCount}/{fields.length} active)
          </p>
          <p className="text-[10px] text-slate-500">
            Tick to include/exclude in preview, PDF & Word; edit labels, values, or add/remove rows.
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={restoreDefaults}
            className="h-7 px-2 text-[11px]"
          >
            <RotateCcw className="h-3 w-3 mr-1" />
            Reset Fields
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addCustomField}
            className="h-7 px-2.5 text-[11px] border-primary/40 text-primary hover:bg-primary/5"
          >
            <Plus className="h-3 w-3 mr-1" />
            Add Field
          </Button>
        </div>
      </div>

      <div className="space-y-1.5">
        {fields.map((field, idx) => {
          const isEnabled = field.enabled !== false;
          return (
            <div
              key={`${field.id}-${idx}`}
              className={`grid grid-cols-[26px_minmax(96px,0.9fr)_minmax(130px,1.5fr)_auto] items-center gap-1.5 rounded-lg border px-2 py-1.5 transition-colors ${
                isEnabled
                  ? "border-slate-200 bg-white"
                  : "border-dashed border-slate-200 bg-slate-100/70 opacity-65"
              }`}
            >
              <label
                className="flex items-center justify-center cursor-pointer"
                title={isEnabled ? "Shown in quotation (click to hide)" : "Hidden in quotation (click to show)"}
              >
                <input
                  type="checkbox"
                  checked={isEnabled}
                  aria-label={`Toggle ${field.label || "field"}`}
                  onChange={(e) => updateField(idx, { enabled: e.target.checked })}
                  className="h-4 w-4 accent-primary rounded cursor-pointer"
                />
              </label>

              <Input
                value={field.label}
                aria-label={`Field label ${idx + 1}`}
                placeholder="LABEL"
                onChange={(e) => updateField(idx, { label: e.target.value })}
                className="h-7 text-[11px] font-semibold uppercase tracking-wide px-2"
              />

              <Input
                value={field.value}
                aria-label={`${field.label || "Field"} value`}
                placeholder="Enter value..."
                onChange={(e) => updateField(idx, { value: e.target.value })}
                className="h-7 text-xs px-2"
              />

              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant={field.fullWidth ? "secondary" : "ghost"}
                  size="sm"
                  onClick={() => updateField(idx, { fullWidth: !field.fullWidth })}
                  title={
                    field.fullWidth
                      ? "Full width row (click for half-width 2-col)"
                      : "Half-width 2-col cell (click for full row)"
                  }
                  aria-label={`Toggle full width for ${field.label || "field"}`}
                  className="h-7 px-1.5 text-[10px]"
                >
                  <Columns2 className="h-3.5 w-3.5 mr-0.5" />
                  {field.fullWidth ? "Full" : "Half"}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={fields.length <= 1}
                  onClick={() => removeField(idx)}
                  aria-label={`Remove ${field.label || "field"}`}
                  className="h-7 w-7 text-rose-500 hover:text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
